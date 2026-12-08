import 'dotenv/config'
import { app, connectDatabase, ensureAdminAccount } from './app.js'

const port = Number(process.env.PORT || 4000)

try {
  await connectDatabase()
  await ensureAdminAccount()
  app.listen(port, () => console.log(`ABC Hardware API listening on port ${port}`))
} catch (error) {
  console.error(`MongoDB/API startup failed: ${error.message}`)
  process.exit(1)
}
