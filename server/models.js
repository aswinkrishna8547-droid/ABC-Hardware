import mongoose from 'mongoose'

const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true },
  detail: { type: String, trim: true, default: '' },
  category: { type: String, required: true, trim: true },
  unit: { type: String, required: true, trim: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  price: { type: Number, required: true, min: 0 },
  mrp: { type: Number, min: 0 },
  ceilingPrice: { type: Number, min: 0 },
  initials: { type: String, default: '' },
  color: { type: String, default: 'sand' },
}, { timestamps: true })

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
}, { timestamps: true })

const quotationSchema = new mongoose.Schema({
  quoteNumber: { type: String, required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  employee: { type: String, required: true },
  items: [{
    productSku: { type: String, required: true },
    name: { type: String, required: true },
    detail: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'Quantity must be a whole number.' } },
    unit: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  }],
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'], default: 'Draft' },
}, { timestamps: true })

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'staff'], default: 'admin' },
}, { timestamps: true })

export const Product = mongoose.model('Product', productSchema)
export const Customer = mongoose.model('Customer', customerSchema)
export const Quotation = mongoose.model('Quotation', quotationSchema)
export const User = mongoose.model('User', userSchema)
