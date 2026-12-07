# RIGIFIXAPP

RIGIFIXAPP is a repair-service management system with a customer-facing mobile/web app and an administrator workflow for managing repair requests.

## System overview

The system has three parts:

- **Expo app** (`App.js`): a React Native application for web, Android, and iOS. Customers can browse repair services, submit requests, track progress, and read notifications. Administrators can review customers and repair requests, update request statuses, and provide feedback.
- **PHP JSON API** (`api/`): runs under Apache in XAMPP and handles authentication, authorization, service and repair operations, and notifications. The app communicates with the API over HTTP; it does not connect directly to MySQL.
- **MySQL/MariaDB database** (`database/`): stores user accounts, API tokens, the service catalog, repair requests, status history, and notifications.

The app sends requests to `api/index.php?route=<route>`. API access uses expiring bearer tokens. Customer and administrator permissions are checked by the API.

## Repair workflow

Customers select a service, describe their device and issue, and submit a repair request. Each request can have a ticket number and moves through these statuses:

1. Request received
2. Diagnosing
3. In repair
4. Ready for pickup
5. Completed

Status changes and administrator feedback are recorded with the request. Notifications keep customers and administrators informed.

## Database

The main tables are:

- `users` and `admin_setup`: customer and administrator accounts and one-time administrator setup.
- `api_tokens`: hashed bearer tokens and their expiry times.
- `service_catalog`: available repair services.
- `repair_requests` and `repair_status_history`: repair details, current status, and status audit history.
- `notifications`: in-app notifications and read state.

## Run locally

See [XAMPP_SETUP.md](XAMPP_SETUP.md) for the full backend, database, API URL, and administrator setup instructions.

After configuring XAMPP and setting `EXPO_PUBLIC_API_URL` in your local `.env` file:

```sh
npm ci
npm start
```

The available app scripts are `npm run web`, `npm run android`, and `npm run ios`.

The setup guide also documents the existing database migrations for projects that already have an earlier schema. Do not run those migrations on a fresh database created from `database/schema.sql`.

## Security notes

- Local `.env` and `api/config.php` files are ignored by Git; configure them from the checked-in example files.
- The API stores password hashes and token hashes, uses prepared database statements, and checks administrator permissions server-side.
- Password reset requires an email delivery service, which is not configured by default.
- For deployment beyond local development, use HTTPS and a dedicated database account.
