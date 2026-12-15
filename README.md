# insurance-frontend-service

Web frontend of the Insurance Platform: a **React 19 + TypeScript** single-page app built with **Vite**, styled with **Tailwind CSS v4** and **shadcn/ui**. It talks to the backend only through the **GraphQL gateway** (`insurance-graphql-gateway`).

## Features

- **Sign-in** against the identity service (`login`, `refreshToken`, `logout`, `me`), with clear messages for each error code (wrong credentials, locked account, unverified email, disabled account).
- **Session handling**: the session survives a reload, the access token is refreshed shortly before it expires, and refreshes are never run twice in parallel (a reused refresh token revokes the whole session server-side).
- **Protected routes**: signed-out users go to `/login` and come back to the page they asked for after signing in.
- **Sidebar menu** grouped by area (Operations, Finance, Administration). Each item needs a permission from the RBAC catalog and is hidden without it; opening its URL directly shows a 403 page. Collapses to icons (`Ctrl/⌘ + B`) and becomes a sheet on mobile.
- **Products** (product service): the catalog and what is on sale, product creation, versions from draft through approval to sale (submit, approve or reject, publish, suspend, reactivate, retire), plans, coverages, benefits, premiums, eligibility rules with an applicant check, and an audit history. See [Products](#products).
- **Quotations** (quotation service): price a product on sale for a customer with a live premium preview, then revise, accept, reject or cancel the quote. See [Quotations and applications](#quotations-and-applications).
- **Applications** (quotation service): opened when a quote is accepted; complete the applicant, insured parties and documents against a submission checklist, submit for underwriting, reply to underwriting's requests, or withdraw.
- **Pricing rules** (quotation service): the rule set in force (loadings, surcharges, discounts, tax), its versions, and new versions.
- **Customers** (customer service): search and filter, register individuals and companies with duplicate review, activate / deactivate / reactivate, edit profile, contacts, addresses and identification documents, and an audit history. See [Customers](#customers).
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
| API | GraphQL over `fetch` (no client library), server state cached with TanStack Query v5 |
| Lint | oxlint |

## Run locally

### 1. Start the backend

The app needs the identity service and the gateway running:

```bash
# insurance-identity-service: API on :5007, Postgres on :5432, seeds the "demo" tenant
cd ../insurance-identity-service && docker compose up --build -d

# insurance-graphql-gateway: Apollo Router on :4000
cd ../insurance-graphql-gateway && make compose && make up

# insurance-customer-service: subgraph on :5001 (needed for the Customers screens)
# insurance-product-service:  subgraph on :5002 (needed for the Products screens)
# after they start, recompose the gateway so it exposes their latest schemas:
cd ../insurance-graphql-gateway && make sync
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
├── main.tsx, App.tsx          # Entry; providers: Theme → Tooltip → Auth → Query → Router
├── router.tsx                 # Routes, generated from the navigation config
├── config/
│   └── navigation.ts          # Menu groups, items, icons, required permissions
├── features/
│   ├── auth/                  # GraphQL auth calls, session storage, AuthProvider,
│   │                          #   useAuth, route guards, error messages
│   ├── applications/          # Application API, hooks, types, submission checklist and
│   │                          #   the detail-page sections
│   ├── customers/             # Customer API, query hooks, types, labels, error mapping,
│   │                          #   the detail-page sections and CustomerPicker
│   ├── products/              # Product API, query hooks, types, labels, error mapping,
│   │                          #   lifecycle rules and the version-page sections
│   ├── quotations/            # Quotation and pricing API, hooks, types, terms editor,
│   │                          #   premium breakdown and lifecycle actions
│   └── theme/                 # ThemeProvider, useTheme, light/dark toggle
├── components/
│   ├── form/                  # Shared form pieces: FormDialog, ConfirmDialog, FormField,
│   │                          #   CheckboxField, country inputs, ItemMenu, formReader
│   ├── layout/                # AppLayout (sidebar + top bar), AppSidebar, NavUser
│   └── ui/                    # shadcn/ui components (generated, edit with care)
├── pages/                     # Login, Dashboard, Section placeholder, 403,
│                              #   customers/ (list, new, detail),
│                              #   products/ (list, new, product, version),
│                              #   quotations/ (list, new, detail, revise),
│                              #   applications/ (list, detail), pricing/
├── lib/                       # graphql client, API error messages, formatting, cn()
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

## Customers

Screens for the customer service, reached through the gateway like every other call.

| Path | Screen | Permission |
|---|---|---|
| `/customers` | Search by name, customer number, exact email or phone, type and status. Filters and page live in the URL. | `customer:read` |
| `/customers/new` | Register an individual or a company, optionally with a first contact, address and identification, and activate at once. | `customer:create` |
| `/customers/:id` | Profile, contacts, addresses, documents, lifecycle actions and history. | `customer:read` (editing: `customer:update`, deactivating: `customer:deactivate`, history: `audit:read`) |

Business rules the UI follows (from the customer service docs):

- **Duplicates**: when registration returns `POTENTIAL_DUPLICATE`, the form shows the matching customers. *Register anyway* resubmits with `acknowledgePotentialDuplicates: true`.
- **Activation** needs at least one contact and one address, and a company also needs a *Registered* address. The Activate button stays disabled, with the missing items listed, until they exist.
- **Reasons**: deactivating, reactivating, changing a name or date of birth, and changing or removing an identification require a reason.
- **Inactive customers** are read-only until reactivated.
- **Identification numbers** are shown masked. The full number is fetched only for users with `customer:read_sensitive`.
- **Errors**: `VALIDATION_ERROR` messages are shown next to the matching field, domain reasons (`customer.phone_invalid`, …) as readable messages, and a `CONCURRENCY_CONFLICT` reloads the customer.

Code lives in [`src/features/customers/`](src/features/customers/) (API, hooks, types, labels, errors, section components) and [`src/pages/customers/`](src/pages/customers/).

## Products

Screens for the product service. A product has a stable identity (code, line of business) and versions; each version holds the terms: currency, sales window, channels, plans and eligibility.

| Path | Screen | Permission |
|---|---|---|
| `/products` | *All products*: search by name and line, with each product's latest version and the version on sale. *On sale*: what a sales channel sees (`availableProducts`) on a date, through a channel. | `product:read` |
| `/products/new` | Create a product and its first version as a draft. | `product:create` |
| `/products/:id` | Product details, its versions, *New version* (copies a version into a new draft), and history. | `product:read` (editing and new versions: `product:update`, history: `audit:read`) |
| `/products/:id/versions/:versionId` | Terms, plans with coverages, benefits and premium, eligibility rules and checker, lifecycle actions, and the version's history. | see below |

Lifecycle buttons follow the version's status and the user's permissions:

```
Draft ──submit──► Pending approval ──approve──► Approved ──publish──► Active ⇄ Suspended
  ▲                    │ reject (reason)            │                   │          │
  └────────────────────┘                            └──── retire (reason) ┴──────────┘──► Retired
```

| Action | Permission | Notes |
|---|---|---|
| Edit terms, plans, coverages, benefits, rules | `product:update` | Draft only. Released terms change through a new version. |
| Set premium | `product:pricing_manage` | Premiums are only fetched and shown with `product:pricing_read`. |
| Submit | `product:submit` | Disabled until `validationProblems` is empty; the page lists what is missing. |
| Approve / reject | `product:approve` | Maker-checker: the submitter may not decide (off in local development). |
| Publish | `product:publish` | Ends the sales window of the version on sale on the day the new one starts. |
| Suspend / reactivate | `product:suspend` | Suspension and retirement need a reason. |
| Retire | `product:retire` | |

The *Check an applicant* box runs `checkEligibility` for a plan, date of birth and country, as a sales channel would before quoting.

Code lives in [`src/features/products/`](src/features/products/) and [`src/pages/products/`](src/pages/products/).

## Quotations and applications

Screens for the quotation service, which prices products for customers and turns accepted quotes into applications for underwriting.

| Path | Screen | Permission |
|---|---|---|
| `/quotations` | Quotes by status (or for one customer, `?customerId=`), and *Open* by quote number. | `quotation:read` |
| `/quotations/new` | Pick an active customer, a product on sale on the start date, a plan and optional coverages, the insured people, the period, payment frequency and discount codes. *Calculate premium* runs `previewPremium` (nothing is stored); *Create quotation* saves it. | `quotation:create` |
| `/quotations/:id` | Terms, premium breakdown, revisions, status history, and the actions below. | `quotation:read` |
| `/quotations/:id/revise` | The same editor, product locked, with an optional reason. | `quotation:update` |
| `/applications` | Applications by status, and *Open* by application number. | `application:read` |
| `/applications/:id` | Underwriting requests, applicant, insured parties, documents, the submission checklist, the accepted quote and history. | `application:read` (editing: `application:update`, submit and reply: `application:submit`, withdraw: `application:withdraw`) |
| `/admin/pricing` | The rule set in force, its versions, and *New version*. | `pricing:read` (new version: `pricing:manage`) |

Quotation lifecycle:

```
Quoted ──accept (current revision)──► Accepted ──► application opened
  │ revise: new revision, priced again, valid 30 more days
  ├── reject (optional reason) ──► Rejected
  ├── cancel (reason required) ──► Cancelled
  └── 30 days pass ──► Expired (shown as soon as the date passes)
```

- **Accepting** sends the current revision number, so terms revised meanwhile are never accepted by mistake. It opens the application and the page goes there.
- **A revision keeps the product.** A new product means a new quotation.
- **Creating** sends a `clientRequestId` per form, so saving twice after a lost response does not create two quotes.
- **The premium shown** is the server's breakdown (base, risk adjustments, surcharges, discounts, tax) with the pricing rule version used.

Application lifecycle: `Draft → Submitted → Under review → Approved / Rejected`, with `More information required` when underwriting asks for something, and `Withdrawn` until a decision.

- **Editing** (applicant, insured parties, documents) is allowed in *Draft* and *More information required*. Each save sends the whole list.
- **The submission checklist** mirrors the service's checks: applicant with birth or incorporation date, email or phone, address and identification; every insured person with a birth date and identification; insured people matching the quoted birth dates; and a start date not yet passed. Required documents are configured on the server, so a refused submission lists the ones missing.
- **Fill in from customer** copies the customer's name, birth or incorporation date, primary email, phone and address into the applicant. An identification number is copied only when the user can see it unmasked.
- **Replying to underwriting** (`provideAdditionalInformation`) sends the reply and returns the application to underwriting.

Code lives in [`src/features/quotations/`](src/features/quotations/), [`src/features/applications/`](src/features/applications/), [`src/pages/quotations/`](src/pages/quotations/), [`src/pages/applications/`](src/pages/applications/) and [`src/pages/pricing/`](src/pages/pricing/).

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

- **Only `SUPER_ADMIN` holds product, quotation and pricing permissions.** The identity catalog has the `product:*`, `quotation:*` and `pricing:*` codes (migrations `AddProductPermissions` and `AddQuotationPermissions`), but no other system role grants them yet, so other users do not see Products, Quotations or Pricing rules. Locally the product and quotation services run with auth disabled.
- **New version from an older version fails.** The product service cannot copy a version it is given by id (`createProductVersion` with `basedOnVersionId` hits an EF Core tracking error). The UI omits the id when the latest version is chosen, which the server copies by default, so only copying an older version fails.
- **Tokens are stored in `localStorage`**, so any script running on the page can read them. Before production, move the refresh token to an `HttpOnly` cookie (needs support in the identity service).
- **Menu sections other than Dashboard, Products, Customers, Quotations, Applications and Pricing rules are placeholders** until their services exist.
- **Required application documents are not listed in advance.** The quotation service has no query for its configured document types, so they appear only when a submission is refused.
- **The bundle is a single chunk over 500 kB** (Vite warns on build). Split it per route with lazy loading when pages grow.
- **No automated tests yet.**
