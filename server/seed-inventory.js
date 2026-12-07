import 'dotenv/config'
import mongoose from 'mongoose'
import { Product } from './models.js'

const sampleProducts = [
  { sku: 'PLY-018', name: 'Marine Plywood', detail: 'Greenply · 18mm · 8 × 4 ft', category: 'Plywood', unit: 'Sheet', stock: 24, price: 2450, color: 'sand' },
  { sku: 'PLY-012', name: 'Commercial Plywood', detail: 'Century · 12mm · 8 × 4 ft', category: 'Plywood', unit: 'Sheet', stock: 18, price: 1750, color: 'blue' },
  { sku: 'BD-018', name: 'Commercial Board', detail: 'Action TESA · 18mm · 8 × 4 ft', category: 'Boards', unit: 'Sheet', stock: 16, price: 1840, color: 'violet' },
  { sku: 'BD-008', name: 'MDF Board', detail: 'Greenpanel · 8mm · 8 × 4 ft', category: 'Boards', unit: 'Sheet', stock: 12, price: 980, color: 'slate' },
  { sku: 'LAM-001', name: 'Matte Finish Laminate', detail: 'Merino · 1mm · Frost White', category: 'Laminates', unit: 'Sheet', stock: 12, price: 1150, color: 'blue' },
  { sku: 'LAM-002', name: 'Woodgrain Laminate', detail: 'Greenlam · 1mm · Teak finish', category: 'Laminates', unit: 'Sheet', stock: 9, price: 1280, color: 'sand' },
  { sku: 'DR-030', name: 'Teak Veneer Door', detail: 'Century · 30mm · Panelled', category: 'Doors', unit: 'Piece', stock: 8, price: 12800, color: 'rose' },
  { sku: 'DR-035', name: 'Flush Door', detail: '35mm · 7 × 3 ft · Commercial grade', category: 'Doors', unit: 'Piece', stock: 10, price: 4200, color: 'sand' },
  { sku: 'LCK-110', name: 'Brass Door Lock', detail: 'Europa · Mortise · Antique finish', category: 'Locks', unit: 'Piece', stock: 6, price: 1890, color: 'amber' },
  { sku: 'LCK-205', name: 'Digital Door Lock', detail: 'Godrej · Keypad · Graphite', category: 'Locks', unit: 'Piece', stock: 3, price: 8950, color: 'slate' },
  { sku: 'FIT-001', name: 'Soft Close Hinge', detail: 'Hettich · 110° · Full overlay', category: 'Fittings', unit: 'Pair', stock: 20, price: 360, color: 'cyan' },
  { sku: 'FIT-002', name: 'Cabinet Handle', detail: 'Ebco · 128mm · Brushed steel', category: 'Fittings', unit: 'Piece', stock: 35, price: 185, color: 'slate' },
  { sku: 'FIT-003', name: 'Drawer Channel', detail: 'Dorset · 18in · Telescopic', category: 'Fittings', unit: 'Pair', stock: 14, price: 640, color: 'blue' },
  { sku: 'FIT-004', name: 'Door Stopper', detail: 'Stainless steel · Wall mount', category: 'Fittings', unit: 'Piece', stock: 25, price: 95, color: 'cyan' },
  { sku: 'GL-205', name: 'Glass Clamp', detail: 'Ozone · SS 304 · Square', category: 'Glass accessories', unit: 'Piece', stock: 18, price: 420, color: 'green' },
  { sku: 'GL-210', name: 'Glass Patch Fitting', detail: 'Ozone · SS 304 · Top patch', category: 'Glass accessories', unit: 'Piece', stock: 8, price: 1250, color: 'slate' },
  { sku: 'GL-220', name: 'Glass Door Handle', detail: '300mm · Stainless steel', category: 'Glass accessories', unit: 'Pair', stock: 6, price: 1850, color: 'cyan' },
  { sku: 'BLD-001', name: 'White Cement', detail: '1kg bag · Interior use', category: 'Building materials', unit: 'Box', stock: 30, price: 85, color: 'slate' },
  { sku: 'BLD-002', name: 'PVC Edge Band', detail: '22mm · White · 0.8mm thick', category: 'Building materials', unit: 'Metre', stock: 200, price: 12, color: 'green' },
  { sku: 'BLD-003', name: 'Clear Glass', detail: '5mm · Cut to size', category: 'Glass accessories', unit: 'Square foot', stock: 120, price: 95, color: 'blue' },
].map((product) => ({
  ...product,
  initials: product.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
}))

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Set it in the project root .env file.')
  process.exit(1)
}

try {
  await mongoose.connect(process.env.MONGODB_URI)
  const result = await Product.bulkWrite(sampleProducts.map((product) => ({
    updateOne: {
      filter: { sku: product.sku },
      update: { $setOnInsert: product },
      upsert: true,
    },
  })), { ordered: false })
  console.log(`Inventory seed complete: ${result.upsertedCount} products added; ${sampleProducts.length - result.upsertedCount} matching SKUs left unchanged.`)
} catch (error) {
  console.error(`Inventory seed failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
