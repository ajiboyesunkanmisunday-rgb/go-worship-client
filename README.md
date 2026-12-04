# Go Worship — Client

Next.js 15 App Router front end for the Go Worship platform. Runs as a BFF-proxied SPA: server-side API routes under `app/bff/` forward requests to the backend at `api.go-worship.com`.

## Stack

- **Framework**: Next.js 15 (App Router, standalone output)
- **UI**: React 19, Tailwind CSS v4, shadcn/ui (new-york)
- **Auth**: JWT via BFF cookies, Google OAuth, TOTP MFA
- **Build**: Docker (multi-stage, non-root)

## Local development

```bash
cp .env.example .env.local   # fill in API_TENANT_ID and LOGIN_HMAC_SECRET
pnpm install
pnpm dev                     # http://localhost:3000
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
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `API_TENANT_ID` | Yes | System owner tenant ID |
| `LOGIN_HMAC_SECRET` | Yes | HMAC key for signed BFF login requests |
| `COOKIE_SECURE` | Yes | `true` (HTTPS/production), `false` (HTTP/local) |
| `BIND_HOST` | Yes | `127.0.0.1` (DO, behind nginx), `0.0.0.0` (direct) |

## Docker

Build and run locally:

```bash
docker compose up --build
```

The container name is `go-worship-web` and listens on port 3000.

## Deploying to DigitalOcean

The DO server runs nginx (host-level) which terminates SSL and proxies to `127.0.0.1:3000`.

**One-time setup on the DO server:**

```bash
# Clone the repo
git clone git@github.com:ajiboyesunkanmisunday-rgb/go-worship-client.git /var/www/go-worship-client
cd /var/www/go-worship-client

# Create .env.local with production values
cp .env.example .env.local
# Edit .env.local:
#   COOKIE_SECURE=true
#   BIND_HOST=127.0.0.1
#   NEXT_PUBLIC_GOOGLE_CLIENT_ID=1028269465568-le67sfbemmqskcce29otu746pt1hh3ss.apps.googleusercontent.com
#   API_TENANT_ID=<from secrets>
#   LOGIN_HMAC_SECRET=<from secrets>
```

**Deploy / redeploy:**

```bash
cd /var/www/go-worship-client
git pull
docker compose up --build -d
```

The container name `go-worship-web` matches the existing nginx upstream; no nginx changes are needed.

## Known limitations

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).
