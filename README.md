# Gameshow Club

A small, no-frills dark 8-bit quiz site. Players visit the home page to answer; the host uses `/admin.html` to post questions and read replies.

## Run it

Requires Node.js 18 or newer. Set a host password before starting the server:

```sh
ADMIN_PASSWORD='pick-a-password' npm start
```

Then open `http://localhost:3000` for players or `http://localhost:3000/admin.html` for the host.
