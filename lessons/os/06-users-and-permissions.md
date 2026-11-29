---
title: Users and permissions
---
Linux was built for many people sharing one computer, so every process runs **as a user**, and every file has an **owner**. The kernel checks these on every file access. That's what stops one user from reading another's files, and stops ordinary programs from breaking the system.

    cd ~/os/users

```setup
mkdir -p ~/os/users
cd ~/os/users
rm -f grades.txt diary.txt
echo "Grades: everyone passed!" > grades.txt
echo "Dear diary, today I learned about permissions." > diary.txt
chmod 644 grades.txt diary.txt
```

## Who are you, really?
To the kernel, users and groups are just **numbers**. Names are for people. `id` shows yours:

    id

`uid` is your user id. What's your uid number?

```check
answer: 1000
solution: cd ~/os/users
solution: id
```

## The list of users
Users are listed in `/etc/passwd`, one per line, with fields separated by `:`. The third field is the uid:

    head -3 /etc/passwd

(Despite its name, passwords haven't been kept in this file for decades.) Which user has uid **0**, the all-powerful one?

```check
answer: root
solution: head -3 /etc/passwd
```

## Permissions as numbers
`ls -l` shows permissions as letters: `rw-r--r--` is three groups of three, for the **owner**, the file's **group**, and **everyone else**. Each group is also a number: `r` = 4, `w` = 2, `x` = 1, added up. So `rw-` is 6 and `r--` is 4, and `rw-r--r--` is **644**.

Make `grades.txt` readable and writable by you, readable by your group, and nothing for everyone else:

    chmod 640 grades.txt
    ls -l grades.txt

```check
run: [ "$(stat -c %a ~/os/users/grades.txt)" = 640 ]
hint: 6 = rw-, 4 = r--, 0 = ---.
solution: chmod 640 grades.txt
solution: ls -l grades.txt
```

## Permission denied
`/etc/shadow` holds the real (scrambled) passwords. Only root may read it. Try:

    cat /etc/shadow

`sudo` runs one command **as root**. On a real system it would ask for your password first. Here it doesn't:

    sudo cat /etc/shadow

```check
ran: sudo .*shadow.*
solution: cat /etc/shadow
solution: sudo cat /etc/shadow
```

## Give a file away
`chown` changes a file's owner. Only root may do that, so it needs `sudo`. Make `diary.txt` belong to root, readable only by its owner:

    sudo chown root diary.txt
    sudo chmod 600 diary.txt
    ls -l diary.txt

Now try `cat diary.txt`. It's in **your** folder, but you can't read it anymore.

```check
run: [ "$(stat -c '%U %a' ~/os/users/diary.txt)" = "root 600" ]
solution: sudo chown root diary.txt
solution: sudo chmod 600 diary.txt
solution: cat diary.txt
```
