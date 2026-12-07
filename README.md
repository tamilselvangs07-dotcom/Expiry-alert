# Expiry Alert

Expiry Alert is a responsive product expiry tracker. Create a private account, add products manually or by scanning QR data, review expiry dates in a dashboard and calendar, and receive opt-in SMS reminders.

## What is included

- React 18 and Vite web app with responsive dashboard, product search/filter, calendar, notification history, profile, mobile verification, settings, dark appearance, and QR scanning.
- Express API with PostgreSQL, JWT sessions, bcrypt password hashing, protected user-owned records, login rate limits, profile/password/account management, and validation.
- Twilio SMS integration. Reminders are only marked `sent` after Twilio accepts the request; failed sends keep the provider error and can be retried.
- Daily 9:15 AM Asia/Kolkata reminder job for verified numbers with SMS and reminder preferences enabled. Alerts are sent on expiry minus 2 days, minus 1 day, and expiry day. A database uniqueness constraint prevents duplicate sends per product and reminder date/type.

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL 14 or newer
- A Twilio account and a Twilio-capable destination number for SMS (optional for local development)

## Local setup

1. Create a PostgreSQL database, for example `expiry_alert`.
2. Apply the schema from the project root:

   ```bash
   psql "postgres://postgres:password@localhost:5432/expiry_alert" -f database/schema.sql
   ```

3. Copy `.env.example` to `.env` in the project root and set `DATABASE_URL`, a long random `JWT_SECRET`, `FRONTEND_URL`, and `PORT`.
4. For real SMS, set `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER`. Without credentials, account creation and products work, but verification/reminder messages cannot be sent. Configure your Twilio sender and destination permissions in Twilio before using live messaging.
5. Install and run from the project root:

   ```bash
   npm install
   npm run dev
   ```

   The frontend is at `http://localhost:5174`; the API is at `http://localhost:4000`. The Vite development server proxies `/api` to Express. Port 5174 avoids collisions with the other development server on port 5173 on this machine.

### Windows PowerShell

If PowerShell blocks the `npm` script, use `npm.cmd` instead. In the project root, create the database and apply the schema using your PostgreSQL credentials, copy `.env.example` to `.env`, fill in `DATABASE_URL` and `JWT_SECRET`, then run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5174`. Do not open `frontend/dist/index.html` directly: the built UI still requires the API, and opening the file directly bypasses Vite's `/api` proxy.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Express port (default `4000`) |
| `FRONTEND_URL` | Allowed browser origin (default `http://localhost:5174`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Private signing key; use a long random value |
| `JWT_EXPIRES_IN` | Session lifetime (default `7d`) |
| `SMS_PROVIDER` | Set to `twilio` to enable SMS |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_FROM_NUMBER` | Twilio sender in E.164 format |

Keep `.env` private and never commit provider credentials. Phone numbers must be entered in E.164 format, such as `+919876543210`. For Indian commercial messaging, configure an eligible sender and comply with applicable TRAI DLT registration, approved sender/template, consent, and provider requirements. The sample reminder text may need an approved template before delivery in India.

## Commands

```bash
npm run dev       # frontend + backend in development
npm run build     # production frontend build
npm start         # start API (configure hosting to serve frontend/dist separately)
```

The API expects the schema to be applied before startup. `GET /api/health` checks API and database connectivity. In deployment, serve the built frontend over HTTPS, run the API behind HTTPS, use a managed PostgreSQL database, set a strong secret and production CORS origin, and keep one scheduler instance active. If running multiple API replicas, move the reminder scheduler to a single worker to avoid concurrent jobs (database uniqueness still blocks duplicate records).

If login or signup says the API is unreachable, check that both dev processes are running and that `http://localhost:4000/api/health` returns `{"status":"ok","database":"connected"}`. If it reports the database as unavailable, start PostgreSQL, verify `.env`'s `DATABASE_URL`, and apply `database/schema.sql`.

## QR scanning

The scanner uses the browser camera through `html5-qrcode`; camera access requires HTTPS outside localhost and explicit browser permission. Structured QR JSON may include `product_name` or `name`, `category`, `brand`, `product_id` or `id`, `manufacturing_date`, `expiry_date`, `quantity`, and `description`. Unknown formats are added as a product name only. The user can edit all extracted information and must provide any missing expiry date before saving. Camera access can be unavailable in unsupported browsers; manual product entry remains available.

## SMS and account notes

- SMS reminders require a verified mobile number, enabled SMS preferences, and enabled reminder preferences.
- Registration sends a short-lived verification code when Twilio is configured. The profile page supports resend and verification.
- The API supports reset-code request and password reset endpoints. Reset codes are sent by SMS when configured.
- The test SMS control requires a verified number. Twilio acceptance is reported as provider acceptance, not handset delivery confirmation.
- Failed reminders are retained in notification history and can be retried there.

## Testing and smoke checks

After setup, use `npm run build` to validate the production frontend build. With PostgreSQL and the API running, visit `/api/health`, register using an E.164 mobile number, verify the number with the received code, add a product expiring in two days, and check dashboard/calendar/history. The scheduler runs at 9:15 AM IST; for a quicker integration check, use the test SMS control. Confirm provider acceptance and notification status in the API/UI. Do not use a live number unless you intend to send an SMS.

## GitHub upload

```bash
git init
git add .
git commit -m "Build Expiry Alert application"
git branch -M main
git remote add origin https://github.com/YOUR-ACCOUNT/expiry-alert.git
git push -u origin main
```

Ensure `.env` is not staged. Commit `.env.example`, source, schema, and documentation only.

## Deploy the frontend to Netlify

The root `netlify.toml` builds the React app and routes client-side paths to `index.html`. Connect this repository in Netlify and set the site environment variable `VITE_API_URL` to the public Express API base URL, including `/api` (for example, `https://your-api.example.com/api`). Redeploy after setting it; Vite embeds this value at build time. Configure the backend's `FRONTEND_URL` to the exact Netlify site origin, such as `https://your-site.netlify.app`.

Netlify hosts the frontend only. Deploy the Express API, PostgreSQL database, and expiry reminder worker separately on a Node-capable host. Keep Twilio and database credentials in that backend host's environment variables; never put secrets in Netlify frontend variables. Use HTTPS for both origins. The scheduler should run as a single worker process, since serverless frontend hosting does not provide a persistent background scheduler.

## Deploy the complete app to Render

The project includes `render.yaml` for a single-origin deployment: Render builds the React frontend, serves it from Express, provisions PostgreSQL, and the API initializes the idempotent schema before starting the reminder scheduler. The Blueprint file is nested in this larger repository, so select `frontend/src/Codex/Expiry_Alert/render.yaml` as the Blueprint path when creating it. Set Twilio credentials in the Render service environment to enable real SMS; do not commit them.

This Blueprint uses a paid always-on web service and a paid PostgreSQL instance so the daily reminder scheduler stays active and its database persists. Based on Render's current listed plans, those instances total about **$13/month** before tax or extra usage. Render's free PostgreSQL expires after 30 days, and free web services spin down while idle, so those plans are not configured here. See [Render pricing](https://render.com/pricing) and [Render free instance limits](https://render.com/docs/free) before deploying.

## API overview

Authentication: `POST /api/auth/register`, `/login`, `/forgot-password`, `/reset-password`; authenticated endpoints also include `/auth/me`, `/auth/verify-mobile`, and `/auth/resend-code`. Product CRUD lives at `/api/products`; notification history and retry at `/api/notifications`; settings at `/api/settings`; profile and account actions at `/api/profile`, `/api/password`, and `/api/account`; test SMS at `/api/test-sms`.
