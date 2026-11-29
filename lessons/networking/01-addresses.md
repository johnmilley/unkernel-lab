---
title: Addresses and names
---
Computers on a network find each other by **IP address**, a number like `10.0.2.15`. People prefer **names**, like `www.lab`, so a service called **DNS** turns names into addresses.

Your Linux machine is connected to a small **practice internet**. It only has a few sites, like `www.lab` and `api.lab`, which exist just for this lab. The real internet isn't reachable from here.

## Your address
`ip addr` lists your network interfaces and their addresses. `lo` is the **loopback** interface (the machine talking to itself); `eth0` is your connection to the network. What's the `inet` address of `eth0`? (Leave off the `/24`.)

```check
answer: 10\.0\.2\.15
hint: Look for the line starting with inet under eth0.
solution: ip addr
```

## Your machine's name
Every machine has a **hostname**. Print yours:

    hostname

```check
ran: hostname
solution: hostname
```

## Look up a name
`nslookup` asks DNS for the address behind a name. What address does `www.lab` have?

    nslookup www.lab

```check
answer: 198\.51\.100\.\d+
hint: Read the last "Address" line of the answer.
solution: nslookup www.lab
```

## The machine's own address book
Before asking DNS, Linux checks the file `/etc/hosts`. Look inside it. What name does the address `127.0.0.1` have?

```check
answer: localhost
solution: cat /etc/hosts
```

`localhost` always means *this* machine. You'll use it a lot when you run your own servers.
