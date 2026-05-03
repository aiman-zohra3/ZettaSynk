# Qualified Lead Email — SMTP and workflow setup

This document explains how **ZettaSynk** sends email when a CRM lead is moved to the **Qualified** stage only, using the **Qualified Lead Email** workflow and Gmail SMTP.

## What runs when

1. A lead’s pipeline stage changes to a stage whose name maps to **Qualified** (Odoo stage label contains `qualified`, case-insensitive).
2. The backend emits a `lead_stage_changed` event with `new_stage: "qualified"` and the lead’s **`email_from`** as the recipient.
3. The workflow **Qualified Lead Email** (`qualified_email`) runs and sends one email via SMTP.

If the lead has **no email** (`email_from` empty), the workflow cannot send mail and the run is logged as **FAILED** (see execution logs).

## Frontend

- **Logs and email template (no workflow JSON / stats cards):**  
  [http://localhost:3000/workflows/qualified_email](http://localhost:3000/workflows/qualified_email)
- Opening `/workflows/qualified_email` in the generic “workflow id” route redirects to that page.

## How the backend reads SMTP

- On startup, **`app/main.py`** calls **`python-dotenv`** to load **`backend/.env`** into **`os.environ`** before other imports.
- **`app/config.py`** (`pydantic-settings`) also reads the same file into **`Settings`** (e.g. `SMTP_PASSWORD`).
- The workflow mailer reloads SMTP from **Settings + environment** on each send, strips **spaces** from Gmail app passwords, and logs a clear error if **`SMTP_PASSWORD`** is empty.

Restart the API after changing `.env`.

## Backend environment variables

Add these to **`backend/.env`** (restart the API after changes).

| Variable | Purpose | Example |
|----------|---------|---------|
| `SMTP_HOST` | SMTP server | `smtp.gmail.com` |
| `SMTP_PORT` | Port (TLS) | `587` |
| `SMTP_USE_TLS` | Use STARTTLS | `true` |
| `SMTP_USERNAME` | Gmail address used to log in | `aimanzohra02@gmail.com` |
| `SMTP_PASSWORD` | **App password** (not your normal Gmail password) | *(16-character app password)* |
| `SMTP_FROM_EMAIL` | “From” address (should match the account Gmail expects) | `aimanzohra02@gmail.com` |
| `SMTP_FROM_NAME` | Display name in the From header | `ZettaSynk` |

Defaults in code use **`aimanzohra02@gmail.com`** for username/from when variables are unset; **sending still requires `SMTP_PASSWORD`** to be set.

If you pasted a 16-character app password **with spaces** (as Google shows it), you can leave them in — the server removes spaces before login.

### Gmail: create an app password

1. Open Google Account → **Security**.
2. Enable **2-Step Verification** if it is not already on.
3. Go to **App passwords** (search “App passwords” in Google Account).
4. Create an app password for **Mail** / **Other** (e.g. “ZettaSynk”).
5. Copy the 16-character password into **`SMTP_PASSWORD`** in `.env` (no spaces).

Normal account passwords do not work with `smtp.gmail.com` for most clients.

### Example `.env` block

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USE_TLS=true
SMTP_USERNAME=aimanzohra02@gmail.com
SMTP_PASSWORD=your-16-char-app-password
SMTP_FROM_EMAIL=aimanzohra02@gmail.com
SMTP_FROM_NAME=ZettaSynk
```

## Email template (subject, body, from)

- Default template is initialized in the backend with **From:** `aimanzohra02@gmail.com`.
- You can edit **From**, **Subject**, and **Body** in the UI at **`/workflows/qualified_email`**; changes are saved via `PUT /api/v1/workflows/qualified_email/template`.
- Body and subject support placeholders: **`{lead_name}`**, **`{company_name}`** (company comes from Odoo `partner_name` on the lead).

**Important:** The template “From email” should be the **same mailbox** you authenticate with (`SMTP_USERNAME`), or Gmail may reject or rewrite the message.

## How to verify

1. Set `.env` SMTP variables and restart the backend.
2. In Odoo CRM (or your CRM UI), open a lead that has **Email** filled in.
3. Move the lead to **Qualified**.
4. Open [http://localhost:3000/workflows/qualified_email](http://localhost:3000/workflows/qualified_email) and confirm a **SUCCESS** log (or read the error in **FAILED** if SMTP misconfigured).
5. Check the lead’s inbox (and spam).

## Troubleshooting

| Symptom | What to check |
|---------|----------------|
| `Authentication failed` | `SMTP_USERNAME` / `SMTP_PASSWORD`; use an **app password**. |
| `Connection refused` | Firewall; `SMTP_HOST` / `SMTP_PORT`; try `587` + `SMTP_USE_TLS=true`. |
| Email “sent” but not received | Spam folder; From address vs authenticated user mismatch. |
| Workflow FAILED, “No lead email” | Set **Email** on the lead in Odoo (`email_from`). |
| Template changes lost after server restart | Defaults are in-memory; re-save from UI or persist templates in a DB in production. |

## API reference (for developers)

- `GET /api/v1/workflows/qualified_email` — workflow metadata, logs, and email template when applicable.
- `PUT /api/v1/workflows/qualified_email/template` — JSON body: `from_email`, `subject`, `body`.
- `POST /api/v1/workflows/trigger` — manual test with body like:  
  `{"event_name": "lead_stage_changed", "event_data": {"lead_id": 1, "lead_name": "Test", "new_stage": "qualified", "email": "you@example.com", "company_name": "Acme"}}`

## Security notes

- **Never commit** `.env` or real passwords to git.
- Rotate app passwords if they are exposed.
- In production, prefer a dedicated sending domain and SPF/DKIM as recommended by your provider.

## Workflow history on disk

Logs, counters, follow-ups, inventory alerts, email template overrides, and low-stock cooldown timestamps are saved to:

**`backend/data/workflows_history.json`**

They are reloaded when the API starts, so the **Workflows** dashboard and log pages keep history across backend restarts. Ensure the API process can read/write that path (the `backend/data/` folder is created automatically).
