# Quiz Night

A small, no-frills quiz site. Players visit the home page to answer; the host uses `/admin.html` to post questions and read replies.

## Run it

Requires Node.js 18 or newer. Set a host password before starting the server:

```sh
ADMIN_PASSWORD='pick-a-password' npm start
```

Then open `http://localhost:3000` for players or `http://localhost:3000/admin.html` for the host. On a hosted service, set `ADMIN_PASSWORD` in its environment settings and share the public site URL with players.

The host password is checked by the server and is never included in the page. Answers and the current question are held in memory, so they reset when the server restarts. This starter is intended for a small casual game, not high-stakes or sensitive submissions.
