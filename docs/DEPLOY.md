# Deploying A2EFlow

A2EFlow is a free visual canvas; there is no product purchase, subscription, trial, or paid-access gate. Model generation is separate and **not free**: each user supplies a token for Cheap.dev (default) or compatible A2E.ai API access, and the selected provider bills usage to that user's account.

## Canvas and account modes

The hosted A2EFlow deployment uses Supabase authentication for `/dashboard` and account-backed cloud saves. Self-hosted installs without Supabase environment variables run in local-only mode: `/dashboard` opens without sign-in and the canvas autosaves in that browser. The landing page and simulated `/demo` are public in either mode. API tokens are stored in browser storage and sent directly to the selected API provider, not to the A2EFlow app server.

## Optional account setup

Configure Supabase when you want account sign-in and cross-device workflow sync:

1. Create a Supabase project.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the deployment environment (legacy anon-key environment names remain supported).
3. Run `supabase/schema.sql` in the Supabase SQL editor for workflow and settings tables.
4. Enable a sign-in provider. These are two different consoles with two different URLs — mixing them up causes `redirect_uri_mismatch`:
   - **Supabase → Authentication → URL Configuration → Redirect URLs**: add `{origin}/auth/callback` (where Supabase sends the user back after the provider).
   - **Google Cloud Console → Credentials → your OAuth client → Authorized redirect URIs**: add `https://<PROJECT-REF>.supabase.co/auth/v1/callback` — that is the only URI Google checks for this flow, never your app URL. Your app origins (`https://<your-domain>`, `http://localhost:3000`) go in **Authorized JavaScript origins** instead, and the Client ID there must match Supabase → Authentication → Providers → Google.
5. Deploy/restart and test sign-in, callback, and sync. With Supabase configured, confirm signed-out requests to `/dashboard` redirect to `/login`; without Supabase, confirm `/dashboard` opens in local-only mode. `/demo` remains public in both cases.

## Owner-issued redeem-code budgets

The optional owner dashboard is available at `/admin` only to signed-in accounts listed in the server-only `OWNER_DASHBOARD_EMAILS` Vercel variable (comma-separated email allowlist). The current deployment allowlists the owner account. Never prefix this variable with `NEXT_PUBLIC_`.

To enable pooled API access and redeem codes:

1. In Vercel, add the provider secrets as server-only variables named `api1`, `api2`, `api3`, and so on. Their names appear in the owner dashboard; their values are read only by server routes and are never returned to the browser. Use encrypted/sensitive variables and do not reuse these names for non-provider values.
2. Confirm `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (or the supported legacy service-role key) are set only as server variables.
3. Run `supabase/redeem-codes.sql` in the Supabase SQL editor. It creates the code, grant, and usage-ledger tables plus atomic RPCs for one-time redemption and budget reservation.
4. Redeploy after the variables and schema are ready. Issue one-time codes at `/admin`; signed-in users redeem them from API token settings.

Each issued code selects one `apiN` slot and a gateway: A2E.ai budgets are in published credits; Cheap.dev budgets are in USD. The server blocks unpriced requests and reserves the verified pre-run quote before it forwards a generation request. These are quote-based limits, not a guarantee of the provider's final charge; the provider can bill a different amount. Keep an appropriate account balance and provider-side limits on every pooled key. Revoke codes promptly if a key is rotated or abused.

## API gateways and usage

Cheap.dev is the default API gateway and supplies the live USD catalog used for estimates. Users may also select the compatible A2E.ai API if they have A2E API access. Multiple named profiles can be stored in the browser and selected per model node; keys are scoped to their API origins and sent directly to the selected provider. The selected provider controls model access, pricing, balance, billing, and API availability. Direct A2E.ai estimates use A2E-published credits only for exact supported variants; unmapped variants remain unpriced. A profile may optionally display an approximate USD equivalent using a user-entered rate, but this is not an official provider price and is excluded from USD budget enforcement. Never imply that real generations are free.

## Existing hosted deployment

The current hosted A2EFlow project is the Vercel project **a2eflow** in the **JDS Dev** team. It is connected to the GitHub repository `jdsdevofficial-spec/JDS-A2EFLOW1` on `main` and serves `a2eflow.com` and `www.a2eflow.com`.

For this source replacement, preserve the existing Vercel project, its Git integration, custom domains, environment variables, and Supabase project. The intended rollout is to update the target repository's `main` contents from the validated `newa2e1` source—not to create a second production project or move the domains. Keep credentials and provider keys in their existing secret stores; never add their values, project service-role keys, or local `.env` files to Git.

### Existing Vercel environment-variable contract (audited 2026-12-31)

The existing `a2eflow` project already contains the variable names consumed by this source. A repository replacement does **not** require copying, recreating, decrypting, or rotating those values: the Vercel project and its environment variables remain attached to the same project ID.

| Variable(s) | Used by this source | Existing scope | Handling |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes — browser and session client | Production | Public URL; retain |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes — preferred public key | Production | Publishable key; retain |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes — legacy fallback | Production | Public anon key; retain |
| `SUPABASE_URL` | Yes — server fallback | Production | Non-public config; retain |
| `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ANON_KEY` | Yes — server fallbacks | Production | Public publishable/anon keys; retain |
| `SUPABASE_SECRET_KEY` | Yes — privileged server DB client | Production | Secret; never expose to browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes — legacy privileged fallback | Production | Secret; never expose to browser |
| `OWNER_DASHBOARD_EMAILS` | Yes — owner allowlist | Production, Preview | Server-only; preserve exact value |
| `api1`–`api10` | Yes — pooled provider key slots | Production, Preview | Server-only secrets; preserve exact values |
| `RESEND_API_KEY` | Not read by current source | Production, Preview, Development | Preserve existing integration; Supabase Auth SMTP is configured separately |
| `NEXT_PUBLIC_SITE_URL` | Not read by current source | Production | Preserve existing project setting |
| `SUPABASE_PROJECT_REF`, `SUPABASE_JWT_SECRET` | No direct app read | Production | Integration-managed; retain |
| `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_USER`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, `POSTGRES_POOLER_HOST` | No direct app read | Production | Vercel/Supabase integration-managed; retain |

**Preview isolation:** the existing Supabase URL, browser keys, and privileged server key are Production-scoped. Keep them Production-only. The existing Preview scope on `api1`–`api10` and `OWNER_DASHBOARD_EMAILS` does not make Preview database-ready: without Preview Supabase client/server credentials, authentication, cloud saves, owner routes, and pooled redeem-code routes must not be treated as production-equivalent. Do not expand production Supabase secrets into Preview. If Preview needs full integration testing, provision a separate non-production Supabase project and use Preview-only variables for it.

**Supabase email:** the existing Supabase Auth SMTP configuration (Resend SMTP host, port, sender identity) is project-level Auth configuration, not a Vercel variable. Keep it on the existing Supabase project. The `RESEND_API_KEY` variable does not replace that SMTP setup.

**Key-name compatibility:** `src/lib/supabase/env.ts` prefers `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, accepts `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and supports unprefixed server fallbacks. Privileged access prefers `SUPABASE_SECRET_KEY` and falls back to `SUPABASE_SERVICE_ROLE_KEY`. The source supports both modern Supabase key formats and legacy aliases without changing live credentials.


Before production rollout:

1. Confirm the target repository's `main` points to the reviewed replacement commit.
2. Confirm the existing Vercel project still links to `jdsdevofficial-spec/JDS-A2EFLOW1` and retains the production environment variables.
3. Check the required Supabase public and server-side variables, owner allowlist, and any configured pooled provider keys in Vercel without printing or copying their values.
4. Verify the production domains, sign-in callback, dashboard redirect, cloud save, pricing, redeem flow, and owner dashboard on a preview before promoting.
5. The current Vercel project uses Node.js `26.x`. The source package engine range and both CI build jobs are aligned to Node.js 26 so the release gate tests the same major runtime as production.

### Email links must use the token-hash form

Supabase's default email templates point at `{{ .ConfirmationURL }}`, which returns `/auth/callback?code=…`. That code only exchanges in the browser holding the PKCE `code_verifier` cookie from when the link was requested, so a link opened on a phone — or in a webmail in-app browser — fails with *"PKCE code verifier not found in storage"*. The callback route also finishes **token-hash** links (`?token_hash=…&type=…` → `verifyOtp`), where the proof is in the URL and any browser can complete the sign-in. Paste these bodies in Authentication → Emails so the emails use that form:

**Magic Link**

```html
<h2>Your sign-in link</h2>

<p>Follow the link below to sign in. This link expires shortly and can only be used once.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=magiclink">Sign in</a></p>
```

**Confirm signup**

```html
<h2>Confirm your email address</h2>

<p>Follow the link below to confirm this email address and finish signing up.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup">Confirm email address</a></p>
```

**Reset password**

```html
<h2>Reset your password</h2>

<p>We received a request to reset your password. Follow the link below to choose a new one.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery">Reset password</a></p>
```

`{{ .SiteURL }}` is the project's Site URL, so these links always land on the production origin — for local development, sign in with Google or swap in your `http://localhost:3000` origin temporarily. Links are single-use: an email preview bot or a second click will report an expired link, and the callback says so in plain language instead of printing the provider error.

## Verify before launch

See [LAUNCH-CHECKLIST.md](./LAUNCH-CHECKLIST.md) for free-access, balance persistence, API cost clarity, and build checks. For the user flow, see [GETTING-STARTED.md](./GETTING-STARTED.md).
