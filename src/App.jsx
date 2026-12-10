import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive, ArrowUpRight, Boxes, BriefcaseBusiness,
  ChevronLeft, ChevronRight, CircleHelp,
  Eye, EyeOff, FileText, LayoutDashboard, Menu, MoreHorizontal, PackagePlus,
  Plus, Search, Settings2, Sparkles,
} from 'lucide-react'
import { api } from './api.js'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Inventory', icon: Boxes },
  { label: 'Quotations', icon: FileText },
  { label: 'Customers', icon: BriefcaseBusiness },
]
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

function App() {
  const [page, setPage] = useState('Inventory')
  const [inventoryPage, setInventoryPage] = useState(1)
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [dataLoading, setDataLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [productToDelete, setProductToDelete] = useState(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [stockFilter, setStockFilter] = useState('All stock')
  const [stockOpen, setStockOpen] = useState(null)
  const [overviewGateOpen, setOverviewGateOpen] = useState(false)
  const [overviewPassword, setOverviewPassword] = useState('')
  const [overviewGateError, setOverviewGateError] = useState('')
  const [overviewGateSubmitting, setOverviewGateSubmitting] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const touchStartX = useRef(null)
  const [toast, setToast] = useState('')
  const [quote, setQuote] = useState([])
  const [savedQuotes, setSavedQuotes] = useState([])
  const [quoteStep, setQuoteStep] = useState('items')
  const [quoteSearch, setQuoteSearch] = useState('')
  const [quoteDetails, setQuoteDetails] = useState({ customerName: '', address: '', phone: '', employee: '' })

  const categories = ['All categories', ...new Set(products.map((product) => product.category))]
  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.id} ${product.detail} ${product.category}`.toLowerCase().includes(query.toLowerCase())
    const matchesCategory = category === 'All categories' || product.category === category
    const matchesStock = stockFilter === 'All stock' || (stockFilter === 'Low stock' ? product.stock > 0 && product.stock <= 5 : product.stock === 0)
    return matchesQuery && matchesCategory && matchesStock
  }), [products, query, category, stockFilter])
  const pageSize = 8
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginatedProducts = filtered.slice((inventoryPage - 1) * pageSize, inventoryPage * pageSize)

  useEffect(() => { setInventoryPage(1) }, [query, category, stockFilter])
  useEffect(() => { if (inventoryPage > pageCount) setInventoryPage(pageCount) }, [inventoryPage, pageCount])
  useEffect(() => {
    if (stockOpen === null) return undefined
    const closeMenuOnOutsideClick = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('.row-actions')) setStockOpen(null)
    }
    document.addEventListener('pointerdown', closeMenuOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeMenuOnOutsideClick)
  }, [stockOpen])

  async function refreshData() {
    setDataLoading(true)
    try {
      const [nextProducts, nextQuotes, nextCustomers] = await Promise.all([api.products(), api.quotations(), api.customers()])
      setProducts(nextProducts)
      setSavedQuotes(nextQuotes)
      setCustomers(nextCustomers)
      setApiError('')
    } catch (error) {
      setApiError(error.message)
    } finally {
      setDataLoading(false)
    }
  }

  useEffect(() => { refreshData() }, [])

  function navigateToPage(label) {
    setSidebarOpen(false)
    if (label === 'Overview') {
      setOverviewPassword('')
      setOverviewGateError('')
      setOverviewGateOpen(true)
      return
    }
    setPage(label)
  }
  async function unlockOverview(event) {
    event.preventDefault()
    setOverviewGateSubmitting(true)
    setOverviewGateError('')
    try {
      await api.checkOverviewPassword(overviewPassword)
      setPage('Overview')
      setOverviewGateOpen(false)
      setOverviewPassword('')
    } catch (error) {
      setOverviewGateError(error.message)
    } finally {
      setOverviewGateSubmitting(false)
    }
  }

  function notify(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }
  async function adjustStock(product, delta) {
    try {
      const updated = await api.adjustStock(product.id, delta)
      setProducts((current) => current.map((item) => item.id === updated.id ? updated : item))
      setStockOpen(null)
      notify(`Stock updated for ${product.name}`)
    } catch (error) { notify(error.message) }
  }
  async function createProduct(product) {
    try {
      const created = await api.createProduct(product)
      setProducts((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)))
      setProductModalOpen(false)
      notify(`${created.name} added to inventory`)
    } catch (error) { notify(error.message) }
  }
  function openProductEditor(product) {
    setStockOpen(null)
    setEditingProduct(product)
    setProductModalOpen(true)
  }
  async function saveProduct(product) {
    if (!editingProduct) return createProduct(product)
    try {
      const updated = await api.updateProduct(editingProduct.id, product)
      setProducts((current) => current.map((item) => item.id === updated.id ? updated : item).sort((a, b) => a.name.localeCompare(b.name)))
      setProductModalOpen(false)
      setEditingProduct(null)
      notify(`${updated.name} updated`)
    } catch (error) { notify(error.message) }
  }
  async function removeProduct() {
    if (!productToDelete) return
    try {
      await api.deleteProduct(productToDelete.id)
      setProducts((current) => current.filter((item) => item.id !== productToDelete.id))
      notify(`${productToDelete.name} removed from inventory`)
      setProductToDelete(null)
    } catch (error) { notify(error.message) }
  }
  function beginQuotation(product) {
    setStockOpen(null)
    setQuote([])
    setQuoteSearch('')
    setQuoteStep('items')
    setQuoteDetails({ customerName: '', address: '', phone: '', employee: '' })
    if (product) setQuote([{ ...product, qty: 1 }])
    setPage('New quotation')
  }
  function addToQuote(product) {
    setQuote((current) => {
      const found = current.find((line) => line.id === product.id)
      return found ? current : [...current, { ...product, qty: 1 }]
    })
    setQuoteSearch('')
  }
  async function saveQuotation() {
    try {
      const saved = await api.createQuotation({
        ...quoteDetails,
        items: quote.map((line) => ({ productId: line.id, quantity: line.qty, unitPrice: Number(line.price) })),
      })
      setSavedQuotes((current) => [saved, ...current])
      setCustomers(await api.customers())
      setQuote([])
      setPage('Quotations')
      notify('Quotation saved to MongoDB')
    } catch (error) { notify(error.message) }
  }
  const quoteSearchResults = products.filter((product) => `${product.name} ${product.id} ${product.detail} ${product.category}`.toLowerCase().includes(quoteSearch.toLowerCase()))
  return (
    <div
      className="app-shell"
      onTouchStart={(event) => { touchStartX.current = event.changedTouches[0]?.clientX ?? null }}
      onTouchEnd={(event) => {
        const startX = touchStartX.current
        const endX = event.changedTouches[0]?.clientX
        if (startX !== null && endX !== undefined) {
          const deltaX = endX - startX
          if (startX <= 28 && deltaX >= 55) setSidebarOpen(true)
          else if (sidebarOpen && deltaX <= -55) setSidebarOpen(false)
        }
        touchStartX.current = null
      }}
    >
      {!sidebarOpen && <button type="button" className="sidebar-edge-trigger" aria-label="Open navigation" onMouseEnter={() => setSidebarOpen(true)} onFocus={() => setSidebarOpen(true)} onClick={() => setSidebarOpen(true)} />}
      {sidebarOpen && <button type="button" className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`} onMouseEnter={() => setSidebarOpen(true)} onMouseLeave={() => setSidebarOpen(false)}>
        <div className="brand-lockup"><div className="brand-mark">ABC</div><div><div className="brand-name">ABC Hardware</div><div className="brand-location">WAYANAD, Sulthan Bathery</div></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => navigateToPage(label)}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Quotations' ? <span className="nav-count">{savedQuotes.length}</span> : label === 'Inventory' ? <span className="nav-count">{products.length}</span> : count && <span className="nav-count">{count}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><strong>Need a hand?</strong><span>Our team is here to help.</span><button onClick={() => notify('Support: hello@abchardware.in')}>Get support <ArrowUpRight size={13} /></button></div>
          <button className="nav-item settings-item" onClick={() => { setSidebarOpen(false); notify('Settings are coming soon') }}><Settings2 size={17} /><span>Settings</span></button>
        </div>
      </aside>

      <main className="main-area">
        <button
          type="button"
          className="main-menu-button"
          aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((open) => !open)}
        >
          <Menu size={20} strokeWidth={1.8} />
        </button>
        {apiError && <div className="global-api-error"><strong>Database API unavailable</strong><span>{apiError}</span><button onClick={refreshData}>Retry connection</button></div>}

        {page === 'Overview' ? 

            <section className="content overview-page">
              <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> STORE OVERVIEW</div></div><div className="header-buttons"></div></div>
              <div className="stats-grid">
                <StatCard label="Total products" value={String(products.length)} note={`Across ${categories.length - 1} categories`} icon={Boxes} tone="lavender" />
                <StatCard label="Low stock" value={String(products.filter((p) => p.stock > 0 && p.stock <= 5).length)} note="Items need attention" icon={Archive} tone="peach" alert />
                <StatCard label="Out of stock" value={String(products.filter((p) => p.stock === 0).length)} note="Review restocking" icon={PackagePlus} tone="mint" />
                <StatCard label="Stock value" value={money(products.reduce((sum, p) => sum + p.stock * p.price, 0))} note="At current selling price" icon={Sparkles} tone="blue" />
              </div>
              <OverviewQuotationList quotes={savedQuotes} onViewAll={() => setPage('Quotations')} />
              <footer className="content-footer"><span>© 2026 ABC Hardware</span><span>Built for better business <Sparkles size={12} /></span></footer>
            </section> : page === 'Inventory' ? 

            <section className="content inventory-page">
              <div className="welcome-row"><div><h1>Inventory</h1></div><div className="header-buttons"><button className="button button-primary" onClick={() => { setEditingProduct(null); setProductModalOpen(true) }}><Plus size={16} /> Add product</button></div></div>
              <div className="inventory-search-block"><div><h2>Find a product</h2></div><label className="search-box catalogue-search"><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search inventory" /></label></div>
              <div className="inventory-panel">
                <div className="panel-heading"><div><h2>Product catalogue</h2><p>{filtered.length} {filtered.length === 1 ? 'product' : 'products'} found</p></div><div className="filter-group"><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}><option>All stock</option><option>Low stock</option><option>Out of stock</option></select></div></div>
                <div className="table-scroll"><table><thead><tr><th className="product-col">PRODUCT</th><th className="category-column">CATEGORY</th><th className="stock-column">STOCK LEVEL</th><th className="price-column">PRICE | MRP | CEILING</th><th className="status-column">STATUS</th></tr></thead><tbody>
                  {paginatedProducts.map((product) => <tr key={product.id} className={stockOpen === product.id ? 'product-row menu-open' : 'product-row'}><td data-label="Product" className="product-column"><div className="catalogue-product-heading"><button type="button" className="product-cell product-cell-action" aria-label={`Create a quotation with ${product.name}`} title="Create a quotation with this product" onClick={() => beginQuotation(product)}><div className={`product-thumb ${product.color}`}>{product.initials}</div><div className="product-info"><strong>{product.name}</strong><span>{product.id} <i>·</i> {product.detail}</span></div></button></div></td><td data-label="Category" className="category-column"><span className="category-pill">{product.category}</span></td><td data-label="Stock level" className="stock-column"><div className="stock-cell"><strong>{product.stock}</strong><span>{product.unit}{product.stock === 1 ? '' : 's'}</span><div className="stock-track"><i className={product.stock <= 5 ? 'low' : ''} style={{ width: `${Math.min(product.stock / 30 * 100, 100)}%` }} /></div></div></td><td data-label="Pricing" className="price-cell price-column"><div className="catalogue-pricing"><div><span>Selling price</span><strong>{money(product.price)}</strong><small> / {product.unit.toLowerCase()}</small></div><div><span>Ceiling price</span><strong>{product.ceilingPrice == null ? 'Not set' : money(product.ceilingPrice)}</strong></div><div><span>MRP</span><strong>{product.mrp == null ? 'Not set' : money(product.mrp)}</strong></div></div></td><td data-label="Status" className="status-column"><Status status={product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'} /></td><div className="row-actions"><button type="button" className="more-button" title="Product actions" aria-expanded={stockOpen === product.id} aria-label={`Actions for ${product.name}`} onClick={() => setStockOpen(stockOpen === product.id ? null : product.id)}><MoreHorizontal size={17} /></button>{stockOpen === product.id && <div className="stock-menu"><button type="button" onClick={() => openProductEditor(product)}>Edit product</button><strong>Adjust stock</strong><button type="button" onClick={() => adjustStock(product, 1)}>＋ Add one {product.unit.toLowerCase()}</button><button type="button" onClick={() => adjustStock(product, -1)}>− Remove one {product.unit.toLowerCase()}</button><div className="menu-divider" /><button type="button" className="delete-action" onClick={() => { setStockOpen(null); setProductToDelete(product) }}>Remove product</button></div>}</div></tr>)}
                  {filtered.length === 0 && <tr><td colSpan="6" className="empty-state">{dataLoading ? 'Loading inventory from MongoDB…' : 'No products found. Add your first product to start the inventory.'}</td></tr>}
                </tbody></table></div>
                <div className="table-footer"><span>Showing <strong>{filtered.length ? (inventoryPage - 1) * pageSize + 1 : 0}–{Math.min(inventoryPage * pageSize, filtered.length)}</strong> of <strong>{filtered.length}</strong> products</span><div className="pagination"><button aria-label="Previous page" onClick={() => setInventoryPage((current) => Math.max(1, current - 1))} disabled={inventoryPage <= 1}><ChevronLeft size={15} /></button><span className="page-indicator">Page {inventoryPage} of {pageCount}</span><button aria-label="Next page" onClick={() => setInventoryPage((current) => Math.min(pageCount, current + 1))} disabled={inventoryPage >= pageCount}><ChevronRight size={15} /></button></div></div>
              </div>
              <footer className="content-footer"><span>© 2026 ABC Hardware</span><span>Built for better business <Sparkles size={12} /></span></footer>
            </section> : page === 'Quotations' ? 
            
            <QuotationHistory quotes={savedQuotes} onCreate={() => beginQuotation()} /> : page === 'Customers' ?
            
            <CustomerHistory customers={customers} /> : page === 'New quotation' ?
             
            <section className="content quote-builder">
              {quoteStep === 'items' ? 
                <div className="builder-card item-builder">
                  <div className="builder-card-title">
                    <h2>New Quotation</h2>
                    <h4>Add products</h4>
                  </div>
                  <label className="search-box product-search">
                    <Search size={16} />
                    <input autoFocus value={quoteSearch} onChange={(e) => setQuoteSearch(e.target.value)} placeholder="Search inventory" />
                  </label>
                  <div className="search-results">{(quoteSearch ? quoteSearchResults : products).map((product) => { const added = quote.some((line) => line.id === product.id); return <div className="search-result" key={product.id}><div className={`product-thumb ${product.color}`}>{product.initials}</div>
                  <div className="product-info">
                    <strong>{product.name}</strong>
                    <span>{product.id} · {product.detail}</span>
                  </div>
                  <div className="result-price">
                    {money(product.price)}
                      <span> / {product.unit.toLowerCase()}</span>
                  </div>
                  <button className={`result-add ${added ? 'added' : ''}`} title={added ? 'Already added' : 'Add product'} disabled={added} onClick={() => addToQuote(product)}>{added ? '✓' : <Plus size={17} />}</button>
                  </div>})}
                   {quoteSearch && quoteSearchResults.length === 0 && 
                     <div className="empty-state">No products match “{quoteSearch}”.</div>}
                  </div>
                  
                  <div className="selected-items-heading">
                    <div>
                      <h2>Quotation items</h2>
                      <p>{quote.length} {quote.length === 1 ? 'item' : 'items'} added</p>
                    </div>
                        <strong>{money(quote.reduce((sum, line) => sum + line.qty * line.price, 0))}</strong>
                  </div>
                        {quote.length === 0 ? 
                          <div className="quote-empty builder-empty">
                            <FileText size={19} />
                            <span>Search for a product above and click + to add it.</span>
                          </div> : 
                          <div className="selected-items">
                            {quote.map((line) => 
                              <div className="selected-line" key={line.id}>
                                <div className="product-info">
                                  <strong>{line.name}</strong>
                                  <span>{line.id} <br/> 
                                    {line.price == null ? 'Selling price: not set' : `Selling price: ${money(line.price)}`} <br/>
                                    {line.ceilingPrice == null ? 'Ceiling price: not set' : `Ceiling: ${money(line.ceilingPrice)}`} <br/>
                                    {line.mrp == null ? 'MRP: not set' : `MRP: ${money(line.mrp)}`}
                                  </span>
                                </div>
                                  <label>Quantity
                                    <input type="number" inputMode="numeric" pattern="[0-9]*" aria-label={`Quantity for ${line.name}`} value={line.qty} onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.currentTarget.select()} onChange={(e) => { const digits = e.target.value.match(/^\d+/)?.[0] || ''; setQuote((current) => current.map((item) => item.id === line.id ? { ...item, qty: digits ? Number(digits) : '' } : item)) }} onBlur={() => setQuote((current) => current.map((item) => item.id === line.id ? { ...item, qty: Math.max(1, Number(item.qty) || 1) } : item))} />
                                  </label><br/>
                                  <label>Quote price
                                    <input type="number" min="0" step="1" max={line.ceilingPrice ?? line.mrp ?? undefined} aria-label={`Quote price for ${line.name}`} value={line.price} onChange={(e) => setQuote((current) => current.map((item) => item.id === line.id ? { ...item, price: e.target.value === '' ? '' : Number(e.target.value) } : item))} />
                                  </label>
                                      {(line.ceilingPrice ?? line.mrp) != null && Number(line.price) > Number(line.ceilingPrice ?? line.mrp) && <small className="quote-price-error">Quote price cannot exceed the ceiling price.</small>}
                                    <strong>{money(line.qty * line.price)}</strong><b><button className="remove-line" onClick={() => setQuote(quote.filter((item) => item.id !== line.id))}>×</button></b>
                                </div>)}
                              </div>}
                              <div className="builder-actions">
                                <button className="button button-secondary" onClick={() => setPage('Inventory')}><ChevronLeft size={15} /> Back to inventory</button>
                                <button className="button button-primary" disabled={!quote.length || quote.some((item) => !Number.isInteger(Number(item.qty)) || Number(item.qty) < 1) || quote.some((item) => !Number.isFinite(Number(item.price)) || Number(item.price) < 0 || ((item.ceilingPrice ?? item.mrp) != null && Number(item.price) > Number(item.ceilingPrice ?? item.mrp)))} onClick={() => setQuoteStep('details')}>Customer details <ChevronRight size={15} /></button>
                              </div>
                            </div> : <div className="builder-card"><div className="builder-card-title"><h2>Customer details</h2></div><div className="details-grid"><label className="field-label">Customer name <input value={quoteDetails.customerName} onChange={(e) => setQuoteDetails({ ...quoteDetails, customerName: e.target.value })} placeholder="Enter customer name" /></label><label className="field-label">Phone number <input type="tel" value={quoteDetails.phone} onChange={(e) => setQuoteDetails({ ...quoteDetails, phone: e.target.value })} placeholder="Enter phone number" /></label><label className="field-label full-field">Customer address <textarea value={quoteDetails.address} onChange={(e) => setQuoteDetails({ ...quoteDetails, address: e.target.value })} placeholder="House name, street, town, district, PIN code" /></label><label className="field-label">Prepared by (employee) <input value={quoteDetails.employee} onChange={(e) => setQuoteDetails({ ...quoteDetails, employee: e.target.value })} placeholder="Employee name" /></label></div><div className="builder-actions"><span></span><div className="header-buttons"><button className="button button-secondary" onClick={() => setQuoteStep('items')}><ChevronLeft size={15} /> Edit items</button><button className="button button-primary" disabled={!quote.length || !quoteDetails.customerName.trim() || !quoteDetails.phone.trim() || !quoteDetails.address.trim() || !quoteDetails.employee.trim() || quote.some((item) => !Number.isFinite(Number(item.price)) || Number(item.price) < 0 || ((item.ceilingPrice ?? item.mrp) != null && Number(item.price) > Number(item.ceilingPrice ?? item.mrp)))} onClick={saveQuotation}>Save quotation <ArrowUpRight size={14} /></button></div></div></div>}
             </section> : null}
      </main>

      {productModalOpen && <ProductModal product={editingProduct} categories={categories.slice(1)} onClose={() => { setProductModalOpen(false); setEditingProduct(null) }} onSave={saveProduct} />}
      {productToDelete && <ConfirmDelete product={productToDelete} onCancel={() => setProductToDelete(null)} onConfirm={removeProduct} />}
      {overviewGateOpen && <OverviewPasswordGate password={overviewPassword} setPassword={setOverviewPassword} error={overviewGateError} submitting={overviewGateSubmitting} onSubmit={unlockOverview} onCancel={() => setOverviewGateOpen(false)} />}
      {toast && <div className="toast"><span className="toast-check">✓</span>{toast}</div>}
    </div>
  )
}

function StatCard({ label, value, note, icon: Icon, tone, alert }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={17} strokeWidth={1.8} /></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small className={alert ? 'alert-note' : ''}>{note}</small></div><span className="stat-trend"><ArrowUpRight size={13} /></span></div>
}

function Status({ status }) {
  const cls = status === 'In stock' ? 'status-in' : status === 'Low stock' ? 'status-low' : status === 'Draft' ? 'status-draft' : 'status-out'
  return <span className={`status ${cls}`}><i />{status}</span>
}
function OverviewPasswordGate({ password, setPassword, error, submitting, onSubmit, onCancel }) {
  const [showPassword, setShowPassword] = useState(false)
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}><form className="overview-password-card" onSubmit={onSubmit}><div className="brand-mark login-brand">A<span>.</span></div><div className="eyebrow">ADMINISTRATOR ACCESS</div><h2>Unlock Overview</h2><br/><br/><br/><label className="field-label"><span className="password-input-wrap"><input autoFocus type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" /><button type="button" className="password-visibility" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></span></label>{error && <div className="login-error">{error}</div>}<div className="overview-password-actions"> <br/><button type="button" className="button button-secondary" onClick={onCancel} disabled={submitting}>Cancel</button><button className="button button-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Unlock Overview'}</button></div></form></div>
}

function ProductModal({ product, categories = [], onClose, onSave }) {
  const [form, setForm] = useState({ sku: product?.id || '', name: product?.name || '', detail: product?.detail || '', category: product?.category || '', unit: product?.unit || 'Piece', stock: String(product?.stock ?? 0), price: String(product?.price ?? 0), ceilingPrice: String(product?.ceilingPrice ?? product?.mrp ?? product?.price ?? 0), mrp: String(product?.mrp ?? product?.price ?? 0) })
  const [customCategory, setCustomCategory] = useState(false)
  const [saving, setSaving] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    await onSave({ ...form, stock: Number(form.stock), price: Number(form.price), mrp: Number(form.mrp), ceilingPrice: Number(form.ceilingPrice) })
    setSaving(false)
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="product-modal" onSubmit={submit}><header className="modal-header"><div><div className="eyebrow">INVENTORY</div><h2>{product ? 'Edit product' : 'Add a product'}</h2></div><button type="button" className="icon-button close-button" onClick={onClose}>×</button></header><div className="product-form-grid"><label className="field-label">SKU / item code <input required disabled={Boolean(product)} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} placeholder="e.g. PLY-018" /></label><label className="field-label">Product name <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Product name" /></label><label className="field-label full-field">Brand, size, or description<input value={form.detail} onChange={(event) => setForm({ ...form, detail: event.target.value })} placeholder="e.g. Greenply · 18mm · 8 × 4 ft" /></label><label className="field-label">Category <select required value={customCategory ? '__custom__' : form.category} onChange={(event) => { if (event.target.value === '__custom__') { setCustomCategory(true); setForm({ ...form, category: '' }) } else { setCustomCategory(false); setForm({ ...form, category: event.target.value }) } }}>{categories.map((name) => <option key={name} value={name}>{name}</option>)}<option value="__custom__">＋ Add custom category</option></select>{customCategory && <input autoFocus required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Enter a new category" aria-label="New custom category" />}</label><label className="field-label">Unit type  <select required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })}>{['Piece', 'Pair', 'Sheet', 'Box', 'Metre', 'Square foot'].map((unit) => <option key={unit}>{unit}</option>)}</select></label><label className="field-label">Stock quantity <input type="number" min="0" step="0.01" required value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label><label className="field-label">Selling price per unit <input type="number" min="0" step="0.01" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label><label className="field-label">Ceiling price <input type="number" min="0" step="0.01" required value={form.ceilingPrice} onChange={(event) => setForm({ ...form, ceilingPrice: event.target.value })} /></label><label className="field-label">Maximum retail price (MRP) <input type="number" min="0" step="0.01" required value={form.mrp} onChange={(event) => setForm({ ...form, mrp: event.target.value })} /></label></div><footer className="modal-footer"><span></span><div><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : product ? 'Save changes' : 'Add to inventory'}</button></div></footer></form></div>
}

function ConfirmDelete({ product, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false)
  async function confirm() {
    setDeleting(true)
    await onConfirm()
    setDeleting(false)
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}><section className="confirm-modal"><div className="eyebrow">REMOVE FROM INVENTORY</div><h2>Remove {product.name}?</h2><p>This removes <strong>{product.id}</strong> from the active inventory. Saved quotation records are kept.</p><div className="confirm-actions"><button className="button button-secondary" onClick={onCancel} disabled={deleting}>Cancel</button><button className="button button-danger" onClick={confirm} disabled={deleting}>{deleting ? 'Removing…' : 'Remove product'}</button></div></section></div>
}

function QuotationHistory({ quotes, onCreate }) {
  const [search, setSearch] = useState('')
  const normalizedSearch = search.trim().toLowerCase()
  const filteredQuotes = quotes.filter((quote) => {
    if (!normalizedSearch) return true
    const date = new Date(quote.createdAt)
    const dateText = Number.isNaN(date.getTime()) ? '' : [
      date.toLocaleDateString('en-IN'),
      date.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
      date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      date.toISOString().slice(0, 10),
    ].join(' ').toLowerCase()
    return quote.customerName.toLowerCase().includes(normalizedSearch) || dateText.includes(normalizedSearch)
  })
  return <section className="content history-page"><div className="welcome-row"><div><h1>Quotations</h1></div><button className="button button-primary" onClick={onCreate}><Plus size={16} /> New quotation</button></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Quotation history</h2><p> {quotes.length} {quotes.length === 1 ? 'quotation' : 'quotations'}</p></div></div><label className="search-box quotation-search"><Search size={16} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by customer or date..." aria-label="Search quotations by customer or date" /></label>{quotes.length === 0 ? <div className="history-empty"><div className="empty-icon"><FileText size={21} /></div><h3>No quotations made yet</h3><p>Quotations you create for customers will appear here.</p><button className="button button-primary" onClick={onCreate}><Plus size={15} /> Create first quotation</button></div> : filteredQuotes.length === 0 ? <div className="history-empty quotation-no-results"><h3>No matching quotations</h3><p>Try a customer name or a different date.</p></div> : <div className="table-scroll"><table><thead><tr><th>QUOTE NUMBER</th><th>CUSTOMER</th><th>PREPARED BY</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{filteredQuotes.map((item) => <tr key={item.id}><td data-label="Quote number" className="quote-number">{item.id}</td><td data-label="Customer"><div className="history-customer"><strong>{item.customerName}</strong><span>{item.phone}</span></div></td><td data-label="Prepared by">{item.employee}</td><td data-label="Date">{new Date(item.createdAt).toLocaleDateString('en-IN')}</td><td data-label="Items">{item.items.length} {item.items.length === 1 ? 'item' : 'items'}</td><td data-label="Total" className="price-cell">{money(item.total)}</td><td data-label="Status"><Status status={item.status} /></td></tr>)}</tbody></table></div>}</div></section>
}

function OverviewQuotationList({ quotes, onViewAll }) {
  const monthGroups = useMemo(() => {
    const groups = new Map()
    for (const quote of quotes) {
      const date = new Date(quote.createdAt)
      const key = Number.isNaN(date.getTime()) ? 'unknown' : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!groups.has(key)) groups.set(key, { key, label: key === 'unknown' ? 'Date unavailable' : date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), quotes: [] })
      groups.get(key).quotes.push(quote)
    }
    return [...groups.values()].sort((a, b) => b.key.localeCompare(a.key))
  }, [quotes])
  return <div className="inventory-panel overview-quotation-panel"><div className="panel-heading"><div><h2>Quotations by month</h2><p>{quotes.length} total {quotes.length === 1 ? 'quotation' : 'quotations'}</p></div><button className="button button-light" onClick={onViewAll}>Search quotations <Search size={14} /></button></div>{monthGroups.length === 0 ? <div className="history-empty"><div className="empty-icon"><FileText size={21} /></div><h3>No quotations made yet</h3><p>Saved quotations will appear here, grouped by month.</p></div> : <div className="overview-month-groups">{monthGroups.map((group) => <section className="overview-month-group" key={group.key}><header className="overview-month-heading"><h3>{group.label}</h3><span>{group.quotes.length} {group.quotes.length === 1 ? 'quotation' : 'quotations'}</span></header><div className="overview-month-list">{group.quotes.map((quote) => <div className="overview-month-row" key={quote.id}><div className="overview-month-customer"><strong>{quote.customerName}</strong><span>{quote.id}</span></div><time dateTime={quote.createdAt}>{new Date(quote.createdAt).toLocaleDateString('en-IN')}</time><strong className="price-cell">{money(quote.total)}</strong><Status status={quote.status} /></div>)}</div></section>)}</div>}</div>
}

function CustomerHistory({ customers }) {
  return <section className="content history-page"><div className="welcome-row"><div><h1>CUSTOMER RECORDS</h1></div></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Customer quotation history</h2><p>{customers.length} customers with quotations</p></div></div>{customers.length === 0 ? <div className="history-empty"><div className="empty-icon"><BriefcaseBusiness size={21} /></div><h3>No quotations made yet</h3><p>There are no customer quotation records to show. Create a quotation and that customer’s history will appear here.</p></div> : <div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>ADDRESS</th><th>QUOTATIONS</th><th>LAST QUOTATION</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.phone || customer.name}><td data-label="Customer"><div className="history-customer"><strong>{customer.name}</strong></div></td><td data-label="Phone">{customer.phone}</td><td data-label="Address" className="address-cell">{customer.address}</td><td data-label="Quotations"><span className="category-pill">{customer.quotations.length} {customer.quotations.length === 1 ? 'quotation' : 'quotations'}</span></td><td data-label="Last quotation">{new Date(customer.quotations[0].createdAt).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div>}</div></section>
}

export default App
