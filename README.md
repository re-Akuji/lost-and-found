# Lost & Found Board

A web application for posting lost and found items, browsing reports, and managing your own listings.

## Requirements

- Node.js 18.11 or later
- MySQL 8 or a compatible MySQL server

## Local setup

1. Install the dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and set your local MySQL connection values. Generate a private session secret with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Set the result as `SESSION_SECRET`. Do not commit `.env` or reuse a session secret between environments.

3. Create the application database and tables using your local MySQL client:

   ```sh
   mysql -u your_mysql_user -p < db/schema.sql
   ```

4. Start the app:

   ```sh
   npm start
   ```

   For development with automatic restart on file changes, use `npm run dev`. Open `http://localhost:3000`.

`CORS_ORIGINS` is optional. When a frontend is hosted on a separate origin, set it to a comma-separated list of exact origins, including the scheme and port where applicable. Same-origin use does not require it.

## Development sample data

`db/seed.sql` contains sample users and listings for a disposable local database. The sample accounts share a known development password. Never run this seed against a public or production database.

## Security and deployment notes

- Report creation uses the signed-in account email. Public report listings omit contact email and phone; `/api/reports/mine` returns the signed-in user's own reports.
- Status updates and deletion are limited to reports whose stored email matches the signed-in account.
- `SESSION_SECRET` is required and must be at least 32 characters. Production API errors hide internal error details.
- The app uses Express's in-memory session store for local development. It deliberately refuses to start with `NODE_ENV=production` until a persistent session store is configured. The project does not create or modify database tables for session storage.
- Use HTTPS and configure a persistent session store before deploying. Do not expose the development server directly to the public internet.

## License

This project is available under the MIT License. See [LICENSE](LICENSE).
