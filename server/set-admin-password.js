import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User } from './models.js'

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD

if (!process.env.MONGODB_URI || !email || !password) {
  console.error('Set MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD in .env before resetting the password.')
  process.exit(1)
}

try {
  await mongoose.connect(process.env.MONGODB_URI)
  const user = await User.findOne({ email })
  if (!user) throw new Error(`No employee account found for ${email}. Check ADMIN_EMAIL.`)
  user.passwordHash = await bcrypt.hash(password, 12)
  await user.save()
  console.log(`Password updated for ${email}.`)
} catch (error) {
  console.error(`Password reset failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
