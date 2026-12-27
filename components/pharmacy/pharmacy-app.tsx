"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Bell,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Search,
  Settings2,
  ShieldPlus,
  Sparkles,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CatalogView, type CatalogMode } from "@/components/pharmacy/catalog-view"
import { DashboardOverview } from "@/components/pharmacy/dashboard-overview"
import { AddProductDialog, ProductDetailsDialog } from "@/components/pharmacy/product-overlays"
import {
  formatDate,
  getDaysUntilExpiry,
  INITIAL_PRODUCTS,
  type Product,
  type ProductCategory,
} from "@/lib/pharmacy-data"

type View = "overview" | "inventory" | "medicine" | "cosmetic" | "search" | "settings"

const STORAGE_KEY = "mediflow-demo-products-v1"

const navigation: { id: View; label: string; icon: typeof Box; section?: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, section: "WORKSPACE" },
  { id: "inventory", label: "Inventory", icon: Box },
  { id: "medicine", label: "Medicines", icon: FlaskConical },
  { id: "cosmetic", label: "Cosmetics", icon: Sparkles },
  { id: "search", label: "Search products", icon: Search, section: "TOOLS" },
  { id: "settings", label: "Settings", icon: Settings2, section: "PREFERENCES" },
]

const pageCopy: Record<View, { title: string; eyebrow: string }> = {
  overview: { title: "Overview", eyebrow: "WORKSPACE / OVERVIEW" },
  inventory: { title: "Inventory", eyebrow: "CATALOGUE / ALL PRODUCTS" },
  medicine: { title: "Medicines", eyebrow: "CATALOGUE / MEDICINES" },
  cosmetic: { title: "Cosmetics", eyebrow: "CATALOGUE / COSMETICS" },
  search: { title: "Search products", eyebrow: "TOOLS / PRODUCT SEARCH" },
  settings: { title: "Settings", eyebrow: "PREFERENCES / SETTINGS" },
}

export function PharmacyApp() {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS)
  const [view, setView] = useState<View>("overview")
  const [searchTerm, setSearchTerm] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [addCategory, setAddCategory] = useState<ProductCategory | undefined>()
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [notice, setNotice] = useState("")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [storageReady, setStorageReady] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed: unknown = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.every(isProduct)) setProducts(parsed)
      }
    } catch {
      setNotice("Saved demo data could not be read. The sample catalogue is loaded instead.")
    } finally {
      setStorageReady(true)
    }
  }, [])

  useEffect(() => {
    if (!storageReady) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
    } catch {
      setNotice("Browser storage is unavailable. Changes will last only for this session.")
    }
  }, [products, storageReady])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(""), 3600)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        const input = document.getElementById("global-product-search")
        if (input instanceof HTMLInputElement) input.focus()
      }
    }
    window.addEventListener("keydown", handleSearchShortcut)
    return () => window.removeEventListener("keydown", handleSearchShortcut)
  }, [])

  const expiringProducts = useMemo(() => products
    .map((product) => ({ product, days: getDaysUntilExpiry(product.expiryDate) }))
    .filter((entry) => entry.days >= 0 && entry.days <= 90)
    .sort((a, b) => a.days - b.days), [products])

  const heading = pageCopy[view]
  const currentDate = new Intl.DateTimeFormat("en-EG", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date())

  function navigate(nextView: View) {
    setView(nextView)
    setMobileNavOpen(false)
    setNotificationsOpen(false)
    if (nextView !== "search") setSearchTerm("")
  }

  function openAddProduct(category?: ProductCategory) {
    setAddCategory(category)
    setAddOpen(true)
  }

  function openEditProduct(product: Product) {
    setSelectedProduct(null)
    setEditingProduct(product)
    setAddCategory(product.category)
    setAddOpen(true)
  }

  function saveProduct(product: Product, previousId?: string) {
    const duplicate = products.some((saved) => saved.id.toLowerCase() === product.id.toLowerCase() && saved.id.toLowerCase() !== previousId?.toLowerCase())
    if (duplicate) return "That product ID is already in use. Enter a unique ID."
    setProducts((current) => previousId ? current.map((saved) => saved.id === previousId ? product : saved) : [product, ...current])
    setNotice(previousId ? `${product.name} was updated.` : `${product.name} was added to your catalogue.`)
    setEditingProduct(null)
    return null
  }

  function deleteProduct(product: Product) {
    if (!window.confirm(`Remove ${product.name} from this local catalogue?`)) return
    setProducts((current) => current.filter((saved) => saved.id !== product.id))
    setSelectedProduct(null)
    setNotice(`${product.name} was removed from your catalogue.`)
  }

  function resetCatalogue() {
    if (!window.confirm("Reset the local demo catalogue to its original sample products?")) return
    setProducts(INITIAL_PRODUCTS)
    setSearchTerm("")
    setNotice("The demo catalogue has been reset.")
  }

  function selectGlobalSearch(value: string) {
    setSearchTerm(value)
    if (value.trim()) setView("search")
  }

  return (
    <div className="app-shell min-h-screen bg-background text-foreground">
      {mobileNavOpen && <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" onClick={() => setMobileNavOpen(false)} />}
      <Sidebar view={view} collapsed={sidebarCollapsed} mobileOpen={mobileNavOpen} onNavigate={navigate} onToggleCollapse={() => setSidebarCollapsed((current) => !current)} onCloseMobile={() => setMobileNavOpen(false)} />
      <div className="app-main min-w-0 flex-1">
        <header className="topbar sticky top-0 z-20 flex h-[76px] items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6 xl:px-8">
          <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)} className="shrink-0 rounded-xl lg:hidden"><Menu aria-hidden="true" /></Button>
          <div className="min-w-0 flex-1">
            <p className="eyebrow hidden sm:block">{heading.eyebrow}</p>
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:mt-0.5 sm:text-xl">{heading.title}</h1>
          </div>
          <label className="global-search relative hidden w-full max-w-[330px] md:block">
            <span className="sr-only">Search all products</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="global-product-search" value={searchTerm} onChange={(event) => selectGlobalSearch(event.target.value)} onFocus={() => { if (searchTerm.trim()) setView("search") }} placeholder="Search products..." className="h-10 rounded-xl border-border bg-background pl-10 pr-14" />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">Ctrl K</kbd>
          </label>
          <div className="relative">
            <Button variant="ghost" size="icon" aria-label={`Notifications${expiringProducts.length ? `, ${expiringProducts.length} expiry reminders` : ""}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)} className="relative rounded-xl text-muted-foreground hover:text-foreground">
              <Bell aria-hidden="true" />
              {expiringProducts.length > 0 && <i aria-hidden="true" className="absolute right-2 top-2 size-2 rounded-full bg-amber ring-2 ring-card" />}
            </Button>
            {notificationsOpen && <div className="notification-popover absolute right-0 top-12 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-4 shadow-modal">
              <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-foreground">Expiry reminders</h2><span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber">90 days</span></div>
              {expiringProducts.length ? <div className="mt-3 flex flex-col gap-2">
                {expiringProducts.slice(0, 4).map(({ product, days }) => <button key={product.id} onClick={() => { setSelectedProduct(product); setNotificationsOpen(false) }} className="flex items-center justify-between gap-3 rounded-xl bg-muted/55 p-3 text-left transition-colors hover:bg-muted">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium text-foreground">{product.name}</span><span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">{product.id}</span></span><span className="shrink-0 text-right text-xs font-medium text-amber">{days === 0 ? "Today" : `${days} days`}<span className="mt-0.5 block font-normal text-muted-foreground">{formatDate(product.expiryDate)}</span></span>
                </button>)}
              </div> : <p className="mt-3 rounded-xl bg-muted/55 p-3 text-sm leading-relaxed text-muted-foreground">No products are within the 90-day reminder window.</p>}
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Reminders are calculated from catalogue expiry dates.</p>
            </div>}
          </div>
          <div className="hidden h-9 w-px bg-border sm:block" />
          <div className="hidden shrink-0 sm:block"><p className="text-xs font-medium text-foreground">{currentDate}</p><p className="mt-0.5 text-[11px] text-muted-foreground">Local time</p></div>
          <div className="hidden h-9 w-px bg-border sm:block" />
          <button className="profile-chip flex shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-muted" aria-label="Pharmacy administrator profile">
            <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-sm font-semibold text-primary">MF</span>
            <span className="hidden lg:block"><span className="block text-sm font-semibold leading-tight text-foreground">Pharmacy Admin</span><span className="mt-1 block text-[11px] leading-tight text-muted-foreground">Workspace</span></span>
            <ChevronDown aria-hidden="true" className="hidden size-3.5 text-muted-foreground lg:block" />
          </button>
        </header>
        <main className="content-area mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-7 xl:px-8 xl:py-8">
          {view === "overview" && <DashboardOverview products={products} onNavigate={(target) => navigate(target)} onAddProduct={openAddProduct} onOpenProduct={setSelectedProduct} />}
          {(view === "inventory" || view === "medicine" || view === "cosmetic") && <CatalogView key={view} products={products} mode={view as CatalogMode} searchTerm={searchTerm} onSearchChange={setSearchTerm} onAddProduct={openAddProduct} onOpenProduct={setSelectedProduct} onEditProduct={openEditProduct} onDeleteProduct={deleteProduct} />}
          {view === "search" && <SearchPage products={products} searchTerm={searchTerm} onSearchChange={setSearchTerm} onOpenProduct={setSelectedProduct} onBrowse={() => navigate("inventory")} />}
          {view === "settings" && <SettingsPage productCount={products.length} onReset={resetCatalogue} />}
        </main>
      </div>
      {notice && <div role="status" className="toast-message"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><ShieldPlus aria-hidden="true" className="size-4" /></span><span className="text-sm font-medium text-foreground">{notice}</span><button aria-label="Dismiss notification" onClick={() => setNotice("")} className="ml-auto grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X aria-hidden="true" className="size-4" /></button></div>}
      <AddProductDialog open={addOpen} initialCategory={addCategory} initialProduct={editingProduct ?? undefined} products={products} onClose={() => { setAddOpen(false); setEditingProduct(null) }} onSave={saveProduct} />
      <ProductDetailsDialog product={selectedProduct} onClose={() => setSelectedProduct(null)} onEdit={openEditProduct} onDelete={deleteProduct} />
    </div>
  )
}

function Sidebar({ view, collapsed, mobileOpen, onNavigate, onToggleCollapse, onCloseMobile }: { view: View; collapsed: boolean; mobileOpen: boolean; onNavigate: (view: View) => void; onToggleCollapse: () => void; onCloseMobile: () => void }) {
  return <aside className={`sidebar-shell ${mobileOpen ? "sidebar-mobile-open" : "sidebar-mobile-closed"} ${collapsed ? "sidebar-collapsed" : ""}`}>
    <div className="flex h-[76px] items-center justify-between gap-3 px-5">
      <button onClick={() => onNavigate("overview")} className="flex min-w-0 items-center gap-3 text-left" aria-label="MediFlow overview">
        <span className="brand-mark grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white shadow-sm"><ShieldPlus aria-hidden="true" className="size-5" /></span>
        <span className="brand-copy min-w-0"><span className="block truncate text-[17px] font-bold tracking-tight text-foreground">MediFlow</span><span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Pharmacy workspace</span></span>
      </button>
      <button aria-label="Close navigation" onClick={onCloseMobile} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted lg:hidden"><X aria-hidden="true" className="size-4" /></button>
    </div>
    <div className="mx-4 border-t border-border" />
    <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1 px-3 py-5">
      {navigation.map((item) => {
        const Icon = item.icon
        return <div key={item.id}>
          {item.section && !collapsed && <p className="mb-2 mt-3 px-3 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground">{item.section}</p>}
          {item.section && collapsed && <div className="mx-2 my-3 border-t border-border" />}
          <button onClick={() => onNavigate(item.id)} aria-current={view === item.id ? "page" : undefined} title={collapsed ? item.label : undefined} className={`nav-item group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all ${view === item.id ? "nav-item-active" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
            <Icon aria-hidden="true" className="size-[18px] shrink-0" /><span className="nav-label truncate">{item.label}</span>
          </button>
        </div>
      })}
    </nav>
    <div className="mx-4 border-t border-border" />
    <div className="p-3">
      <div className={`rounded-2xl bg-muted/70 p-3.5 ${collapsed ? "hidden" : "block"}`}>
        <span className="flex items-center gap-2 text-xs font-semibold text-foreground"><span className="size-2 rounded-full bg-primary" />Local demo</span>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Sample catalogue data stays in this browser.</p>
      </div>
      <button onClick={onToggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="mt-3 hidden h-9 w-full items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex">
        {collapsed ? <ChevronRight aria-hidden="true" className="size-4" /> : <span className="flex items-center gap-2 text-xs font-medium"><ChevronLeft aria-hidden="true" className="size-4" />Collapse menu</span>}
      </button>
    </div>
  </aside>
}

function SearchPage({ products, searchTerm, onSearchChange, onOpenProduct, onBrowse }: { products: Product[]; searchTerm: string; onSearchChange: (value: string) => void; onOpenProduct: (product: Product) => void; onBrowse: () => void }) {
  const results = products.filter((product) => product.name.toLocaleLowerCase().includes(searchTerm.trim().toLocaleLowerCase()) || product.id.toLocaleLowerCase().includes(searchTerm.trim().toLocaleLowerCase()) || product.brand?.toLocaleLowerCase().includes(searchTerm.trim().toLocaleLowerCase()))
  return <div className="page-stack">
    <div><p className="eyebrow">CATALOGUE LOOKUP</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Find a product</h2><p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">Search by product name or ID to see pricing, expiry, and category information.</p></div>
    <div className="search-hero rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
      <label className="relative block"><span className="sr-only">Search products by name or ID</span><Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary" /><Input autoFocus value={searchTerm} onChange={(event) => onSearchChange(event.target.value)} placeholder="Try “Panadol” or “MED-1001”" className="h-14 rounded-xl border-border bg-background pl-12 pr-4 text-base shadow-none" /></label>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{searchTerm.trim() ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : "Search the catalogue by product name, brand, or ID."}</span><span>{products.length} products in catalogue</span></div>
    </div>
    {!searchTerm.trim() ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <SearchTip icon={Box} title="Browse the full catalogue" copy="Open inventory to filter and sort all products." onClick={onBrowse} />
      {products.slice(0, 2).map((product) => <SearchTip key={product.id} icon={Search} title={product.name} copy={`${product.id} · ${product.category === "medicine" ? "Medicine" : "Cosmetic"}`} onClick={() => onOpenProduct(product)} />)}
    </div> : results.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {results.map((product) => <button key={product.id} onClick={() => onOpenProduct(product)} className="search-result group rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/35">
        <span className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">{product.name}</span><span className="mt-1 block font-mono text-xs text-muted-foreground">{product.id}</span></span><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${product.category === "medicine" ? "bg-primary-soft text-primary" : "bg-muted text-foreground/75"}`}>{product.category === "medicine" ? "Medicine" : "Cosmetic"}</span></span>
        <span className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3"><span><span className="block text-[11px] text-muted-foreground">Final price</span><span className="mt-1 block font-mono text-sm font-semibold text-foreground">{new Intl.NumberFormat("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.category === "cosmetic" ? product.price * (1 - (product.discountPercent ?? 0) / 100) : product.price)} ج.م</span></span><span className="text-right"><span className="block text-[11px] text-muted-foreground">Expiry</span><span className="mt-1 block text-sm text-foreground">{formatDate(product.expiryDate)}</span></span></span>
      </button>)}
    </div> : <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center"><span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><Search aria-hidden="true" className="size-5" /></span><h3 className="mt-4 text-base font-semibold text-foreground">No matching products</h3><p className="mt-1 text-sm text-muted-foreground">Check the spelling or try searching with a product ID.</p><Button variant="ghost" onClick={() => onSearchChange("")} className="mt-2 rounded-lg text-primary">Clear search</Button></div>}
  </div>
}

function SearchTip({ icon: Icon, title, copy, onClick }: { icon: typeof Box; title: string; copy: string; onClick: () => void }) {
  return <button onClick={onClick} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-colors hover:border-primary/30 hover:bg-primary-soft"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Icon aria-hidden="true" className="size-4" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-foreground">{title}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{copy}</span></span></button>
}

function SettingsPage({ productCount, onReset }: { productCount: number; onReset: () => void }) {
  return <div className="page-stack">
    <div><p className="eyebrow">PREFERENCES</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Settings</h2><p className="mt-1.5 text-sm text-muted-foreground">Manage preferences for this local prototype.</p></div>
    <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"><p className="text-sm font-semibold text-foreground">Workspace preferences</p><p className="mt-1 text-sm text-muted-foreground">Current display settings for the demo.</p>
        <div className="mt-5 divide-y divide-border">
          <SettingRow label="Currency" value="Egyptian pound · ج.م" detail="Used for all displayed product prices" />
          <SettingRow label="Theme" value="Light" detail="The prototype uses a fixed light interface" />
          <SettingRow label="Data storage" value="This browser only" detail="No server or database is connected" />
          <SettingRow label="Expiry reminders" value="90-day window" detail="Calculated from the date on each product" />
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"><p className="text-sm font-semibold text-foreground">Demo data</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Your catalogue currently contains <span className="font-semibold text-foreground">{productCount}</span> products, saved to this browser&apos;s local storage.</p>
        <div className="mt-5 rounded-xl bg-amber-soft p-4"><p className="text-sm font-semibold text-amber">Reset sample catalogue</p><p className="mt-1 text-xs leading-relaxed text-amber/80">This replaces your local edits with the original sample products. It does not affect any external service.</p><Button variant="outline" onClick={onReset} className="mt-3 h-9 rounded-lg border-amber/30 bg-card text-amber hover:bg-amber-soft hover:text-amber">Restore sample data</Button></div>
        <div className="mt-4 rounded-xl bg-muted/60 p-4"><p className="text-xs leading-relaxed text-muted-foreground">This is a frontend demonstration. Data is stored on this device only and is not shared between browsers or users.</p></div>
      </section>
    </div>
  </div>
}

function SettingRow({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5"><span><span className="block text-sm font-medium text-foreground">{label}</span><span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span></span><span className="text-sm font-medium text-foreground sm:text-right">{value}</span></div>
}

function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false
  const item = value as Record<string, unknown>
  return typeof item.id === "string" && typeof item.name === "string" && (item.category === "medicine" || item.category === "cosmetic") && typeof item.price === "number" && typeof item.expiryDate === "string" && typeof item.createdAt === "string"
}
