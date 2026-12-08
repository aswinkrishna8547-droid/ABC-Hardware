import { useEffect, useMemo, useState } from 'react'
import {
  Archive, ArrowDownToLine, ArrowUpRight, Bell, Boxes, BriefcaseBusiness,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Command,
  FilePlus2, FileText, LayoutDashboard, MoreHorizontal, PackagePlus,
  Plus, Search, Settings2, SlidersHorizontal, Sparkles,
} from 'lucide-react'
import { api, getToken, setToken } from './api.js'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Inventory', icon: Boxes },
  { label: 'Quotations', icon: FileText, count: '8' },
  { label: 'Customers', icon: BriefcaseBusiness },
]
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

function App() {
  const [page, setPage] = useState('Inventory')
  const [inventoryPage, setInventoryPage] = useState(1)
  const [authUser, setAuthUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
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
  const [toast, setToast] = useState('')
  const [quote, setQuote] = useState([])
  const [savedQuotes, setSavedQuotes] = useState([])
  const [quoteStep, setQuoteStep] = useState('details')
  const [quoteSearch, setQuoteSearch] = useState('')
  const [quoteDetails, setQuoteDetails] = useState({ customerName: '', address: '', phone: '', employee: 'Arun Kumar' })
  const [loginError, setLoginError] = useState('')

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

  useEffect(() => {
    async function restoreSession() {
      if (!getToken()) { setAuthChecked(true); setDataLoading(false); return }
      try {
        setAuthUser(await api.me())
        await refreshData()
      } catch {
        setToken(null)
      } finally { setAuthChecked(true) }
    }
    restoreSession()
  }, [])

  async function signIn(email, password) {
    try {
      const result = await api.login({ email, password })
      setToken(result.token)
      setAuthUser(result.user)
      setLoginError('')
      await refreshData()
    } catch (error) { setLoginError(error.message) }
  }
  function signOut() {
    setToken(null)
    setAuthUser(null)
    setProducts([])
    setSavedQuotes([])
    setCustomers([])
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
    setQuote([])
    setQuoteSearch('')
    setQuoteStep('details')
    setQuoteDetails({ customerName: '', address: '', phone: '', employee: authUser?.name || '' })
    if (product) setQuote([{ ...product, qty: 1, quoteUnit: product.unit }])
    setPage('New quotation')
  }
  function addToQuote(product) {
    setQuote((current) => {
      const found = current.find((line) => line.id === product.id)
      return found ? current : [...current, { ...product, qty: 1, quoteUnit: product.unit }]
    })
    setQuoteSearch('')
  }
  async function saveQuotation() {
    try {
      const saved = await api.createQuotation({
        ...quoteDetails,
        items: quote.map((line) => ({ productId: line.id, quantity: line.qty, unit: line.quoteUnit })),
      })
      setSavedQuotes((current) => [saved, ...current])
      setCustomers(await api.customers())
      setQuote([])
      setPage('Quotations')
      notify('Quotation saved to MongoDB')
    } catch (error) { notify(error.message) }
  }
  const quoteSearchResults = products.filter((product) => `${product.name} ${product.id} ${product.detail} ${product.category}`.toLowerCase().includes(quoteSearch.toLowerCase()))
  if (!authChecked) return <div className="auth-loading">Checking employee sign-in…</div>
  if (!authUser) return <LoginPage error={loginError} onLogin={signIn} />
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark">A<span>.</span></div><div><div className="brand-name">ABC Hardware</div><div className="brand-location">WAYANAD, KERALA</div></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => setPage(label)}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Quotations' ? <span className="nav-count">{savedQuotes.length}</span> : label === 'Inventory' ? <span className="nav-count">{products.length}</span> : count && <span className="nav-count">{count}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><strong>Need a hand?</strong><span>Our team is here to help.</span><button onClick={() => notify('Support: hello@abchardware.in')}>Get support <ArrowUpRight size={13} /></button></div>
          <button className="nav-item settings-item" onClick={() => notify('Settings are coming soon')}><Settings2 size={17} /><span>Settings</span></button>
          <div className="profile"><div className="avatar">{authUser.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div><div className="profile-copy"><strong>{authUser.name}</strong><span>{authUser.role}</span></div><button className="logout-button" onClick={signOut}>Sign out</button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <span>{page}</span></div><div className="top-actions"><div className="top-date"><Clock3 size={14} /> Monday, 7 December 2026</div><button className="icon-button notification" aria-label="Notifications" onClick={() => notify('You’re all caught up')}><Bell size={17} /><i /></button><div className="top-avatar">{authUser.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div></div></header>
        {apiError && <div className="global-api-error"><strong>Database API unavailable</strong><span>{apiError}</span><button onClick={refreshData}>Retry connection</button></div>}

        {page === 'Overview' ? <section className="content overview-page">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> STORE OVERVIEW</div><h1>Good morning, {authUser.name.split(' ')[0]}</h1><p className="page-subtitle">Here’s what’s happening at your store today.</p></div><div className="header-buttons"><button className="button button-secondary" onClick={() => setPage('Inventory')}><Boxes size={15} /> Open inventory</button><button className="button button-primary" onClick={() => beginQuotation()}><Plus size={16} /> New quotation</button></div></div>
          <div className="stats-grid">
            <StatCard label="Total products" value={String(products.length)} note={`Across ${categories.length - 1} categories`} icon={Boxes} tone="lavender" />
            <StatCard label="Low stock" value={String(products.filter((p) => p.stock > 0 && p.stock <= 5).length)} note="Items need attention" icon={Archive} tone="peach" alert />
            <StatCard label="Out of stock" value={String(products.filter((p) => p.stock === 0).length)} note="Review restocking" icon={PackagePlus} tone="mint" />
            <StatCard label="Stock value" value={money(products.reduce((sum, p) => sum + p.stock * p.price, 0))} note="At current selling price" icon={Sparkles} tone="blue" />
          </div>
          <div className="overview-note"><div className="overview-note-icon"><Boxes size={19} /></div><div><h2>Your inventory at a glance</h2><p>{products.length ? `${products.length} products across ${categories.length - 1} categories are currently in your catalogue.` : 'Add products to your inventory to start seeing stock summaries here.'}</p></div><button className="button button-secondary" onClick={() => setPage('Inventory')}>View catalogue <ChevronRight size={14} /></button></div>
          <footer className="content-footer"><span>© 2026 ABC Hardware</span><span>Built for better business <Sparkles size={12} /></span></footer>
        </section> : page === 'Inventory' ? <section className="content inventory-page">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> PRODUCT MANAGEMENT</div><h1>Inventory</h1><p className="page-subtitle">Browse products, check stock, and update your catalogue.</p></div><div className="header-buttons"><button className="button button-secondary" onClick={() => notify('Inventory export is ready to configure')}><ArrowDownToLine size={15} /> Export</button><button className="button button-primary" onClick={() => { setEditingProduct(null); setProductModalOpen(true) }}><Plus size={16} /> Add product</button></div></div>
          <div className="inventory-search-block"><div><h2>Find a product</h2><p>Search by product name, SKU, brand, or category.</p></div><label className="search-box catalogue-search"><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search inventory..." /></label></div>
          <div className="inventory-panel">
            <div className="panel-heading"><div><h2>Product catalogue</h2><p>{filtered.length} {filtered.length === 1 ? 'product' : 'products'} found</p></div><div className="filter-group"><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}><option>All stock</option><option>Low stock</option><option>Out of stock</option></select></div></div>
            <div className="table-scroll"><table><thead><tr><th className="product-col">PRODUCT</th><th className="category-column">CATEGORY</th><th className="stock-column">STOCK LEVEL</th><th className="price-column">UNIT PRICE</th><th className="status-column">STATUS</th><th className="actions-column"><span className="sr-only">Actions</span></th></tr></thead><tbody>
              {paginatedProducts.map((product) => <tr key={product.id}><td className="product-column"><div className="product-cell"><div className={`product-thumb ${product.color}`}>{product.initials}</div><div className="product-info"><strong>{product.name}</strong><span>{product.id} <i>·</i> {product.detail}</span></div></div></td><td className="category-column"><span className="category-pill">{product.category}</span></td><td className="stock-column"><div className="stock-cell"><strong>{product.stock}</strong><span>{product.unit}{product.stock === 1 ? '' : 's'}</span><div className="stock-track"><i className={product.stock <= 5 ? 'low' : ''} style={{ width: `${Math.min(product.stock / 30 * 100, 100)}%` }} /></div></div></td><td className="price-cell price-column">{money(product.price)}<span> / {product.unit.toLowerCase()}</span></td><td className="status-column"><Status status={product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'} /></td><td className="actions-column"><div className="row-actions"><button className="add-quote" title="Start quotation with this product" onClick={() => beginQuotation(product)}><FilePlus2 size={15} /></button><button className="more-button" title="Product actions" onClick={() => setStockOpen(stockOpen === product.id ? null : product.id)}><MoreHorizontal size={17} /></button>{stockOpen === product.id && <div className="stock-menu"><button onClick={() => openProductEditor(product)}>Edit product</button><strong>Adjust stock</strong><button onClick={() => adjustStock(product, 1)}>＋ Add one {product.unit.toLowerCase()}</button><button onClick={() => adjustStock(product, -1)}>− Remove one {product.unit.toLowerCase()}</button><div className="menu-divider" /><button className="delete-action" onClick={() => { setStockOpen(null); setProductToDelete(product) }}>Remove product</button></div>}</div></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan="6" className="empty-state">{dataLoading ? 'Loading inventory from MongoDB…' : 'No products found. Add your first product to start the inventory.'}</td></tr>}
            </tbody></table></div>
            <div className="table-footer"><span>Showing <strong>{filtered.length ? (inventoryPage - 1) * pageSize + 1 : 0}–{Math.min(inventoryPage * pageSize, filtered.length)}</strong> of <strong>{filtered.length}</strong> products</span><div className="pagination"><button aria-label="Previous page" onClick={() => setInventoryPage((current) => Math.max(1, current - 1))} disabled={inventoryPage <= 1}><ChevronLeft size={15} /></button><span className="page-indicator">Page {inventoryPage} of {pageCount}</span><button aria-label="Next page" onClick={() => setInventoryPage((current) => Math.min(pageCount, current + 1))} disabled={inventoryPage >= pageCount}><ChevronRight size={15} /></button></div></div>
          </div>
          <footer className="content-footer"><span>© 2026 ABC Hardware</span><span>Built for better business <Sparkles size={12} /></span></footer>
        </section> : page === 'Quotations' ? <QuotationHistory quotes={savedQuotes} onCreate={() => beginQuotation()} /> : page === 'Customers' ? <CustomerHistory customers={customers} /> : page === 'New quotation' ? <section className="content quote-builder">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> QUOTATION WORKFLOW</div><h1>New quotation</h1><p className="page-subtitle">{quoteStep === 'details' ? 'Start with the customer and employee details.' : 'Search your inventory and add items to this quote.'}</p></div><button className="button button-secondary" onClick={() => setPage('Quotations')}><ChevronLeft size={15} /> Back to quotations</button></div>
          <div className="quote-stepper"><div className={quoteStep === 'details' ? 'step active' : 'step complete'}><span>1</span> Customer details</div><i /><div className={quoteStep === 'items' ? 'step active' : 'step'}><span>2</span> Add items</div></div>
          {quoteStep === 'details' ? <div className="builder-card"><div className="builder-card-title"><h2>Customer & quotation details</h2><p>Enter who this quotation is for and who prepared it.</p></div><div className="details-grid"><label className="field-label">Customer name <b>*</b><input value={quoteDetails.customerName} onChange={(e) => setQuoteDetails({ ...quoteDetails, customerName: e.target.value })} placeholder="Enter customer name" /></label><label className="field-label">Phone number <b>*</b><input type="tel" value={quoteDetails.phone} onChange={(e) => setQuoteDetails({ ...quoteDetails, phone: e.target.value })} placeholder="Enter phone number" /></label><label className="field-label full-field">Customer address <b>*</b><textarea value={quoteDetails.address} onChange={(e) => setQuoteDetails({ ...quoteDetails, address: e.target.value })} placeholder="House name, street, town, district, PIN code" /></label><label className="field-label">Prepared by (employee) <b>*</b><input value={quoteDetails.employee} onChange={(e) => setQuoteDetails({ ...quoteDetails, employee: e.target.value })} placeholder="Employee name" /></label></div><div className="builder-actions"><span><b>*</b> Required fields</span><button className="button button-primary" disabled={!quoteDetails.customerName.trim() || !quoteDetails.phone.trim() || !quoteDetails.address.trim() || !quoteDetails.employee.trim()} onClick={() => setQuoteStep('items')}>Continue to products <ChevronRight size={15} /></button></div></div> : <div className="builder-card item-builder"><div className="builder-card-title"><h2>Add products to quotation</h2><p>Search by product name, SKU, category, or brand.</p></div><label className="search-box product-search"><Search size={16} /><input autoFocus value={quoteSearch} onChange={(e) => setQuoteSearch(e.target.value)} placeholder="Search inventory..." /><kbd><Command size={10} /> K</kbd></label><div className="search-results">{(quoteSearch ? quoteSearchResults : products).map((product) => { const added = quote.some((line) => line.id === product.id); return <div className="search-result" key={product.id}><div className={`product-thumb ${product.color}`}>{product.initials}</div><div className="product-info"><strong>{product.name}</strong><span>{product.id} · {product.detail}</span></div><div className="result-price">{money(product.price)}<span> / {product.unit.toLowerCase()}</span></div><button className={`result-add ${added ? 'added' : ''}`} title={added ? 'Already added' : 'Add product'} disabled={added} onClick={() => addToQuote(product)}>{added ? '✓' : <Plus size={17} />}</button></div>})}{quoteSearch && quoteSearchResults.length === 0 && <div className="empty-state">No products match “{quoteSearch}”.</div>}</div><div className="selected-items-heading"><div><h2>Quotation items</h2><p>{quote.length} {quote.length === 1 ? 'item' : 'items'} added</p></div><strong>{money(quote.reduce((sum, line) => sum + line.qty * line.price, 0))}</strong></div>{quote.length === 0 ? <div className="quote-empty builder-empty"><FileText size={19} /><span>Search for a product above and click + to add it.</span></div> : <div className="selected-items">{quote.map((line) => <div className="selected-line" key={line.id}><div className="product-info"><strong>{line.name}</strong><span>{line.id} · {money(line.price)} per unit</span></div><label>Quantity<input type="number" min="0.01" step="0.01" value={line.qty} onChange={(e) => setQuote(quote.map((item) => item.id === line.id ? { ...item, qty: Math.max(0.01, Number(e.target.value) || 0.01) } : item))} /></label><label>Unit<select value={line.quoteUnit} onChange={(e) => setQuote(quote.map((item) => item.id === line.id ? { ...item, quoteUnit: e.target.value } : item))}>{[...new Set([line.unit, 'Piece', 'Pair', 'Sheet', 'Box', 'Metre', 'Square foot'])].map((unit) => <option key={unit}>{unit}</option>)}</select></label><strong>{money(line.qty * line.price)}</strong><button className="remove-line" onClick={() => setQuote(quote.filter((item) => item.id !== line.id))}>×</button></div>)}</div>}<div className="builder-actions"><button className="button button-secondary" onClick={() => setQuoteStep('details')}><ChevronLeft size={15} /> Customer details</button><button className="button button-primary" disabled={!quote.length} onClick={saveQuotation}>Save quotation <ArrowUpRight size={14} /></button></div></div>}
        </section> : null}
      </main>

      {productModalOpen && <ProductModal product={editingProduct} onClose={() => { setProductModalOpen(false); setEditingProduct(null) }} onSave={saveProduct} />}
      {productToDelete && <ConfirmDelete product={productToDelete} onCancel={() => setProductToDelete(null)} onConfirm={removeProduct} />}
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

function LoginPage({ error, onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    await onLogin(email, password)
    setSubmitting(false)
  }
  return <main className="login-shell"><form className="login-card" onSubmit={submit}><div className="brand-mark login-brand">A<span>.</span></div><div className="eyebrow">ABC HARDWARE · WAYANAD</div><h1>Employee sign in</h1><p>Sign in to access inventory, quotations, and customer records.</p><label className="field-label">Email address<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" /></label><label className="field-label">Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></label>{error && <div className="login-error">{error}</div>}<button className="button button-primary login-submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button></form></main>
}

function ProductModal({ product, onClose, onSave }) {
  const [form, setForm] = useState({ sku: product?.id || '', name: product?.name || '', detail: product?.detail || '', category: product?.category || '', unit: product?.unit || 'Piece', stock: String(product?.stock ?? 0), price: String(product?.price ?? 0) })
  const [saving, setSaving] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    await onSave({ ...form, stock: Number(form.stock), price: Number(form.price) })
    setSaving(false)
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="product-modal" onSubmit={submit}><header className="modal-header"><div><div className="eyebrow">INVENTORY</div><h2>{product ? 'Edit product' : 'Add a product'}</h2></div><button type="button" className="icon-button close-button" onClick={onClose}>×</button></header><div className="product-form-grid"><label className="field-label">SKU / item code *<input required disabled={Boolean(product)} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} placeholder="e.g. PLY-018" /></label><label className="field-label">Product name *<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Product name" /></label><label className="field-label full-field">Brand, size, or description<input value={form.detail} onChange={(event) => setForm({ ...form, detail: event.target.value })} placeholder="e.g. Greenply · 18mm · 8 × 4 ft" /></label><label className="field-label">Category *<input required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="e.g. Plywood" /></label><label className="field-label">Unit type *<select required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })}>{['Piece', 'Pair', 'Sheet', 'Box', 'Metre', 'Square foot'].map((unit) => <option key={unit}>{unit}</option>)}</select></label><label className="field-label">Stock quantity *<input type="number" min="0" step="0.01" required value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label><label className="field-label">Selling price per unit *<input type="number" min="0" step="0.01" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label></div><footer className="modal-footer"><span>{product ? 'Updates inventory in MongoDB' : 'Saved directly to MongoDB'}</span><div><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : product ? 'Save changes' : 'Add to inventory'}</button></div></footer></form></div>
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
  return <section className="content history-page"><div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> SALES WORKSPACE</div><h1>Quotations</h1><p className="page-subtitle">Create quotes and follow up on customer requests.</p></div><button className="button button-primary" onClick={onCreate}><Plus size={16} /> New quotation</button></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Quotation history</h2><p>{quotes.length} saved {quotes.length === 1 ? 'quotation' : 'quotations'}</p></div></div>{quotes.length === 0 ? <div className="history-empty"><div className="empty-icon"><FileText size={21} /></div><h3>No quotations made yet</h3><p>Quotations you create for customers will appear here.</p><button className="button button-primary" onClick={onCreate}><Plus size={15} /> Create first quotation</button></div> : <div className="table-scroll"><table><thead><tr><th>QUOTE NUMBER</th><th>CUSTOMER</th><th>PREPARED BY</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{quotes.map((item) => <tr key={item.id}><td className="quote-number">{item.id}</td><td><div className="history-customer"><strong>{item.customerName}</strong><span>{item.phone}</span></div></td><td>{item.employee}</td><td>{new Date(item.createdAt).toLocaleDateString('en-IN')}</td><td>{item.items.length} {item.items.length === 1 ? 'item' : 'items'}</td><td className="price-cell">{money(item.total)}</td><td><Status status={item.status} /></td></tr>)}</tbody></table></div>}</div></section>
}

function CustomerHistory({ customers }) {
  return <section className="content history-page"><div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> CUSTOMER RECORDS</div><h1>Customers</h1><p className="page-subtitle">Customers are listed here after a quotation has been created for them.</p></div></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Customer quotation history</h2><p>{customers.length} customers with quotations</p></div></div>{customers.length === 0 ? <div className="history-empty"><div className="empty-icon"><BriefcaseBusiness size={21} /></div><h3>No quotations made yet</h3><p>There are no customer quotation records to show. Create a quotation and that customer’s history will appear here.</p></div> : <div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>ADDRESS</th><th>QUOTATIONS</th><th>LAST QUOTATION</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.phone || customer.name}><td><div className="history-customer"><strong>{customer.name}</strong><span>ABC Hardware customer</span></div></td><td>{customer.phone}</td><td className="address-cell">{customer.address}</td><td><span className="category-pill">{customer.quotations.length} {customer.quotations.length === 1 ? 'quotation' : 'quotations'}</span></td><td>{new Date(customer.quotations[0].createdAt).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div>}</div></section>
}

export default App
