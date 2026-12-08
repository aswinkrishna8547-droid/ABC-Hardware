import { app, connectDatabase, ensureAdminAccount } from '../server/app.js'

export function createApiHandler(resolvePath) {
  return async function handler(req, res) {
    try {
      await connectDatabase()
      await ensureAdminAccount()
      const resolvedPath = typeof resolvePath === 'function' ? resolvePath(req) : resolvePath
      const original = new URL(req.url || '/', 'http://vercel.internal')
      req.url = `${resolvedPath}${original.search}`
      return app(req, res)
    } catch (error) {
      console.error(`Vercel API startup failed: ${error.message}`)
      return res.status(500).json({ error: 'The API could not connect to its database. Check the Vercel environment variables and MongoDB Atlas network access.' })
    }
  }
}
