import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Customer, Product, Quotation, User } from './models.js'

const app = express()
const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean)

app.use((req, res, next) => {
  const origin = req.get('origin')
  // Same-origin Vercel frontend/API requests don't require CORS headers.
  if (origin) {
    try {
      if (new URL(origin).host === req.get('host')) return next()
    } catch { /* Invalid Origin is rejected by the CORS check below. */ }
  }
  return cors({ origin: (requestOrigin, callback) => {
    if (!requestOrigin || allowedOrigins.includes(requestOrigin)) return callback(null, true)
    return callback(new Error('This website origin is not allowed by the API.'))
  } })(req, res, next)
})
app.use(express.json({ limit: '1mb' }))

const productJson = (product) => ({
  id: product.sku,
  name: product.name,
  detail: product.detail,
  category: product.category,
  unit: product.unit,
  stock: product.stock,
  price: product.price,
  initials: product.initials || product.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
  color: product.color,
})

const quoteJson = (quote) => ({
  id: quote.quoteNumber,
  customerName: quote.customerName,
  address: quote.address,
  phone: quote.phone,
  employee: quote.employee,
  items: quote.items.map((item) => ({ id: item.productSku, name: item.name, detail: item.detail, qty: item.quantity, quoteUnit: item.unit, unit: item.unit, price: item.unitPrice, lineTotal: item.lineTotal })),
  total: quote.total,
  status: quote.status,
  createdAt: quote.createdAt,
})

app.get('/api/health', (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const password = String(req.body.password || '')
    const users = await User.find().select('name email role passwordHash').lean()
    const matches = []
    for (const user of users) {
      if (await bcrypt.compare(password, user.passwordHash)) matches.push(user)
    }
    if (matches.length !== 1) return res.status(401).json({ error: 'Password is incorrect or is shared by multiple employee accounts.' })
    const user = matches[0]
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' })
    res.json({ token, user: { name: user.name, email: user.email, role: user.role } })
  } catch (error) { next(error) }
})

async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : ''
    if (!token) return res.status(401).json({ error: 'Please sign in to continue.' })
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    req.user = await User.findById(payload.sub).select('name email role').lean()
    if (!req.user) return res.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
    next()
  } catch {
    res.status(401).json({ error: 'Your sign-in has expired. Please sign in again.' })
  }
}

app.use('/api', (req, res, next) => req.path === '/health' || req.path === '/auth/login' ? next() : requireAuth(req, res, next))
app.get('/api/auth/me', (req, res) => res.json({ name: req.user.name, email: req.user.email, role: req.user.role }))

app.get('/api/products', async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ name: 1 }).lean()
    res.json(products.map(productJson))
  } catch (error) { next(error) }
})

app.post('/api/products', async (req, res, next) => {
  try {
    const { sku, name, detail = '', category, unit, stock, price, color = 'sand' } = req.body
    if (!sku?.trim() || !name?.trim() || !category?.trim() || !unit?.trim()) return res.status(400).json({ error: 'SKU, name, category, and unit are required.' })
    if (!Number.isFinite(Number(stock)) || Number(stock) < 0 || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: 'Stock and price must be valid non-negative numbers.' })
    const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    const product = await Product.create({ sku, name, detail, category, unit, stock: Number(stock), price: Number(price), initials, color })
    res.status(201).json(productJson(product))
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A product with that SKU already exists.' })
    next(error)
  }
})

app.patch('/api/products/:sku', async (req, res, next) => {
  try {
    const allowed = ['name', 'detail', 'category', 'unit', 'stock', 'price']
    const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)))
    if (Object.keys(update).length === 0) return res.status(400).json({ error: 'Provide at least one editable product field.' })
    if (update.name !== undefined && !String(update.name).trim()) return res.status(400).json({ error: 'Product name cannot be empty.' })
    if (update.category !== undefined && !String(update.category).trim()) return res.status(400).json({ error: 'Category cannot be empty.' })
    if (update.unit !== undefined && !String(update.unit).trim()) return res.status(400).json({ error: 'Unit cannot be empty.' })
    if (update.stock !== undefined && (!Number.isFinite(Number(update.stock)) || Number(update.stock) < 0)) return res.status(400).json({ error: 'Stock must be a non-negative number.' })
    if (update.price !== undefined && (!Number.isFinite(Number(update.price)) || Number(update.price) < 0)) return res.status(400).json({ error: 'Price must be a non-negative number.' })
    if (update.name !== undefined) update.name = String(update.name).trim()
    if (update.category !== undefined) update.category = String(update.category).trim()
    if (update.detail !== undefined) update.detail = String(update.detail).trim()
    if (update.unit !== undefined) update.unit = String(update.unit).trim()
    if (update.stock !== undefined) update.stock = Number(update.stock)
    if (update.price !== undefined) update.price = Number(update.price)
    if (update.name) update.initials = update.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    const product = await Product.findOneAndUpdate({ sku: req.params.sku.toUpperCase() }, { $set: update }, { new: true, runValidators: true })
    if (!product) return res.status(404).json({ error: 'Product not found.' })
    res.json(productJson(product))
  } catch (error) { next(error) }
})

app.delete('/api/products/:sku', async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({ sku: req.params.sku.toUpperCase() })
    if (!product) return res.status(404).json({ error: 'Product not found.' })
    res.json({ deleted: true, sku: product.sku })
  } catch (error) { next(error) }
})

app.patch('/api/products/:sku/stock', async (req, res, next) => {
  try {
    const delta = Number(req.body.delta)
    if (!Number.isFinite(delta) || delta === 0) return res.status(400).json({ error: 'Provide a non-zero stock adjustment.' })
    const product = await Product.findOneAndUpdate({ sku: req.params.sku.toUpperCase(), stock: { $gte: Math.max(0, -delta) } }, { $inc: { stock: delta } }, { new: true, runValidators: true })
    if (!product) return res.status(404).json({ error: 'Product not found, or the adjustment would make stock negative.' })
    res.json(productJson(product))
  } catch (error) { next(error) }
})

app.get('/api/quotations', async (_req, res, next) => {
  try {
    const quotes = await Quotation.find().sort({ createdAt: -1 }).lean()
    res.json(quotes.map(quoteJson))
  } catch (error) { next(error) }
})

app.post('/api/quotations', async (req, res, next) => {
  const { customerName, address, phone, employee, items } = req.body
  if (![customerName, address, phone, employee].every((value) => typeof value === 'string' && value.trim()) || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details, employee name, and at least one product are required.' })
  }
  const session = await mongoose.startSession()
  try {
    let result
    await session.withTransaction(async () => {
      const skus = [...new Set(items.map((item) => String(item.productId || '').toUpperCase()))]
      if (skus.some((sku) => !sku) || items.some((item) => !Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0)) {
        const error = new Error('Each quote line needs a product and a quantity greater than zero.')
        error.status = 400
        throw error
      }
      const products = await Product.find({ sku: { $in: skus } }).session(session)
      if (products.length !== skus.length) {
        const error = new Error('One or more selected products are no longer in inventory.')
        error.status = 409
        throw error
      }
      const productMap = new Map(products.map((product) => [product.sku, product]))
      const quoteItems = items.map((item) => {
        const product = productMap.get(String(item.productId).toUpperCase())
        const quantity = Number(item.quantity)
        const requestedUnit = String(item.unit || product.unit).trim()
        const validUnits = ['Piece', 'Pair', 'Sheet', 'Box', 'Metre', 'Square foot']
        if (!validUnits.includes(requestedUnit)) {
          const error = new Error(`Unsupported unit: ${requestedUnit}`)
          error.status = 400
          throw error
        }
        return { productSku: product.sku, name: product.name, detail: product.detail, quantity, unit: requestedUnit, unitPrice: product.price, lineTotal: Number((quantity * product.price).toFixed(2)) }
      })
      const total = Number(quoteItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2))
      const customer = await Customer.findOneAndUpdate(
        { phone: phone.trim() },
        { $set: { name: customerName.trim(), address: address.trim() } },
        { new: true, upsert: true, runValidators: true, session, setDefaultsOnInsert: true },
      )
      const quoteNumber = `Q-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
      const [quote] = await Quotation.create([{
        quoteNumber, customer: customer._id, customerName: customer.name, address: customer.address,
        phone: customer.phone, employee: employee.trim(), items: quoteItems, total, status: 'Draft',
      }], { session })
      result = quoteJson(quote)
    })
    res.status(201).json(result)
  } catch (error) { next(error) } finally { await session.endSession() }
})

app.get('/api/customers', async (_req, res, next) => {
  try {
    const customers = await Customer.find().sort({ updatedAt: -1 }).lean()
    const records = await Promise.all(customers.map(async (customer) => {
      const quotations = await Quotation.find({ customer: customer._id }).sort({ createdAt: -1 }).select('quoteNumber total status createdAt').lean()
      return {
        name: customer.name,
        address: customer.address,
        phone: customer.phone,
        quotations: quotations.map((quote) => ({ id: quote.quoteNumber, total: quote.total, status: quote.status, createdAt: quote.createdAt })),
      }
    }))
    res.json(records.filter((customer) => customer.quotations.length > 0))
  } catch (error) { next(error) }
})

app.use((error, _req, res, _next) => {
  console.error(error.message)
  res.status(error.status || 500).json({ error: error.status ? error.message : 'The server could not complete this request.' })
})

let mongoConnectionPromise
export async function connectDatabase() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.')
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.')
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose.connect(process.env.MONGODB_URI).catch((error) => {
      mongoConnectionPromise = null
      throw error
    })
  }
  return mongoConnectionPromise
}

let adminBootstrapPromise
export async function ensureAdminAccount() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return
  if (!adminBootstrapPromise) {
    adminBootstrapPromise = (async () => {
      const email = process.env.ADMIN_EMAIL.trim().toLowerCase()
      if (await User.exists({ email })) return
      const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12)
      try {
        await User.create({ name: process.env.ADMIN_NAME || 'Store Administrator', email, passwordHash, role: 'admin' })
      } catch (error) {
        if (error.code !== 11000) throw error
      }
    })().catch((error) => {
      adminBootstrapPromise = null
      throw error
    })
  }
  return adminBootstrapPromise
}

export { app }
