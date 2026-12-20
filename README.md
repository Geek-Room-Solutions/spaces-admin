# gr-platform-admin

The Spaces **platform admin console**: the super admin web app that used to live at `/admin`
inside the monolith. It looks and behaves like the original admin area, but it has no database
access of its own: every read and action goes to the Go API
([gr-platform](https://github.com/namannn04/gr-platform), contract in `docs/api/admin.md`).

Next.js 15 (App Router) · React 19 · Tailwind CSS v4 · TypeScript.

## Pages

| Route             | What it does                                                  | API                                                 |
| ----------------- | ------------------------------------------------------------- | --------------------------------------------------- |
| `/`               | Overview: what needs reviewing, platform totals, recent audit | `GET /api/v1/admin/overview`                        |
| `/reviews?tab=`   | Approve, send back, reject or unlist hosted events            | `GET /api/v1/admin/reviews`, `POST …/{id}/decision` |
| `/homepage`       | Builder-site homepage: spotlight, chips, featured cards       | `GET` / `PUT /api/v1/admin/homepage`                |
| `/admins`         | Platform admins (super admins add and remove them)            | `GET` / `POST` / `DELETE /api/v1/admin/admins`      |
| `/activity`       | The audit trail                                               | `GET /api/v1/admin/activity`                        |
| `/communications` | Reply counts across every event                               | `GET /api/v1/admin/communications`                  |
| `/auth`           | Sign in: email + password, email code, Google, password reset | Better Auth at `/api/auth/*`                        |

The console frame (nav label, Reviews badge) reads `GET /api/v1/admin/nav`; the session comes from
`GET /api/v1/me/session`.

Every page checks access itself: no session → `/auth?redirect=…`; signed in but not a platform
admin → 404. The API repeats the check on every call (admin or super admin, as before).

## Environment

Copy `.env.example` to `.env.local`.

| Variable               | Where       | Purpose                                                                                        |
| ---------------------- | ----------- | ---------------------------------------------------------------------------------------------- |
| `API_URL`              | server only | Base URL of the Go API. `/api/*` is proxied there; server components call it directly.         |
| `EDGE_PROXY_SECRET`    | server only | Sent as `X-GR-Edge-Key`; must equal the API's `EDGE_PROXY_SECRET`.                             |
| `NEXT_PUBLIC_SITE_URL` | build time  | The builder site. Links to public pages and the organizer console are absolute, built from it. |
| `STORAGE_PUBLIC_URL`   | build time  | Optional: uploads bucket/CDN host that `next/image` may optimise.                              |

On the API side, set `ADMIN_SITE_URL` to this app's origin (e.g. `https://admin.example.com`) so
its `Origin` checks accept it, and register `https://admin.example.com/api/auth/callback/google`
as an authorised redirect URI of the Google OAuth client.

## Scripts

```bash
pnpm install
pnpm dev            # http://localhost:3001 (the builder site usually runs on :3000)
pnpm build && pnpm start
pnpm lint           # ESLint (flat config, next/core-web-vitals + next/typescript)
pnpm typecheck      # tsc --noEmit
pnpm format         # Prettier (+ Tailwind class sorting); format:check in CI
pnpm check          # lint + typecheck + format:check
```

Node 22 (`.nvmrc`), pnpm 10 (`packageManager`).

## How auth and the proxy work

- The browser only ever talks to this origin. `src/middleware.ts` forwards `/api/*` (above all
  Better Auth's `/api/auth/*`) to `API_URL`, adding the edge key and the visitor's IP and dropping
  any such headers the browser sent. Session cookies are therefore first-party and host-only: the
  admin domain holds its own session, separate from the builder site's.
- Sign-in uses the Better Auth client (`src/lib/auth-client.ts`) against that same-origin
  `/api/auth/*`; there are no auth secrets in this app.
- Server components and server actions call the API directly (`src/lib/api/client.ts`), forwarding
  the visitor's cookie, IP, user agent and request id, with the edge key.
- Server actions keep the original names and `FormState`; `submit()` (`src/lib/api/actions.ts`)
  posts the form as JSON and maps `{ok, message}` / `{error}` back. Validation messages come from
  the API verbatim.
- Every page is dynamic (per request); nothing calls the API at build time.

## Deployment (Cloudflare Workers)

The admin domain is served by the `spaces-admin-preview` Cloudflare Worker.
The production domain and public runtime values are in `wrangler.jsonc`.
Configure `EDGE_PROXY_SECRET` as an encrypted Worker secret.

Set `NEXT_PUBLIC_SITE_URL` and `STORAGE_PUBLIC_URL` to the values in `wrangler.jsonc`
before running `pnpm cf:build`, then deploy with `pnpm exec wrangler deploy`.
GitHub Actions validates the Cloudflare build on `main` pushes and pull requests.
The API's `ADMIN_SITE_URL` and the Google OAuth callback must match the admin domain.

The app sends `X-Robots-Tag: noindex`, a `robots.txt` that disallows everything, and the same
security headers and Content-Security-Policy as the builder site (`connect-src 'self'`).

## Layout

```
src/app/(admin)/     console pages, their layout (top bar + nav) and server actions
src/app/auth/        sign-in, forgot and reset password
src/components/      ui · console · admin · auth · forms · brand · layout
src/lib/api/         API client, submit(), typed admin reads
src/lib/             session guard, site links, dates, small helpers
src/middleware.ts    same-origin /api proxy
```
