---
title: Talking to an API
---
An **API** is a web server made for programs rather than people: it answers with data, usually in **JSON**, instead of pages. The practice internet has one at `api.lab`. Ask it what it can do:

    curl http://api.lab/

## Get some data
Ask for the list of users:

    curl http://api.lab/users

```check
ran: curl .*api\.lab/users.*
solution: curl http://api.lab/users
```

## Pick out what you need with jq
`jq` filters JSON. `.[]` means "each item in the list", and `.name` picks one field. Pipe the API's answer into it:

    curl -s http://api.lab/users | jq '.[] | .name'

Now find out who has the **highest score**. Try `jq '.[] | {name, score}'`.

```check
answer: alex( chen)?
hint: curl -s http://api.lab/users | jq '.[] | {name, score}'
solution: curl -s http://api.lab/users | jq '.[] | {name, score}'
```

## Send a question in the URL
Many APIs take **query parameters** after a `?` in the URL. Ask for the weather in Paris (the quotes stop the shell from treating `?` as a wildcard):

    curl 'http://api.lab/weather?city=Paris'

What's the weather (the `condition`) in Paris?

```check
answer: snowy
solution: curl 'http://api.lab/weather?city=Paris'
```

## Send a header
Some APIs need a key to prove who you are, usually sent in a **header**. Try the secret page without one first:

    curl -i http://api.lab/secret

You get `401 Unauthorized`. Now send the key with `-H`:

    curl -H 'X-Api-Key: letmein' http://api.lab/secret

What's the treehouse password?

```check
answer: banana-?42
solution: curl -H 'X-Api-Key: letmein' http://api.lab/secret
```
