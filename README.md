# ABC Hardware

React/Vite frontend with an Express API and MongoDB Atlas storage for products, quotations, and customers.

## Run locally

1. Copy `.env.example` to `.env` in the project root.
2. Set `MONGODB_URI` to the connection string for your Atlas database.
3. In one terminal, run `npm run server`.
4. In another terminal, run `npm run dev` and open the local URL Vite prints.
5. Open the app. The workspace loads without employee sign-in.

The app sends all database requests through the API. MongoDB credentials belong only in the backend `.env` or the backend host's secret settings. Never add them to `VITE_*` variables or commit `.env`.

## MongoDB Atlas

- Create a database user with read/write access to the app database.
- Add the backend host's outbound IP address in Atlas Network Access.
- Use the Atlas connection string as `MONGODB_URI`; replace the database name in the URI.
- The app API has no sign-in or role checks. Anyone who can reach the deployed app can view and change inventory, quotations, and customer records. Keep the deployment private or add authentication before making it publicly accessible.

## Deploy to Vercel

The Vercel Functions in `api/` serve the Express API at the same origin under `/api/*`. The Vite frontend can therefore call `/api` without a `VITE_API_URL` setting.

In the Vercel project settings, add these server-side environment variables for Production and Preview:

- `MONGODB_URI`: the Atlas connection string for this app database.
- `OVERVIEW_PASSWORD`: a separate password requested only when opening Overview. Inventory, Quotations, and Customers do not ask for it.
If Atlas has an IP access list, allow the Vercel function's outbound access. Redeploy after changing environment variables.
