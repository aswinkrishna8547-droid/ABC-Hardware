import { app, connectDatabase, ensureAdminAccount } from '../server/app.js'

export default async function handler(req, res) {
  try {
    await connectDatabase()
    await ensureAdminAccount()
    return app(req, res)
  } catch (error) {
    console.error(`Vercel API startup failed: ${error.message}`)
    return res.status(500).json({ error: 'The API could not connect to its database. Check the Vercel environment variables and MongoDB Atlas network access.' })
  }
}
