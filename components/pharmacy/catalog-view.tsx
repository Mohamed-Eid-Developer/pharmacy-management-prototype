"use client"

import { useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  formatDate,
  formatPrice,
  getFinalPrice,
  matchesProduct,
  type Product,
  type ProductCategory,
} from "@/lib/pharmacy-data"

export type CatalogMode = "inventory" | "medicine" | "cosmetic"

type SortKey = "name" | "id" | "price" | "expiryDate" | "category"
type SortDirection = "asc" | "desc"

type CatalogViewProps = {
  products: Product[]
  mode: CatalogMode
  searchTerm: string
  onSearchChange: (value: string) => void
  onAddProduct: (category?: ProductCategory) => void
  onOpenProduct: (product: Product) => void
  onEditProduct: (product: Product) => void
  onDeleteProduct: (product: Product) => void
}

const PAGE_SIZE = 6

const headingCopy: Record<CatalogMode, { title: string; description: string }> = {
  inventory: { title: "Inventory", description: "Browse and manage every product in your pharmacy catalogue." },
  medicine: { title: "Medicines", description: "Review medicine details, expiry dates, and prescription status." },
  cosmetic: { title: "Cosmetics", description: "Manage cosmetic products, discounts, and final prices." },
}

export function CatalogView({ products, mode, searchTerm, onSearchChange, onAddProduct, onOpenProduct, onEditProduct, onDeleteProduct }: CatalogViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<"all" | ProductCategory>(mode === "medicine" ? "medicine" : mode === "cosmetic" ? "cosmetic" : "all")
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")
  const [page, setPage] = useState(1)
  const [prescriptionFilter, setPrescriptionFilter] = useState(false)
  const copy = headingCopy[mode]

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const categoryMatches = categoryFilter === "all" || product.category === categoryFilter
      const modeMatches = mode === "inventory" || product.category === (mode === "medicine" ? "medicine" : "cosmetic")
      const prescriptionMatches = !prescriptionFilter || Boolean(product.prescriptionRequired)
      return categoryMatches && modeMatches && prescriptionMatches && matchesProduct(product, searchTerm)
    })
    return filtered.sort((a, b) => {
      const left = a[sortKey]
      const right = b[sortKey]
      const result = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left ?? "").localeCompare(String(right ?? ""), undefined, { sensitivity: "base" })
      return sortDirection === "asc" ? result : -result
    })
  }, [products, categoryFilter, mode, prescriptionFilter, searchTerm, sortKey, sortDirection])

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageProducts = filteredProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const hasFilters = Boolean(searchTerm.trim()) || categoryFilter !== (mode === "medicine" ? "medicine" : mode === "cosmetic" ? "cosmetic" : "all") || prescriptionFilter

  function setSort(nextKey: SortKey) {
    setPage(1)
    if (sortKey === nextKey) setSortDirection((direction) => direction === "asc" ? "desc" : "asc")
    else {
      setSortKey(nextKey)
      setSortDirection("asc")
    }
  }

  function clearFilters() {
    onSearchChange("")
    setCategoryFilter(mode === "medicine" ? "medicine" : mode === "cosmetic" ? "cosmetic" : "all")
    setPrescriptionFilter(false)
    setPage(1)
  }

  function setQuery(value: string) {
    onSearchChange(value)
    setPage(1)
  }

  return (
    <div className="page-stack">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">PRODUCT CATALOGUE</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{copy.title}</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
        </div>
        <Button onClick={() => onAddProduct(mode === "medicine" ? "medicine" : mode === "cosmetic" ? "cosmetic" : undefined)} className="h-10 gap-2 rounded-xl px-4">
          <Plus aria-hidden="true" className="size-4" /> Add product
        </Button>
      </div>

      <div className="catalog-toolbar flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-card md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search products by name or product ID</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchTerm} onChange={(event) => setQuery(event.target.value)} placeholder="Search by product name or ID..." className="h-10 rounded-xl border-border bg-background pl-10" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {mode === "inventory" && (
            <label className="flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm text-foreground">
              <SlidersHorizontal aria-hidden="true" className="size-4 text-muted-foreground" />
              <span className="sr-only">Filter by category</span>
              <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value as "all" | ProductCategory); setPage(1) }} className="max-w-32 bg-transparent pr-1 text-sm outline-none">
                <option value="all">All categories</option>
                <option value="medicine">Medicines</option>
                <option value="cosmetic">Cosmetics</option>
              </select>
            </label>
          )}
          {mode !== "cosmetic" && mode !== "medicine" && (
            <button type="button" aria-pressed={prescriptionFilter} onClick={() => { setPrescriptionFilter((value) => !value); setPage(1) }} className={`h-10 rounded-xl border px-3 text-sm transition-colors ${prescriptionFilter ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
              Prescription only
            </button>
          )}
          {hasFilters && <Button variant="ghost" onClick={clearFilters} className="h-10 gap-1.5 rounded-xl text-muted-foreground"><FilterX aria-hidden="true" className="size-4" />Clear</Button>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{filteredProducts.length}</span> {filteredProducts.length === 1 ? "product" : "products"} found</p>
        <p className="text-xs text-muted-foreground">Prices in Egyptian pounds (ج.م)</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        {pageProducts.length ? (
          <div className="overflow-x-auto">
            <table className="data-table w-full min-w-[1050px] text-left">
              <thead><tr>
                <SortableHeader label="Product ID" active={sortKey === "id"} direction={sortDirection} onClick={() => setSort("id")} />
                <SortableHeader label="Product name" active={sortKey === "name"} direction={sortDirection} onClick={() => setSort("name")} />
                <SortableHeader label="Category" active={sortKey === "category"} direction={sortDirection} onClick={() => setSort("category")} />
                <SortableHeader label="Price" active={sortKey === "price"} direction={sortDirection} onClick={() => setSort("price")} />
                <th>Discount</th><th>Final price</th><th>Prescription</th>
                <SortableHeader label="Expiry date" active={sortKey === "expiryDate"} direction={sortDirection} onClick={() => setSort("expiryDate")} />
                <th><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>
                {pageProducts.map((product) => <ProductRow key={product.id} product={product} onOpen={() => onOpenProduct(product)} onEdit={() => onEditProduct(product)} onDelete={() => onDeleteProduct(product)} />)}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><Search aria-hidden="true" className="size-5" /></span>
            <h3 className="mt-4 text-base font-semibold text-foreground">No products found</h3>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">Try another search or clear your filters to see more products.</p>
            <Button variant="outline" onClick={clearFilters} className="mt-4 rounded-xl">Clear filters</Button>
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span className="text-xs text-muted-foreground">Showing {filteredProducts.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filteredProducts.length)} of {filteredProducts.length}</span>
          <div className="flex items-center gap-2">
            <button aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft aria-hidden="true" className="size-4" /></button>
            <span className="min-w-16 text-center text-xs text-muted-foreground">Page {currentPage} of {pageCount}</span>
            <button aria-label="Next page" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight aria-hidden="true" className="size-4" /></button>
          </div>
        </div>
      </div>
    </div>
  )
}

function SortableHeader({ label, active, direction, onClick }: { label: string; active: boolean; direction: SortDirection; onClick: () => void }) {
  const Icon = active ? direction === "asc" ? ArrowUp : ArrowDown : ArrowDownUp
  return <th aria-sort={active ? direction === "asc" ? "ascending" : "descending" : "none"}>
    <button onClick={onClick} className="inline-flex items-center gap-1.5 whitespace-nowrap text-left transition-colors hover:text-primary">{label}<Icon aria-hidden="true" className="size-3.5" /></button>
  </th>
}

function ProductRow({ product, onOpen, onEdit, onDelete }: { product: Product; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  return <tr>
    <td><span className="font-mono text-xs text-muted-foreground">{product.id}</span></td>
    <td><button onClick={onOpen} className="text-left font-medium text-foreground transition-colors hover:text-primary">{product.name}<span className="mt-1 block text-xs font-normal text-muted-foreground">{[product.brand, product.productType].filter(Boolean).join(" · ") || "—"}</span></button></td>
    <td><CategoryPill category={product.category} /></td>
    <td className="font-mono text-sm text-foreground">{formatPrice(product.price)}</td>
    <td>{product.category === "cosmetic" && (product.discountPercent ?? 0) > 0 ? <span className="discount-pill">{product.discountPercent}% off</span> : <span className="text-sm text-muted-foreground">—</span>}</td>
    <td className="font-mono text-sm font-semibold text-foreground">{formatPrice(getFinalPrice(product))}</td>
    <td>{product.category === "medicine" ? product.prescriptionRequired ? <span className="prescription-pill"><i className="size-1.5 rounded-full bg-amber" />Required</span> : <span className="text-sm text-muted-foreground">Not required</span> : <span className="text-sm text-muted-foreground">—</span>}</td>
    <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDate(product.expiryDate)}</td>
    <td><div className="flex items-center gap-1"><Button variant="ghost" size="icon-sm" onClick={onOpen} aria-label={`View ${product.name} details`} className="rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary"><Eye aria-hidden="true" /></Button><Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${product.name}`} className="rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary"><Pencil aria-hidden="true" /></Button><Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label={`Delete ${product.name}`} className="rounded-lg text-muted-foreground hover:bg-amber-soft hover:text-amber"><Trash2 aria-hidden="true" /></Button></div></td>
  </tr>
}

function CategoryPill({ category }: { category: ProductCategory }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${category === "medicine" ? "bg-primary-soft text-primary" : "bg-muted text-foreground/75"}`}>
    <i className={`size-1.5 rounded-full ${category === "medicine" ? "bg-primary" : "bg-navy/60"}`} />{category === "medicine" ? "Medicine" : "Cosmetic"}
  </span>
}
