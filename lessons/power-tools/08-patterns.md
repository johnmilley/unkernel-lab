---
title: Patterns with grep and sed
---
So far you've searched for exact words. A **regular expression** (regex) is a pattern that describes text: "a line that starts with #", "three digits, a dash, four digits", "anything that looks like an email address". `grep -E` and `sed -E` understand them.

| Pattern | Matches |
| --- | --- |
| `^` / `$` | the start / end of a line |
| `.` | any one character |
| `[0-9]` | one digit (`[a-z]`: one lowercase letter) |
| `+` | one or more of the thing before it |
| `{3}` | exactly 3 of the thing before it |
| `\.` | a real dot |

    cd ~/tools/regex

```setup
rm -rf ~/tools/regex
mkdir -p ~/tools/regex
cd ~/tools/regex
cat > contacts.txt <<'EOF'
# name, email, phone
Ana Souza, ana@example.lab, 555-0101
Ben Ito, ben.ito@example.lab, 555-0199
Cleo Park, cleo(at)example.lab, 5550142
# Dev moved, keep for now
Dev Rao, dev@mail.lab, 555-0133
Eli Novak, eli@example, 555-01x4
Fay Lund, fay.lund@mail.lab, 555-0177
EOF
cat > dates.txt <<'EOF'
2026-03-14 Pi day party
2026-07-01 Summer break starts
2026-11-29 Lab report due
EOF
```

## Skip the comments
Lines starting with `#` are comments. `^#` matches them, and `grep -v` keeps the lines that **don't** match. `-c` counts instead of printing. How many contacts are there?

    grep -vc '^#' contacts.txt

```check
answer: 6
solution: cd ~/tools/regex
solution: grep -vc '^#' contacts.txt
```

## Find well-formed phone numbers
A proper phone number here is three digits, a dash, four digits, at the end of the line. Print the lines that have one:

    grep -E '[0-9]{3}-[0-9]{4}$' contacts.txt

How many lines match?

```check
answer: 4
hint: Add -c to count, or count the lines yourself.
solution: grep -E '[0-9]{3}-[0-9]{4}$' contacts.txt
```

## Pull out the emails
`-o` prints **only** the part that matched, one per line. Collect the valid email addresses (letters or dots, an `@`, a name, and `.lab`) into `emails.txt`:

    grep -oE '[a-z.]+@[a-z]+\.lab' contacts.txt > emails.txt

Two contacts have broken addresses, so you should get 4.

```check
run: [ "$(sort ~/tools/regex/emails.txt)" = "$(printf '%s\n' ana@example.lab ben.ito@example.lab dev@mail.lab fay.lund@mail.lab)" ]
solution: grep -oE '[a-z.]+@[a-z]+\.lab' contacts.txt > emails.txt
```

## Rearrange with sed
Parentheses **capture** part of a match, and `\1`, `\2`, `\3` put the captured parts back. Turn the dates in `dates.txt` from `2026-03-14` into `14/03/2026`:

    sed -E 's#([0-9]{4})-([0-9]{2})-([0-9]{2})#\3/\2/\1#' dates.txt > fixed.txt

(`sed` lets you pick the separator: here it's `#` instead of `/`, so the slashes in the dates don't get confused with it.)

```check
run: grep -q '^29/11/2026 Lab report due$' ~/tools/regex/fixed.txt && ! grep -qE '[0-9]{4}-' ~/tools/regex/fixed.txt
solution: sed -E 's#([0-9]{4})-([0-9]{2})-([0-9]{2})#\3/\2/\1#' dates.txt > fixed.txt
```
