# LifeLink

LifeLink is a community blood-donation coordination MVP. It connects donors with
people requesting blood and supports donation history, local donation camps,
notifications, and account administration.

> **Important:** LifeLink is not a medical service and does not determine blood
> compatibility, verify donor eligibility, or replace advice from a licensed
> healthcare professional. For urgent medical needs, contact the treating
> hospital or local emergency services. Confirm all donation arrangements with
> healthcare providers.

## Features

- Donor and recipient registration, sign-in, and editable profiles
- Search for available donors by blood group and city
- Create blood requests and notify matching registered donors
- Send real-time emergency alerts to available, opted-in matching donors
- Donor responses to requests, with in-app notifications to requesters
- Donation appointment and completion records
- Donation camp discovery and registration
- Admin dashboard, account directory, and account activation controls
- Responsive dashboard UI and protected API routes

## Requirements

- Node.js 20 or later and npm
- MongoDB locally or a MongoDB Atlas connection string

## Run locally

1. Configure the API environment:

   ```powershell
   Copy-Item Backend\.env.example Backend\.env
   ```

   Set `MONGODB_URI`, a strong random `JWT_SECRET` of at least 32 bytes, and an
   `ADMIN_SETUP_KEY` in `Backend\.env`. Keep these values private.

2. Install and start the API in a terminal:

   ```powershell
   cd Backend
   npm install
   npm run dev
   ```

3. Configure and start the frontend in another terminal:

   ```powershell
   Copy-Item Frontend\.env.example Frontend\.env
   cd Frontend
   npm install
   npm run dev
   ```

4. Open the Vite URL printed in the terminal (normally
   `http://localhost:5174`). The API health check is at
   `http://localhost:5000/api/health`.

## Create the first administrator

Create a strong `ADMIN_SETUP_KEY` in `Backend\.env`, then use it once to create
the initial administrator account. For example, from PowerShell:

```powershell
$body = @{
  name = "Platform Admin"
  email = "admin@example.com"
  password = "replace-with-a-long-unique-password"
  setupKey = "the-value-from-ADMIN_SETUP_KEY"
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/admin/setup `
  -ContentType "application/json" -Body $body
```

The setup endpoint is disabled after an administrator exists. Do not expose the
setup key publicly; use HTTPS and a secret manager for deployed environments.

## Configuration

### Backend (`Backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port; defaults to `5000` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Random signing secret, at least 32 bytes |
| `CLIENT_URL` | No | Allowed frontend origins, comma-separated; defaults to Vite local URL |
| `ADMIN_SETUP_KEY` | For initial setup | Secret used once to create the first administrator |
| `NODE_ENV` | No | Set to `production` for deployment |

### Frontend (`Frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | API base URL; defaults to `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | No | Socket.IO server URL; defaults to the API host |

## Emergency blood requests

Recipients can mark a request as an emergency and provide a contact number and
description. Donors must be available and enable **Receive emergency alerts** in
their profile. The authenticated Socket.IO connection then delivers the request
only to active, opted-in donors with the matching blood group. Emergency
request details are limited to the requester, administrators, and matching
opted-in donors. Acceptances are capped at the requested number of units.

The Socket.IO endpoint uses the same host and `CLIENT_URL` origins as the API.
The frontend derives its socket URL from `VITE_API_URL`; set `VITE_SOCKET_URL`
only when the Socket.IO server is hosted at a different URL.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/donors`
- `GET|POST /api/requests`, `POST /api/requests/:id/respond`
- `GET|POST /api/donations`, `PATCH /api/donations/:id`
- `GET /api/camps`, `POST /api/camps/:id/join` (admins can create camps)
- `GET /api/notifications`, `PATCH /api/notifications/read-all`
- `/api/admin/*` (administrator access)

Authenticated API calls use `Authorization: Bearer <token>`.

### Test real-time emergency alerts locally

1. Start MongoDB, the backend, and the frontend using the commands above.
2. Register a recipient account and a donor account with the same blood group.
3. Sign in as the donor, open **Account settings**, enable both **Available to
   donate** and **Receive emergency alerts**, and save.
4. Open **Notifications** in the donor session and check that its connection
   status reads **Connected**.
5. In a separate browser/private window, sign in as the recipient and create an
   emergency request with a future needed-by date, contact number, hospital,
   location, units, urgency, and description.
6. The donor window should receive the alert without refreshing. Test **Reject**
   to dismiss it, or create another request and test **Accept request**. The
   recipient should receive an in-app notification immediately; for requests
   needing multiple units, further eligible donors can accept until all places
   are filled.

## Production checklist

Before deploying, configure HTTPS, secrets and database access controls, backups,
email/SMS delivery and abuse monitoring. Add verification and moderation
workflows appropriate to your region, review privacy and healthcare regulations,
and arrange clinical review. This MVP does not send email/SMS or provide
real-time emergency dispatch.
