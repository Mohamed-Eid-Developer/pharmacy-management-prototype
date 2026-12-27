"use client"

import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react"
import { CalendarDays, Check, CircleAlert, Pencil, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  formatDate,
  formatPrice,
  getFinalPrice,
  type Product,
  type ProductCategory,
} from "@/lib/pharmacy-data"

type AddProductDialogProps = {
  open: boolean
  initialCategory?: ProductCategory
  initialProduct?: Product
  products: Product[]
  onClose: () => void
  onSave: (product: Product, previousId?: string) => string | null
}

export function AddProductDialog({ open, initialCategory, initialProduct, products, onClose, onSave }: AddProductDialogProps) {
  const [category, setCategory] = useState<ProductCategory>(initialProduct?.category ?? initialCategory ?? "medicine")
  const [name, setName] = useState("")
  const [id, setId] = useState("")
  const [price, setPrice] = useState("")
  const [expiryDate, setExpiryDate] = useState("")
  const [prescriptionRequired, setPrescriptionRequired] = useState(false)
  const [discountPercent, setDiscountPercent] = useState("10")
  const [error, setError] = useState("")

  useEffect(() => {
    if (!open) return
    setCategory(initialProduct?.category ?? initialCategory ?? "medicine")
    setName(initialProduct?.name ?? "")
    setId(initialProduct?.id ?? "")
    setPrice(initialProduct ? String(initialProduct.price) : "")
    setExpiryDate(initialProduct?.expiryDate ?? "")
    setPrescriptionRequired(Boolean(initialProduct?.prescriptionRequired))
    setDiscountPercent(String(initialProduct?.discountPercent ?? 10))
    setError("")
  }, [open, initialCategory, initialProduct])

  if (!open) return null

  function resetAndClose() {
    setName("")
    setId("")
    setPrice("")
    setExpiryDate("")
    setPrescriptionRequired(false)
    setDiscountPercent("10")
    setError("")
    setCategory(initialCategory ?? "medicine")
    onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedPrice = Number(price)
    const parsedDiscount = Number(discountPercent)
    if (!name.trim() || !id.trim() || !expiryDate) {
      setError("Complete all required fields to continue.")
      return
    }
    if (!isValidExpiryDate(expiryDate)) {
      setError("Enter a valid expiry date using YYYY-MM-DD.")
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a price greater than zero.")
      return
    }
    if (category === "cosmetic" && (!Number.isFinite(parsedDiscount) || parsedDiscount < 0 || parsedDiscount > 100)) {
      setError("Discount must be between 0% and 100%.")
      return
    }
    if (products.some((product) => product.id.toLowerCase() === id.trim().toLowerCase() && product.id.toLowerCase() !== initialProduct?.id.toLowerCase())) {
      setError("That product ID is already in use. Enter a unique ID.")
      return
    }
    const product: Product = {
      id: id.trim(),
      name: name.trim(),
      category,
      price: parsedPrice,
      expiryDate,
      createdAt: initialProduct?.createdAt ?? new Date().toISOString(),
      brand: initialProduct?.brand,
      productType: initialProduct?.productType,
      ...(category === "medicine" ? { prescriptionRequired } : { discountPercent: parsedDiscount }),
    }
    const failure = onSave(product, initialProduct?.id)
    if (failure) {
      setError(failure)
      return
    }
    resetAndClose()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") resetAndClose()
    trapDialogTab(event)
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) resetAndClose() }} onKeyDown={handleKeyDown}>
    <section role="dialog" aria-modal="true" aria-labelledby="add-product-title" className="modal-panel w-full max-w-xl rounded-2xl bg-card shadow-modal">
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
        <div>
          <p className="eyebrow">CATALOGUE ENTRY</p>
          <h2 id="add-product-title" className="mt-1 text-xl font-semibold tracking-tight text-foreground">{initialProduct ? "Edit product" : "Add a product"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{initialProduct ? "Update this entry in your local catalogue." : "Enter the product details to add it to your local catalogue."}</p>
        </div>
        <button type="button" aria-label="Close add product form" onClick={resetAndClose} className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><X aria-hidden="true" className="size-4" /></button>
      </div>
      <form onSubmit={handleSubmit} className="flex max-h-[calc(100dvh-150px)] flex-col">
        <div className="overflow-y-auto px-5 py-5 sm:px-7">
          <fieldset>
            <legend className="mb-2.5 text-sm font-medium text-foreground">Product category <span className="text-amber">*</span></legend>
            <div className="grid grid-cols-2 gap-3">
              <CategoryChoice selected={category === "medicine"} title="Medicine" description="Prescription and expiry details" onClick={() => { setCategory("medicine"); setError("") }} />
              <CategoryChoice selected={category === "cosmetic"} title="Cosmetic" description="Discount and expiry details" onClick={() => { setCategory("cosmetic"); setError("") }} />
            </div>
          </fieldset>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <FormField label="Product name" required fieldId="product-name">
              <Input id="product-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Daily Protect SPF 50" maxLength={100} required className="form-control h-10 rounded-xl" />
            </FormField>
            <FormField label="Product ID" required fieldId="product-id">
              <Input id="product-id" value={id} onChange={(event) => setId(event.target.value)} placeholder="e.g. COS-2004" maxLength={40} required className="form-control h-10 rounded-xl font-mono" />
            </FormField>
            <FormField label="Price (ج.م)" required fieldId="product-price">
              <Input id="product-price" type="number" min="0.01" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" required className="form-control h-10 rounded-xl" />
            </FormField>
            <FormField label="Expiry date" required hint="Use YYYY-MM-DD, for example 2028-12-31." fieldId="product-expiry">
              <Input id="product-expiry" type="text" inputMode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" maxLength={10} value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} placeholder="YYYY-MM-DD" required className="form-control h-10 rounded-xl" />
            </FormField>
            {category === "medicine" ? (
              <FormField label="Prescription required" hint="Mark only when the package requires a prescription." className="sm:col-span-2">
                <label className="flex h-11 cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-3.5">
                  <span className="text-sm text-foreground">Requires a prescription</span>
                  <input id="prescription-required" type="checkbox" checked={prescriptionRequired} onChange={(event) => setPrescriptionRequired(event.target.checked)} className="peer sr-only" />
                  <span aria-hidden="true" className={`relative h-6 w-11 rounded-full transition-colors ${prescriptionRequired ? "bg-primary" : "bg-foreground/20"}`}><i className={`absolute top-1 size-4 rounded-full bg-white transition-transform ${prescriptionRequired ? "translate-x-6" : "translate-x-1"}`} /></span>
                </label>
              </FormField>
            ) : (
              <FormField label="Discount percentage" required hint="Enter a value from 0 to 100." fieldId="product-discount" className="sm:col-span-2">
                <div className="relative">
                  <Input id="product-discount" type="number" min="0" max="100" step="0.1" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} required className="form-control h-10 rounded-xl pr-10" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                </div>
              </FormField>
            )}
          </div>
          {category === "cosmetic" && Number.isFinite(Number(price)) && Number(price) > 0 && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-primary-soft px-4 py-3">
              <span className="text-sm text-foreground">Preview final price</span>
              <span className="font-mono text-sm font-semibold text-primary">{formatPrice(Number(price) * (1 - (Number(discountPercent) || 0) / 100))}</span>
            </div>
          )}
          {error && <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-amber-soft px-3.5 py-3 text-sm text-amber"><CircleAlert aria-hidden="true" className="size-4 shrink-0" />{error}</p>}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <Button type="button" variant="outline" onClick={resetAndClose} className="h-10 rounded-xl px-4">Cancel</Button>
          <Button type="submit" className="h-10 gap-2 rounded-xl px-4"><Check aria-hidden="true" className="size-4" />{initialProduct ? "Save changes" : "Save product"}</Button>
        </div>
      </form>
    </section>
  </div>
}

function CategoryChoice({ selected, title, description, onClick }: { selected: boolean; title: string; description: string; onClick: () => void }) {
  return     <button type="button" aria-pressed={selected} onClick={onClick} className={`rounded-xl border p-3 text-left transition-colors ${selected ? "border-primary bg-primary-soft" : "border-border bg-background hover:border-primary/30"}`}>
    <span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-foreground">{title}</span><span className={`grid size-4 place-items-center rounded-full border ${selected ? "border-primary bg-primary text-white" : "border-border"}`}>{selected && <Check aria-hidden="true" className="size-3" />}</span></span>
    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
  </button>
}

function FormField({ label, required, hint, fieldId, className = "", children }: { label: string; required?: boolean; hint?: string; fieldId?: string; className?: string; children: React.ReactNode }) {
  return <div className={className}>
    {fieldId ? <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-foreground">{label}{required && <span className="ml-1 text-amber">*</span>}</label> : <p className="mb-1.5 block text-sm font-medium text-foreground">{label}{required && <span className="ml-1 text-amber">*</span>}</p>}
    {children}
    {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
  </div>
}

export function ProductDetailsDialog({ product, onClose, onEdit, onDelete }: { product: Product | null; onClose: () => void; onEdit: (product: Product) => void; onDelete: (product: Product) => void }) {
  if (!product) return null
  const finalPrice = getFinalPrice(product)
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }} onKeyDown={(event) => { if (event.key === "Escape") onClose(); trapDialogTab(event) }}>
    <section role="dialog" aria-modal="true" aria-labelledby="product-detail-title" className="modal-panel w-full max-w-lg rounded-2xl bg-card shadow-modal">
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
        <div>
          <p className="eyebrow">PRODUCT DETAILS</p>
          <h2 id="product-detail-title" className="mt-1 text-xl font-semibold tracking-tight text-foreground">{product.name}</h2>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{product.id}</p>
        </div>
        <button type="button" autoFocus aria-label="Close product details" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><X aria-hidden="true" className="size-4" /></button>
      </div>
      <div className="px-5 py-5 sm:px-7">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${product.category === "medicine" ? "bg-primary-soft text-primary" : "bg-muted text-foreground/75"}`}>{product.category === "medicine" ? "Medicine" : "Cosmetic"}</span>
          {product.brand && <span className="text-sm text-muted-foreground">{product.brand}{product.productType ? ` · ${product.productType}` : ""}</span>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <DetailValue label="Original price" value={formatPrice(product.price)} />
          <DetailValue label="Final price" value={formatPrice(finalPrice)} emphasized />
          <DetailValue label="Expiry date" value={formatDate(product.expiryDate)} icon={<CalendarDays aria-hidden="true" className="size-3.5" />} />
          {product.category === "medicine" ? <DetailValue label="Prescription" value={product.prescriptionRequired ? "Required" : "Not required"} warning={product.prescriptionRequired} /> : <DetailValue label="Discount" value={`${product.discountPercent ?? 0}%`} />}
        </div>
        <p className="mt-5 rounded-xl bg-muted/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">Product information only. This catalogue does not provide medical advice or determine whether a medicine is suitable for a patient.</p>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:justify-between sm:px-7"><Button variant="outline" onClick={() => onDelete(product)} className="h-10 gap-2 rounded-xl border-amber/30 text-amber hover:bg-amber-soft hover:text-amber"><Trash2 aria-hidden="true" className="size-4" />Remove product</Button><div className="flex gap-2"><Button variant="outline" onClick={onClose} className="h-10 rounded-xl px-4">Close</Button><Button onClick={() => onEdit(product)} className="h-10 gap-2 rounded-xl px-4"><Pencil aria-hidden="true" className="size-4" />Edit product</Button></div></div>
    </section>
  </div>
}

function isValidExpiryDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function trapDialogTab(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Tab") return
  const dialog = event.currentTarget.querySelector<HTMLElement>("[role='dialog']")
  if (!dialog) return
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])"))
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function DetailValue({ label, value, emphasized, warning, icon }: { label: string; value: string; emphasized?: boolean; warning?: boolean; icon?: React.ReactNode }) {
  return <div className="rounded-xl border border-border bg-background px-3.5 py-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${emphasized ? "font-mono text-primary" : warning ? "text-amber" : "text-foreground"}`}>{icon}{value}</p>
  </div>
}
