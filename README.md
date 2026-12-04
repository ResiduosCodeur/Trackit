<h1> Welcome to TrackIt! </h1>

## Password recovery

For an existing database, run `database/migrations/add_password_recovery.sql` once.
New installations get the same columns from `database/schema.sql`.

Set these server environment variables and restart the app.

- `NEXTAUTH_URL` is Trackit's public origin. Use HTTPS in production.
- `SMTP_HOST` is your email provider's outgoing SMTP hostname.
- `SMTP_PORT` defaults to `587` with STARTTLS. Use `465` for implicit TLS.
- `SMTP_USER` and `SMTP_PASSWORD` are the SMTP credentials issued by your provider.
- `PASSWORD_RESET_FROM` is a sender your SMTP provider authorizes, such as `Trackit <accounts@example.com>`.

Password accounts can request a single-use link from the sign-in form. Google-only accounts can continue with Google.
