# RIGIFIXAPP XAMPP and PHP setup

The Expo app talks to a PHP JSON API hosted by Apache in XAMPP. PHP connects to MySQL/MariaDB with PDO; the mobile app never connects directly to the database.

## 1. Create the database

1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Open `http://localhost/phpmyadmin`.
3. Select **Import**, choose `database/schema.sql`, and run it. This creates `rigifix_app` and its tables and inserts the initial repair services.
4. Copy `api/config.example.php` to `api/config.php`. Set the database host, name, username, and password to match your local MySQL setup. The example uses XAMPP's usual `root` account with an empty password; use a dedicated database user and password outside local development.
5. Test the API in a browser: `http://localhost/RigifixAPP/api/index.php?route=health`. It should return `{"ok":true}`.

## 2. Connect Expo to the API

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_URL` to the API URL reachable from the device:
   - Expo web on the same PC: `http://localhost/RigifixAPP/api`
   - Android emulator: `http://10.0.2.2/RigifixAPP/api`
   - Physical phone: `http://<PC-LAN-IP>/RigifixAPP/api` (find the PC address with `ipconfig`; keep the phone and PC on the same network and allow Apache through the firewall).
3. Restart Expo after changing `.env`, for example `npx.cmd expo start -c`.

## 3. Create the one-time administrator account

Create the first administrator once from a local PowerShell terminal:

```powershell
& 'C:\xampp\php\php.exe' 'C:\xampp\htdocs\RigifixAPP\api\create_admin.php'
```

The CLI password prompt is visible while typing. The app does not expose admin registration. A permanent database marker prevents setup from being repeated, even if the administrator is later deleted. Admins can view all registered customers' names, email addresses, phone numbers, and registration dates, receive a notification when a customer registers or creates a repair request, see every repair request, and update repair statuses. The customer directory is only available to authenticated admins.

If the admin password is forgotten, reset the password for the existing admin from a local PowerShell terminal:

```powershell
& 'C:\xampp\php\php.exe' 'C:\xampp\htdocs\RigifixAPP\api\reset_admin_password.php'
```

This CLI-only tool cannot create or promote accounts; it updates the password for an existing admin and revokes that account's active app sessions. Password input is visible while typing.

Never expose the database password or grant admin role from the app. The PHP API checks the stored role for every admin operation.

## Database and API

- `users`: customer identity, password hash, and role.
- `api_tokens`: hashed bearer tokens with expiry.
- `service_catalog`: active repair services.
- `repair_requests`: device issue description, ticket number, current status, and latest admin feedback.
- `repair_status_history`: repair status audit trail.
- `notifications`: customer and administrator in-app notifications.

PHP uses PDO prepared statements, `password_hash`/`password_verify`, and per-user bearer tokens. Repair creation, status updates, and admin feedback write their related notifications in a transaction. Customers can see repair issue details and admin feedback in the app. The app polls for changes every 15 seconds because this local PHP API does not provide Supabase Realtime.

Password reset is not available until an email delivery service is configured on the PHP backend; the API returns an explicit error rather than showing a false success. Use HTTPS and a dedicated database account before exposing the API beyond a trusted development network.

### Existing database migration

If you already installed the earlier schema and have a `profiles` table, run `database/migrate_profiles_to_users.sql` once in phpMyAdmin. It renames the table and preserves existing accounts and foreign-key data. Do not run it on a fresh install created from the current `database/schema.sql`.

If you already use the `users` table, run `database/migrate_admin_setup_once.sql` once in phpMyAdmin before creating the first admin. It adds the permanent setup marker and marks setup as completed if an administrator already exists.
