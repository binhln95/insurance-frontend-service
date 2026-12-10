# insurance-frontend-service

Web frontend of the Insurance Platform: a **React 19 + TypeScript** single-page app built with **Vite**, styled with **Tailwind CSS v4** and **shadcn/ui**. It talks to the backend only through the **GraphQL gateway** (`insurance-graphql-gateway`).

## Features

- **Sign-in** against the identity service (`login`, `refreshToken`, `logout`, `me`), with clear messages for each error code (wrong credentials, locked account, unverified email, disabled account).
- **Session handling**: the session survives a reload, the access token is refreshed shortly before it expires, and refreshes are never run twice in parallel (a reused refresh token revokes the whole session server-side).
- **Protected routes**: signed-out users go to `/login` and come back to the page they asked for after signing in.
- **Sidebar menu** grouped by area (Operations, Finance, Administration). Each item needs a permission from the RBAC catalog and is hidden without it; opening its URL directly shows a 403 page. Collapses to icons (`Ctrl/⌘ + B`) and becomes a sheet on mobile.
- **Dashboard** with the signed-in user's account, organization, roles and permissions.
- **Theme**: blue shadcn preset, dark by default, with Light / Dark / System switching.

## Tech stack

| Concern | Choice |
|---|---|
| Build / dev server | Vite 8 |
| UI | React 19, TypeScript 7 |
| Routing | React Router 8 (`createBrowserRouter`) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Components | shadcn/ui, style `base-nova` (Base UI primitives), icons from `lucide-react` |
| API | GraphQL over `fetch` (no client library) |
| Lint | oxlint |

## Run locally

### 1. Start the backend

The app needs the identity service and the gateway running:

```bash
# insurance-identity-service: API on :5007, Postgres on :5432, seeds the "demo" tenant
cd ../insurance-identity-service && docker compose up --build -d

# insurance-graphql-gateway: Apollo Router on :4000
cd ../insurance-graphql-gateway && make compose && make up
```

The gateway's CORS policy allows only `http://localhost:3000` (its `FRONTEND_ORIGIN`), which is why the dev server is pinned to port 3000.

### 2. Start the app

Requires Node.js 22+.

```bash
npm install
cp .env.example .env.local   # optional: only to change the defaults
npm run dev                  # http://localhost:3000
```

### 3. Create an account

The development seed creates the `demo` tenant but no users. Register one through the gateway, then verify its email with the token the identity service logs instead of sending mail:

```bash
curl -s http://localhost:4000/graphql -H 'content-type: application/json' -d '{"query":
  "mutation { register(input: {tenantCode: \"demo\", email: \"you@example.com\", password: \"<password>\", displayName: \"Your Name\"}) { userId } }"}'

docker logs insurance-identity-api 2>&1 | grep "DEV EMAIL"    # copy the token

curl -s http://localhost:4000/graphql -H 'content-type: application/json' -d '{"query":
  "mutation { verifyEmail(input: {token: \"<token>\"}) }"}'
```

Sign in at http://localhost:3000 with organization code `demo`. A newly registered user is a customer with no roles, so the menu shows only **Dashboard** until a role is assigned (the gateway has no role-assignment mutation yet; add a row to `identity.user_roles`).

## Configuration

Set in `.env.local` (see `.env.example`). All values are public: they are compiled into the bundle.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_GRAPHQL_URL` | `http://localhost:4000/graphql` | GraphQL gateway endpoint |
| `VITE_DEFAULT_TENANT_CODE` | `demo` | Organization code pre-filled on the login form |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload on http://localhost:3000 |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |

## Project structure

```
src/
├── main.tsx, App.tsx          # Entry; providers: Theme → Tooltip → Auth → Router
├── router.tsx                 # Routes, generated from the navigation config
├── config/
│   └── navigation.ts          # Menu groups, items, icons, required permissions
├── features/
│   ├── auth/                  # GraphQL auth calls, session storage, AuthProvider,
│   │                          #   useAuth, route guards, error messages
│   └── theme/                 # ThemeProvider, useTheme, light/dark toggle
├── components/
│   ├── layout/                # AppLayout (sidebar + top bar), AppSidebar, NavUser
│   └── ui/                    # shadcn/ui components (generated, edit with care)
├── pages/                     # Login, Dashboard, Section placeholder, 403
├── lib/                       # graphql client, cn(), helpers
├── hooks/                     # use-mobile (from shadcn sidebar)
└── index.css                  # Tailwind import + theme variables (light and dark)
```

`@/` is an alias for `src/` (set in `tsconfig*.json` and `vite.config.ts`).

## Routing and the menu

| Path | Access |
|---|---|
| `/login` | Signed-out only; signed-in users are redirected onward |
| `/dashboard` | Any signed-in user |
| `/customers`, `/claims`, `/admin/users`, … | Signed-in user holding the item's permission |
| `/`, unknown paths | Redirect to `/dashboard` |

The menu, the routes and the breadcrumb all come from [`src/config/navigation.ts`](src/config/navigation.ts). To add a section:

1. Add an item to a group in `NAV_GROUPS`, with a `path`, a lucide `icon` and the `permission` code that grants it (e.g. `claim:read`).
2. It now appears in the menu for users who hold that permission and shows a "Coming soon" page.
3. When the screen is ready, map its path to the page component in `PAGES` in [`src/router.tsx`](src/router.tsx).

## Authentication

```
LoginPage ──login──► gateway ──► identity service
    │                 returns accessToken (JWT, 15 min) + refreshToken (14-day session)
    ▼
AuthProvider: save session → me → status "authenticated" → RedirectIfAuthenticated sends the user on
```

- Calls that need a user get the token from `useAuth().getAccessToken()`, which refreshes it first when it has less than 30 seconds left. If the refresh fails, the user is signed out locally.
- Send it to the API as `graphqlRequest(query, variables, accessToken)` from [`src/lib/graphql.ts`](src/lib/graphql.ts). API errors are thrown as `GraphQLRequestError` with the `extensions.code` from the service.
- Sign-out clears the local session and ends the server session (`logout`) on a best-effort basis.

## Theming

The theme is the shadcn preset **`b1YobvhKq`** (style Nova, blue theme, Mist base color, Geist font). Its colors live as CSS variables in [`src/index.css`](src/index.css), for light (`:root`) and dark (`.dark`).

```bash
npx shadcn@latest preset open b1YobvhKq           # open it on ui.shadcn.com/create to adjust
npx shadcn@latest apply <new-code> --only theme   # apply a new preset's colors
npx shadcn@latest add <component>                 # add a shadcn component to src/components/ui
```

Use theme tokens (`bg-primary`, `text-muted-foreground`, …) rather than fixed colors, so pages follow the preset and dark mode. In dark mode `--primary` is a deep blue meant for backgrounds; for text or icons on dark surfaces use `dark:text-primary-foreground` on a `dark:bg-primary/30` tile, as the dashboard does.

Dark mode uses the `.dark` class on `<html>`. The choice (`light`, `dark` or `system`, default `dark`) is stored in `localStorage` under `insurance.ui.theme`, and a small script in `index.html` applies it before the first paint to avoid a flash of the wrong theme.

## Deployment

The site is hosted on **AWS Amplify Hosting** as a static app, deployed by GitHub Actions (no Git connection in Amplify).

| | |
|---|---|
| URL | https://main.d2a2g9l8y6i7dt.amplifyapp.com |
| Amplify app | `d2a2g9l8y6i7dt` (`insurance-frontend-service`), region **ap-northeast-1**, branch `main` |
| Deploy role | `insurance-dev-deploy-frontend` (GitHub OIDC; policies in [`deploy/iam/`](deploy/iam)) |

The app is in Tokyo because this AWS account cannot create a second Amplify app in ap-southeast-1 yet. The region does not matter much: Amplify serves the site from CloudFront edge locations everywhere.

### CI/CD

[`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml):

| Trigger | Jobs |
|---|---|
| Pull request | Lint, type-check and build |
| Push to `main` (or run manually) | Lint and build, then deploy the build to Amplify |

The deploy job assumes the AWS role through GitHub OIDC (no stored AWS keys) and runs [`deploy/amplify-deploy.sh`](deploy/amplify-deploy.sh). The script:

1. sets the app's rewrite rules;
2. uploads `dist/` as a manual deployment and waits for it;
3. checks that `/` and `/login` answer 200.

To deploy from your machine with your own AWS credentials:

```bash
npm run build
AWS_REGION=ap-northeast-1 AMPLIFY_APP_ID=d2a2g9l8y6i7dt \
  BACKEND_URL_SSM_PARAMETER=/insurance/dev/platform/public-url BACKEND_SSM_REGION=ap-southeast-1 \
  deploy/amplify-deploy.sh
```

### How the site reaches the backend

The production build ([`.env.production`](.env.production)) calls `/graphql` on its own origin, and Amplify proxies that path to the GraphQL gateway:

```
browser ──HTTPS──► https://main.<app>.amplifyapp.com/graphql ──Amplify proxy──► <gateway public URL>/graphql
```

Because the browser only talks to the site's own origin, the gateway needs no CORS entry for it.

The gateway's address is not stored in this repository. `insurance-platform-infrastructure` publishes its public base URL in SSM at **`/insurance/dev/platform/public-url`** (ap-southeast-1), currently `https://s8x0xxfsvg.execute-api.ap-southeast-1.amazonaws.com`. On every deploy the script reads it, appends `/graphql` and writes the proxy rule. When the backend URL changes, re-run the workflow (**Actions → CI/CD → Run workflow**); no code change is needed.

To point at a different backend without touching SSM, set the repository variable **`BACKEND_GRAPHQL_URL`** (full URL, e.g. `https://<host>/graphql`) under **Settings → Secrets and variables → Actions → Variables**; it takes precedence. Amplify accepts only `https://` proxy targets.

SPA routes (`/dashboard`, `/admin/users`, …) are rewritten to `/index.html` by the rule in [`deploy/amplify-custom-rules.json`](deploy/amplify-custom-rules.json).

## Known limitations

- **Tokens are stored in `localStorage`**, so any script running on the page can read them. Before production, move the refresh token to an `HttpOnly` cookie (needs support in the identity service).
- **Menu sections other than Dashboard are placeholders** until their services exist.
- **The bundle is a single chunk over 500 kB** (Vite warns on build). Split it per route with lazy loading when pages grow.
- **No automated tests yet.**
