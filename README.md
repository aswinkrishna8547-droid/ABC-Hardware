# ABC Hardware

React/Vite frontend with an Express API and MongoDB Atlas storage for products, quotations, customers, and employee accounts.

## Run locally

1. Copy `.env.example` to `.env` in the project root.
2. Set `MONGODB_URI` to the connection string for your Atlas database. Set a private `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a random `JWT_SECRET` with at least 32 characters.
3. In one terminal, run `npm run server`.
4. In another terminal, run `npm run dev` and open the local URL Vite prints.
5. Sign in with the admin email and password from `.env`. The first server startup creates that admin account if it does not exist yet.

The app sends all database requests through the API. MongoDB credentials belong only in the backend `.env` or the backend host's secret settings. Never add them to `VITE_*` variables or commit `.env`.

## MongoDB Atlas

- Create a database user with read/write access to the app database.
- Add the backend host's outbound IP address in Atlas Network Access.
- Use the Atlas connection string as `MONGODB_URI`; replace the database name in the URI.
- Keep `JWT_SECRET` and the initial admin password private. The API requires employee sign-in before returning customer or quotation data.

## Deployment

GitHub Pages hosts only the frontend. Deploy `server/` to a Node.js backend host and configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `PORT`, and `CLIENT_ORIGINS` there. Set the GitHub repository variable `VITE_API_URL` to the backend's public HTTPS URL. The Pages workflow builds the frontend with that variable and deploys it.

The initial admin user is created only when the configured admin email does not already exist. To change an existing user's password, use a password-management flow or update the user record securely in the database.
