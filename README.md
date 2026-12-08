# ABC Hardware

React/Vite frontend with an Express API and MongoDB Atlas storage for products, quotations, customers, and employee accounts.

## Run locally

1. Copy `.env.example` to `.env` in the project root.
2. Set `MONGODB_URI` to the connection string for your Atlas database. Set a private `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a random `JWT_SECRET` with at least 32 characters.
3. In one terminal, run `npm run server`.
4. In another terminal, run `npm run dev` and open the local URL Vite prints.
5. Sign in with the admin password from `.env`. The first server startup creates that admin account if it does not exist yet. Sign-in requires a unique password for each employee account.

To change the existing initial admin account's password, set `ADMIN_PASSWORD` to the desired value in `.env`, confirm `ADMIN_EMAIL` matches that account, and run `npm run admin:password`. The command updates the stored bcrypt hash in MongoDB; changing `.env` alone does not update an account that already exists.

The app sends all database requests through the API. MongoDB credentials belong only in the backend `.env` or the backend host's secret settings. Never add them to `VITE_*` variables or commit `.env`.

## MongoDB Atlas

- Create a database user with read/write access to the app database.
- Add the backend host's outbound IP address in Atlas Network Access.
- Use the Atlas connection string as `MONGODB_URI`; replace the database name in the URI.
- Keep `JWT_SECRET` and the initial admin password private. The API requires employee sign-in before returning customer or quotation data.

## Deploy to Vercel

The Vercel Functions in `api/` serve the Express API at the same origin under `/api/*`. The Vite frontend can therefore call `/api` without a `VITE_API_URL` setting.

In the Vercel project settings, add these server-side environment variables for Production and Preview:

- `MONGODB_URI`: the Atlas connection string for this app database.
- `JWT_SECRET`: a random secret with at least 32 characters.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: used to create the first admin only if it does not already exist in MongoDB.
- `ADMIN_NAME`: optional display name for the initial admin.

Do not prefix these values with `VITE_`, and never commit them. If Atlas has an IP access list, allow the Vercel function's outbound access. Redeploy after adding or changing environment variables.

The initial admin user is created only when the configured admin email does not already exist. The email remains an account identifier for setup and administration, but employees sign in using their password. Each employee account must have a unique password. To change an existing user's password, use a password-management flow or update the user record securely in the database.
