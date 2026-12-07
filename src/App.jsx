import { useMemo, useState } from 'react'
import {
  Archive, ArrowDownToLine, ArrowUpRight, Bell, Boxes, BriefcaseBusiness,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Command,
  FilePlus2, FileText, LayoutDashboard, MoreHorizontal, PackagePlus,
  Plus, Search, Settings2, SlidersHorizontal, Sparkles,
} from 'lucide-react'

const initialProducts = [
  { id: 'PLY-018', name: 'Marine Plywood', detail: 'Greenply · 18mm · 8 × 4 ft', category: 'Plywood', unit: 'Sheet', stock: 24, price: 2450, status: 'In stock', initials: 'MP', color: 'sand' },
  { id: 'LAM-042', name: 'Matte Finish Laminate', detail: 'Merino · 1mm · Frost white', category: 'Laminates', unit: 'Sheet', stock: 12, price: 1150, status: 'In stock', initials: 'ML', color: 'blue' },
  { id: 'LCK-110', name: 'Brass Door Lock', detail: 'Europa · Mortise · Antique', category: 'Fittings', unit: 'Piece', stock: 3, price: 1890, status: 'Low stock', initials: 'BL', color: 'amber' },
  { id: 'GL-205', name: 'Glass Clamp', detail: 'Ozone · SS 304 · Square', category: 'Glass accessories', unit: 'Piece', stock: 0, price: 420, status: 'Out of stock', initials: 'GC', color: 'green' },
  { id: 'DR-015', name: 'Teak Veneer Door', detail: 'Century · 30mm · Panelled', category: 'Doors', unit: 'Piece', stock: 8, price: 12800, status: 'In stock', initials: 'TD', color: 'rose' },
  { id: 'BD-064', name: 'Commercial Board', detail: 'Action TESA · 18mm · 8 × 4 ft', category: 'Boards', unit: 'Sheet', stock: 16, price: 1840, status: 'In stock', initials: 'CB', color: 'violet' },
  { id: 'HD-021', name: 'Soft Close Hinge', detail: 'Hettich · 110° · Full overlay', category: 'Fittings', unit: 'Pair', stock: 2, price: 360, status: 'Low stock', initials: 'SH', color: 'cyan' },
  { id: 'LK-308', name: 'Digital Door Lock', detail: 'Godrej · Advantis · Graphite', category: 'Locks', unit: 'Piece', stock: 5, price: 8950, status: 'In stock', initials: 'DL', color: 'slate' },
]

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Inventory', icon: Boxes, count: '248' },
  { label: 'Quotations', icon: FileText, count: '8' },
  { label: 'Customers', icon: BriefcaseBusiness },
]
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

function App() {
  const [page, setPage] = useState('Inventory')
  const [products, setProducts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('abc-products')) || initialProducts } catch { return initialProducts }
  })
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [stockFilter, setStockFilter] = useState('All stock')
  const [stockOpen, setStockOpen] = useState(null)
  const [toast, setToast] = useState('')
  const [quote, setQuote] = useState([])
  const [savedQuotes, setSavedQuotes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('abc-quotes')) || [] } catch { return [] }
  })
  const [quoteStep, setQuoteStep] = useState('details')
  const [quoteSearch, setQuoteSearch] = useState('')
  const [quoteDetails, setQuoteDetails] = useState({ customerName: '', address: '', phone: '', employee: 'Arun Kumar' })

  const categories = ['All categories', ...new Set(products.map((product) => product.category))]
  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.id} ${product.detail} ${product.category}`.toLowerCase().includes(query.toLowerCase())
    const matchesCategory = category === 'All categories' || product.category === category
    const matchesStock = stockFilter === 'All stock' || (stockFilter === 'Low stock' ? product.stock > 0 && product.stock <= 5 : product.stock === 0)
    return matchesQuery && matchesCategory && matchesStock
  }), [products, query, category, stockFilter])

  function notify(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }
  function saveProducts(next) {
    setProducts(next)
    localStorage.setItem('abc-products', JSON.stringify(next))
  }
  function adjustStock(product, delta) {
    saveProducts(products.map((item) => item.id === product.id ? { ...item, stock: Math.max(0, item.stock + delta) } : item))
    setStockOpen(null)
    notify(`Stock updated for ${product.name}`)
  }
  function beginQuotation(product) {
    setQuote([])
    setQuoteSearch('')
    setQuoteStep('details')
    setQuoteDetails({ customerName: '', address: '', phone: '', employee: 'Arun Kumar' })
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
  function saveQuotation() {
    const now = new Date()
    const saved = { id: `Q-${now.getFullYear()}-${String(now.getTime()).slice(-5)}`, ...quoteDetails, items: quote, total: quote.reduce((sum, line) => sum + line.qty * line.price, 0), createdAt: now.toISOString(), status: 'Draft' }
    const next = [saved, ...savedQuotes]
    setSavedQuotes(next)
    localStorage.setItem('abc-quotes', JSON.stringify(next))
    setQuote([])
    setPage('Quotations')
    notify('Quotation saved as draft')
  }
  const quoteSearchResults = products.filter((product) => `${product.name} ${product.id} ${product.detail} ${product.category}`.toLowerCase().includes(quoteSearch.toLowerCase()))
  const customers = Object.values(savedQuotes.reduce((groups, saved) => {
    const key = saved.phone || saved.customerName.toLowerCase()
    if (!groups[key]) groups[key] = { name: saved.customerName, phone: saved.phone, address: saved.address, quotations: [] }
    groups[key].quotations.push(saved)
    return groups
  }, {}))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark">A<span>.</span></div><div><div className="brand-name">ABC Hardware</div><div className="brand-location">WAYANAD, KERALA</div></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => setPage(label)}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Quotations' ? <span className="nav-count">{savedQuotes.length}</span> : count && <span className="nav-count">{count}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><strong>Need a hand?</strong><span>Our team is here to help.</span><button onClick={() => notify('Support: hello@abchardware.in')}>Get support <ArrowUpRight size={13} /></button></div>
          <button className="nav-item settings-item" onClick={() => notify('Settings are coming soon')}><Settings2 size={17} /><span>Settings</span></button>
          <div className="profile"><div className="avatar">AK</div><div className="profile-copy"><strong>Arun Kumar</strong><span>Store administrator</span></div><MoreHorizontal size={18} className="profile-more" /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <span>{page}</span></div><div className="top-actions"><div className="top-date"><Clock3 size={14} /> Monday, 7 December 2026</div><button className="icon-button notification" aria-label="Notifications" onClick={() => notify('You’re all caught up')}><Bell size={17} /><i /></button><div className="top-avatar">AK</div></div></header>

        {page === 'Inventory' || page === 'Overview' ? <section className="content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> STORE OVERVIEW</div><h1>{page === 'Overview' ? 'Good morning, Arun' : 'Inventory'}</h1><p className="page-subtitle">{page === 'Overview' ? 'Here’s what’s happening at your store today.' : 'Keep track of your products, stock levels, and pricing.'}</p></div><div className="header-buttons"><button className="button button-secondary" onClick={() => notify('Inventory export is ready to configure')}><ArrowDownToLine size={15} /> Export</button><button className="button button-primary" onClick={() => notify('Add product form is coming next')}><Plus size={16} /> Add product</button></div></div>
          <div className="stats-grid">
            <StatCard label="Total products" value="248" note="Across 12 categories" icon={Boxes} tone="lavender" />
            <StatCard label="Low stock" value={String(products.filter((p) => p.stock > 0 && p.stock <= 5).length + 9)} note="Items need attention" icon={Archive} tone="peach" alert />
            <StatCard label="Out of stock" value={String(products.filter((p) => p.stock === 0).length + 3)} note="Review restocking" icon={PackagePlus} tone="mint" />
            <StatCard label="Stock value" value="₹18.4L" note="At current selling price" icon={Sparkles} tone="blue" />
          </div>
          <div className="inventory-panel">
            <div className="panel-heading"><div><h2>Product catalogue</h2><p>Manage and monitor your store inventory.</p></div><button className="button button-light" onClick={() => notify('Filters are applied below')}><SlidersHorizontal size={15} /> Filters</button></div>
            <div className="table-toolbar"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, SKU, or brand..." /><kbd><Command size={10} /> K</kbd></label><div className="filter-group"><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}><option>All stock</option><option>Low stock</option><option>Out of stock</option></select></div></div>
            <div className="table-scroll"><table><thead><tr><th className="product-col">PRODUCT</th><th>CATEGORY</th><th>STOCK LEVEL</th><th>UNIT PRICE</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
              {filtered.map((product) => <tr key={product.id}><td><div className="product-cell"><div className={`product-thumb ${product.color}`}>{product.initials}</div><div className="product-info"><strong>{product.name}</strong><span>{product.id} <i>·</i> {product.detail}</span></div></div></td><td><span className="category-pill">{product.category}</span></td><td><div className="stock-cell"><strong>{product.stock}</strong><span>{product.unit}{product.stock === 1 ? '' : 's'}</span><div className="stock-track"><i className={product.stock <= 5 ? 'low' : ''} style={{ width: `${Math.min(product.stock / 30 * 100, 100)}%` }} /></div></div></td><td className="price-cell">{money(product.price)}<span> / {product.unit.toLowerCase()}</span></td><td><Status status={product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'} /></td><td><div className="row-actions"><button className="add-quote" title="Start quotation with this product" onClick={() => beginQuotation(product)}><FilePlus2 size={15} /></button><button className="more-button" title="Adjust stock" onClick={() => setStockOpen(stockOpen === product.id ? null : product.id)}><MoreHorizontal size={17} /></button>{stockOpen === product.id && <div className="stock-menu"><strong>Adjust stock</strong><button onClick={() => adjustStock(product, 1)}>＋ Add one {product.unit.toLowerCase()}</button><button onClick={() => adjustStock(product, -1)}>− Remove one {product.unit.toLowerCase()}</button></div>}</div></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan="6" className="empty-state">No products match your search.</td></tr>}
            </tbody></table></div>
            <div className="table-footer"><span>Showing <strong>{filtered.length ? 1 : 0}–{filtered.length}</strong> of <strong>{filtered.length}</strong> products</span><div className="pagination"><button aria-label="Previous page" disabled><ChevronLeft size={15} /></button><button className="current-page">1</button><button aria-label="Next page" disabled><ChevronRight size={15} /></button></div></div>
          </div>
          <footer className="content-footer"><span>© 2026 ABC Hardware</span><span>Built for better business <Sparkles size={12} /></span></footer>
        </section> : page === 'Quotations' ? <QuotationHistory quotes={savedQuotes} onCreate={() => beginQuotation()} /> : page === 'Customers' ? <CustomerHistory customers={customers} /> : page === 'New quotation' ? <section className="content quote-builder">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> QUOTATION WORKFLOW</div><h1>New quotation</h1><p className="page-subtitle">{quoteStep === 'details' ? 'Start with the customer and employee details.' : 'Search your inventory and add items to this quote.'}</p></div><button className="button button-secondary" onClick={() => setPage('Quotations')}><ChevronLeft size={15} /> Back to quotations</button></div>
          <div className="quote-stepper"><div className={quoteStep === 'details' ? 'step active' : 'step complete'}><span>1</span> Customer details</div><i /><div className={quoteStep === 'items' ? 'step active' : 'step'}><span>2</span> Add items</div></div>
          {quoteStep === 'details' ? <div className="builder-card"><div className="builder-card-title"><h2>Customer & quotation details</h2><p>Enter who this quotation is for and who prepared it.</p></div><div className="details-grid"><label className="field-label">Customer name <b>*</b><input value={quoteDetails.customerName} onChange={(e) => setQuoteDetails({ ...quoteDetails, customerName: e.target.value })} placeholder="Enter customer name" /></label><label className="field-label">Phone number <b>*</b><input type="tel" value={quoteDetails.phone} onChange={(e) => setQuoteDetails({ ...quoteDetails, phone: e.target.value })} placeholder="Enter phone number" /></label><label className="field-label full-field">Customer address <b>*</b><textarea value={quoteDetails.address} onChange={(e) => setQuoteDetails({ ...quoteDetails, address: e.target.value })} placeholder="House name, street, town, district, PIN code" /></label><label className="field-label">Prepared by (employee) <b>*</b><input value={quoteDetails.employee} onChange={(e) => setQuoteDetails({ ...quoteDetails, employee: e.target.value })} placeholder="Employee name" /></label></div><div className="builder-actions"><span><b>*</b> Required fields</span><button className="button button-primary" disabled={!quoteDetails.customerName.trim() || !quoteDetails.phone.trim() || !quoteDetails.address.trim() || !quoteDetails.employee.trim()} onClick={() => setQuoteStep('items')}>Continue to products <ChevronRight size={15} /></button></div></div> : <div className="builder-card item-builder"><div className="builder-card-title"><h2>Add products to quotation</h2><p>Search by product name, SKU, category, or brand.</p></div><label className="search-box product-search"><Search size={16} /><input autoFocus value={quoteSearch} onChange={(e) => setQuoteSearch(e.target.value)} placeholder="Search inventory..." /><kbd><Command size={10} /> K</kbd></label><div className="search-results">{(quoteSearch ? quoteSearchResults : products).map((product) => { const added = quote.some((line) => line.id === product.id); return <div className="search-result" key={product.id}><div className={`product-thumb ${product.color}`}>{product.initials}</div><div className="product-info"><strong>{product.name}</strong><span>{product.id} · {product.detail}</span></div><div className="result-price">{money(product.price)}<span> / {product.unit.toLowerCase()}</span></div><button className={`result-add ${added ? 'added' : ''}`} title={added ? 'Already added' : 'Add product'} disabled={added} onClick={() => addToQuote(product)}>{added ? '✓' : <Plus size={17} />}</button></div>})}{quoteSearch && quoteSearchResults.length === 0 && <div className="empty-state">No products match “{quoteSearch}”.</div>}</div><div className="selected-items-heading"><div><h2>Quotation items</h2><p>{quote.length} {quote.length === 1 ? 'item' : 'items'} added</p></div><strong>{money(quote.reduce((sum, line) => sum + line.qty * line.price, 0))}</strong></div>{quote.length === 0 ? <div className="quote-empty builder-empty"><FileText size={19} /><span>Search for a product above and click + to add it.</span></div> : <div className="selected-items">{quote.map((line) => <div className="selected-line" key={line.id}><div className="product-info"><strong>{line.name}</strong><span>{line.id} · {money(line.price)} per unit</span></div><label>Quantity<input type="number" min="0.01" step="0.01" value={line.qty} onChange={(e) => setQuote(quote.map((item) => item.id === line.id ? { ...item, qty: Math.max(0.01, Number(e.target.value) || 0.01) } : item))} /></label><label>Unit<select value={line.quoteUnit} onChange={(e) => setQuote(quote.map((item) => item.id === line.id ? { ...item, quoteUnit: e.target.value } : item))}>{[...new Set([line.unit, 'Piece', 'Pair', 'Sheet', 'Box', 'Metre', 'Square foot'])].map((unit) => <option key={unit}>{unit}</option>)}</select></label><strong>{money(line.qty * line.price)}</strong><button className="remove-line" onClick={() => setQuote(quote.filter((item) => item.id !== line.id))}>×</button></div>)}</div>}<div className="builder-actions"><button className="button button-secondary" onClick={() => setQuoteStep('details')}><ChevronLeft size={15} /> Customer details</button><button className="button button-primary" disabled={!quote.length} onClick={saveQuotation}>Save quotation <ArrowUpRight size={14} /></button></div></div>}
        </section> : null}
      </main>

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

function QuotationHistory({ quotes, onCreate }) {
  return <section className="content history-page"><div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> SALES WORKSPACE</div><h1>Quotations</h1><p className="page-subtitle">Create quotes and follow up on customer requests.</p></div><button className="button button-primary" onClick={onCreate}><Plus size={16} /> New quotation</button></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Quotation history</h2><p>{quotes.length} saved {quotes.length === 1 ? 'quotation' : 'quotations'}</p></div></div>{quotes.length === 0 ? <div className="history-empty"><div className="empty-icon"><FileText size={21} /></div><h3>No quotations made yet</h3><p>Quotations you create for customers will appear here.</p><button className="button button-primary" onClick={onCreate}><Plus size={15} /> Create first quotation</button></div> : <div className="table-scroll"><table><thead><tr><th>QUOTE NUMBER</th><th>CUSTOMER</th><th>PREPARED BY</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{quotes.map((item) => <tr key={item.id}><td className="quote-number">{item.id}</td><td><div className="history-customer"><strong>{item.customerName}</strong><span>{item.phone}</span></div></td><td>{item.employee}</td><td>{new Date(item.createdAt).toLocaleDateString('en-IN')}</td><td>{item.items.length} {item.items.length === 1 ? 'item' : 'items'}</td><td className="price-cell">{money(item.total)}</td><td><Status status={item.status} /></td></tr>)}</tbody></table></div>}</div></section>
}

function CustomerHistory({ customers }) {
  return <section className="content history-page"><div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> CUSTOMER RECORDS</div><h1>Customers</h1><p className="page-subtitle">Customers are listed here after a quotation has been created for them.</p></div></div><div className="inventory-panel"><div className="panel-heading"><div><h2>Customer quotation history</h2><p>{customers.length} customers with quotations</p></div></div>{customers.length === 0 ? <div className="history-empty"><div className="empty-icon"><BriefcaseBusiness size={21} /></div><h3>No quotations made yet</h3><p>There are no customer quotation records to show. Create a quotation and that customer’s history will appear here.</p></div> : <div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>ADDRESS</th><th>QUOTATIONS</th><th>LAST QUOTATION</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.phone || customer.name}><td><div className="history-customer"><strong>{customer.name}</strong><span>ABC Hardware customer</span></div></td><td>{customer.phone}</td><td className="address-cell">{customer.address}</td><td><span className="category-pill">{customer.quotations.length} {customer.quotations.length === 1 ? 'quotation' : 'quotations'}</span></td><td>{new Date(customer.quotations[0].createdAt).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div>}</div></section>
}

export default App
