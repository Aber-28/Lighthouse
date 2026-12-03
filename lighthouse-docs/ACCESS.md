# Opening Lighthouse from other computers

## How the installer handles it

At step 5 the installer asks two questions (skip them with `--bind` and `--fqdn`):

1. **"Will Lighthouse be opened from OTHER computers on your network?"** Yes (default) means it listens on the
   whole network (`--bind lan`). No means this computer only (`--bind loopback`).
2. **"Do you open it with a domain name?"** Type it (for example `lighthouse.example.com`) or press Enter to skip.

Paperclip only answers to host names it knows. Without that, the browser shows:
`This hostname is not allowed for this Paperclip instance.`
So the installer allows, with `paperclipai allowed-hostname`: your domain, this machine's IPv4 addresses
(Docker and link-local ones skipped), its short name, `name.local` and its full name. Then it restarts the
service and prints the full addresses, for example:

```
https://lighthouse.example.com
http://192.168.1.50:3100
http://myserver:3100
http://myserver.local:3100
```

The domain needs DNS, and your reverse proxy (for example Nginx Proxy Manager: forward to port 3100, enable
HTTPS and WebSockets) pointing at this machine.

## Adding a name later

```sh
paperclipai allowed-hostname <name-or-ip>
paperclipai service restart
```

## Things that do not work

- **`0.0.0.0` as an allowed name.** The server compares the address typed in the browser. No browser sends `0.0.0.0`.
- **Wildcards** such as `192.168.*`. Paperclip matches exact names only (`server/src/middleware/private-hostname-guard.ts`).
  A changed IP address needs a new entry. Give the machine a fixed IP (a reservation in your router) or use its
  `name.local` address. Adding wildcard or range support to the fork is possible but not done.

## From anywhere in the world

Do not forward port 3100 on your router: the login is the only protection, and agents can run commands on the machine.
Safer choices, in our order of preference:

1. **Tailscale.** A private network between your devices. Nothing is exposed to the internet. Paperclip has a mode
   for it (`--bind tailnet`). Allow the Tailscale address or name, then restart. Not yet built into the installer.
2. **Your own domain through Nginx Proxy Manager,** with an access layer in front (Cloudflare Access or an NPM
   access list), and sign-up closed once your admin account exists.
3. **Cloudflare Tunnel,** with Cloudflare Access on top.
