// The Display window: shows the guest's screen (/dev/fb0), sends the
// keyboard to programs that read /dev/input, and plays /dev/dsp and ALSA
// sound through Web Audio.
import { createAudioOut, domCodeToLinux, type DisplayMode, type KernelHandle, type SoundSink } from "unkernel";

export const SCREEN = { width: 640, height: 480 };

export class Display {
	readonly body: HTMLElement;
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D;
	private empty: HTMLElement;
	private soundBtn: HTMLButtonElement;
	private vm?: KernelHandle;
	private mode: DisplayMode | null = null;
	private raf = 0;
	private lastCopy = 0;
	private audio = createAudioOut({ onChange: (state) => { this.soundBtn.hidden = state !== "waiting"; } });
	/** Host events for `event:` checks: display, sound, key. */
	readonly events = new Set<string>();
	/** The latest frame (copied a few times a second), for `pixel:` checks. */
	lastFrame: { width: number; height: number; data: Uint8ClampedArray } | null = null;
	/** Called when a program opens the screen or the keyboard (to show this window). */
	onOpen = () => {};

	constructor() {
		this.body = document.createElement("div");
		this.body.className = "display";
		this.body.tabIndex = 0;
		this.canvas = document.createElement("canvas");
		this.canvas.width = SCREEN.width;
		this.canvas.height = SCREEN.height;
		this.ctx = this.canvas.getContext("2d")!;
		this.empty = document.createElement("div");
		this.empty.className = "display-empty";
		this.empty.innerHTML = `<p><b>Nothing is on the screen yet.</b></p><p>When a program draws on <code>/dev/fb0</code>, it appears here.<br>Try running <code>glimmer</code> in the terminal.</p>`;
		this.soundBtn = document.createElement("button");
		this.soundBtn.className = "btn sound-btn";
		this.soundBtn.textContent = "🔈 Click to turn on sound";
		this.soundBtn.hidden = true;
		this.soundBtn.onclick = () => this.audio.resume();
		const hint = document.createElement("div");
		hint.className = "display-hint";
		hint.textContent = "Click the screen, then use your keyboard";
		this.body.append(this.canvas, this.empty, this.soundBtn, hint, this.touchKeys());

		// Keys go to the guest program while this window has focus and a program reads the keyboard.
		const key = (down: boolean) => (e: KeyboardEvent) => {
			const code = domCodeToLinux(e.code);
			const evdev = this.vm?.evdev;
			if (!evdev || !code || !evdev.keyboardOpen) return;
			e.preventDefault();
			evdev.key(code, down);
			if (down) this.events.add("key");
		};
		this.body.addEventListener("keydown", key(true));
		this.body.addEventListener("keyup", key(false));
		this.body.addEventListener("blur", () => this.vm?.evdev?.releaseAll());
		this.body.addEventListener("pointerdown", () => { this.body.focus(); this.audio.resume(); });
		// Any click or key on the page may start sound (browsers need a gesture first).
		for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => this.audio.resume(), { capture: true });
	}

	/** Press or release a key on the guest's keyboard (if a program reads it). */
	private press(code: number, down: boolean) {
		const evdev = this.vm?.evdev;
		if (!evdev?.keyboardOpen) return;
		evdev.key(code, down);
		if (down) this.events.add("key");
	}

	/** On-screen keys for touch screens (shown by CSS on coarse pointers). */
	private touchKeys(): HTMLElement {
		const pad = document.createElement("div");
		pad.className = "dpad";
		const keys: Array<[string, string]> = [["Esc", "Escape"], ["←", "ArrowLeft"], ["↑", "ArrowUp"], ["↓", "ArrowDown"], ["→", "ArrowRight"], ["Space", "Space"], ["Enter", "Enter"]];
		for (const [label, dom] of keys) {
			const b = Object.assign(document.createElement("button"), { type: "button", textContent: label });
			const code = domCodeToLinux(dom)!;
			b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.press(code, true); });
			for (const ev of ["pointerup", "pointercancel"]) b.addEventListener(ev, () => this.press(code, false));
			pad.append(b);
		}
		// Letters and digits: a hidden input brings up the phone's keyboard; each character becomes a key press.
		const input = Object.assign(document.createElement("input"), { type: "text", autocapitalize: "off", ariaLabel: "Type keys" });
		input.setAttribute("autocomplete", "off");
		const kb = Object.assign(document.createElement("button"), { type: "button", textContent: "⌨ abc" });
		kb.addEventListener("pointerdown", (e) => { e.preventDefault(); input.focus(); });
		input.addEventListener("input", () => {
			for (const ch of input.value) {
				const dom = /[a-z]/i.test(ch) ? "Key" + ch.toUpperCase() : /\d/.test(ch) ? "Digit" + ch : ch === " " ? "Space" : "";
				const code = dom && domCodeToLinux(dom);
				if (!code) continue;
				this.press(code, true);
				setTimeout(() => this.press(code, false), 60);
			}
			input.value = "";
		});
		pad.append(kb, input);
		pad.addEventListener("pointerdown", (e) => e.stopPropagation());
		return pad;
	}

	/** createKernel options for the screen, input and sound. */
	kernelOptions() {
		const audio = this.audio;
		const sound: SoundSink = {
			rate: audio.rate,
			onChunk: (chunk) => { this.events.add("sound"); return audio.onChunk?.(chunk); },
		};
		return {
			display: SCREEN,
			onDisplay: (mode: DisplayMode | null) => this.setMode(mode),
			// A program opened the keyboard: show the window, so the student can click it and type.
			onInput: (state: { keyboard: boolean }) => { if (state.keyboard) { this.empty.innerHTML = "<p><b>A program is reading the keyboard.</b></p><p>Click here, then press keys.</p>"; this.onOpen(); } },
			sound,
		};
	}

	attach(vm: KernelHandle) { this.vm = vm; }

	private setMode(mode: DisplayMode | null) {
		this.mode = mode;
		if (mode) {
			this.events.add("display");
			this.canvas.width = mode.width;
			this.canvas.height = mode.height;
			this.empty.hidden = true;
			this.onOpen();
			cancelAnimationFrame(this.raf);
			const draw = (t: number) => {
				if (!this.mode) return;
				const f = this.vm?.frame();
				if (f) {
					this.ctx.putImageData(new ImageData(f.data as Uint8ClampedArray<ArrayBuffer>, f.width, f.height), 0, 0);
					if (t - this.lastCopy > 150) { this.lastCopy = t; this.lastFrame = { width: f.width, height: f.height, data: new Uint8ClampedArray(f.data) }; }
				}
				this.raf = requestAnimationFrame(draw);
			};
			this.raf = requestAnimationFrame(draw);
		} else {
			cancelAnimationFrame(this.raf);
			this.vm?.evdev?.releaseAll();
			// Keep the last picture on the canvas, like a monitor that was left on.
		}
	}

	/** Forget events (a new lesson starts). */
	resetEvents() { this.events.clear(); this.lastFrame = null; }
}
