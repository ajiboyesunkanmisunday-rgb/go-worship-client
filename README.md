# Go Worship — Client

Next.js 16 App Router front end for the Go Worship platform. Runs as a BFF-proxied SPA: server-side API routes under `app/bff/` forward requests to the backend at `api.go-worship.com`.

## Stack

- **Framework**: Next.js 16 (App Router, standalone output)
- **UI**: React 19, Tailwind CSS v4, shadcn/ui (new-york)
- **Auth**: JWT via BFF cookies, Google sign-in for church members (run in a window on `https://app.go-worship.com`, a platform address registered with Google, so no church address needs registering), TOTP MFA
- **Build**: Docker (multi-stage, non-root)

## Local development

```bash
cp .env.example .env.local   # fill in API_TENANT_ID and LOGIN_HMAC_SECRET
pnpm install
pnpm dev                     # http://localhost:3000
pnpm test                    # unit tests (Node 22.18 or later)
```

Type-check and lint:

```bash
pnpm tsc --noEmit
pnpm lint
```

## Configuration

All runtime config is via environment variables. Copy `.env.example` to `.env.local` and set:

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_USE_LIVE_API` | Yes | `true` to proxy to `api.go-worship.com` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID for member sign-in; must be the one the API verifies |
| `API_TENANT_ID` | Yes | System owner tenant ID |
| `LOGIN_HMAC_SECRET` | Yes | HMAC key for signed BFF login requests |
| `RECAPTCHA_SECRET_KEY` | Yes in production | Secret key of the reCAPTCHA v3 site the API uses; church sign-up is refused without it |
| `RECAPTCHA_THRESHOLD` | No | Lowest CAPTCHA score accepted on church sign-up (default `0.5`) |
| `CUSTOM_DOMAIN_INGRESS_IPV6` | No (`.env` only) | IPv6 address custom domains may also point at; Docker Compose has the current server's as its default |
| `COOKIE_SECURE` | No | `true` under Docker Compose unless set to `false` in `.env`; `false` for plain-HTTP local development |
| `BIND_HOST` | No (`.env` only) | Defaults to `127.0.0.1`, behind the web server; `0.0.0.0` exposes the container directly. Must be in `.env`, not `.env.local` — Compose reads it from the shell environment file before `env_file` is applied. |

## Docker

Build and run locally:

```bash
docker compose up --build
```

The container name is `go-worship-web` and listens on port 3000.

## Deploying to DigitalOcean

The DO server runs nginx inside a Docker container (`go-worship-nginx`) on the `go-worship_go-worship-net` network. It terminates SSL and proxies `go-worship.com` to `go-worship-web:3000` by container hostname. The `go-worship-web` container joins that same network via the `go-worship-net` external network declared in `docker-compose.yml`.

**One-time setup on the DO server:**

```bash
# The repository needs a read-only deploy key to be fetched: create one, then add
# the printed public key under Settings > Deploy keys on GitHub.
ssh-keygen -t ed25519 -N "" -f ~/.ssh/go_worship_client_deploy
cat ~/.ssh/go_worship_client_deploy.pub

# Clone the repo (deploy user has no write access to /var/www)
git clone -c core.sshCommand="ssh -i ~/.ssh/go_worship_client_deploy -o IdentitiesOnly=yes" \
  git@github.com:ajiboyesunkanmisunday-rgb/go-worship-client.git ~/go-worship-client
cd ~/go-worship-client

# Create .env.local with runtime secrets (injected into the container)
cp .env.example .env.local
# Edit .env.local:
#   NEXT_PUBLIC_USE_LIVE_API=true
#   COOKIE_SECURE=true
#   API_TENANT_ID=<from secrets>
#   LOGIN_HMAC_SECRET=<from secrets>
#   RECAPTCHA_SECRET_KEY=<from secrets>

# Create .env for docker compose variable interpolation (BIND_HOST is used in
# ports:, which is evaluated by compose before env_file is applied)
echo "BIND_HOST=127.0.0.1" > .env
```

**Deploy / redeploy:**

```bash
cd ~/go-worship-client
git pull
docker compose up --build -d
```

The container name `go-worship-web` matches the existing nginx upstream; no nginx changes are needed.

## Known limitations

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).
