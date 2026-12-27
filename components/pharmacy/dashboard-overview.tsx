"use client"

import { useMemo } from "react"
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgePlus,
  Box,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  formatDate,
  formatPrice,
  getFinalPrice,
  type Product,
  type ProductCategory,
} from "@/lib/pharmacy-data"

type DashboardProps = {
  products: Product[]
  onNavigate: (view: "inventory" | "search") => void
  onAddProduct: (category?: ProductCategory) => void
  onOpenProduct: (product: Product) => void
}

const categoryChartConfig = {
  medicines: { label: "Medicines", color: "var(--chart-1)" },
  cosmetics: { label: "Cosmetics", color: "var(--chart-2)" },
} satisfies ChartConfig

const priceChartConfig = {
  products: { label: "Products", color: "var(--chart-1)" },
} satisfies ChartConfig

function SummaryCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
}: {
  label: string
  value: number
  detail: string
  icon: typeof Box
  tone?: "primary" | "amber"
}) {
  return (
    <Card className="summary-card group rounded-2xl border-0 bg-card p-5 shadow-card transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-foreground">{value.toLocaleString()}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{detail}</p>
        </div>
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone === "amber" ? "bg-amber-soft text-amber" : "bg-primary-soft text-primary"}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
    </Card>
  )
}

export function DashboardOverview({ products, onNavigate, onAddProduct, onOpenProduct }: DashboardProps) {
  const medicines = products.filter((product) => product.category === "medicine")
  const cosmetics = products.filter((product) => product.category === "cosmetic")
  const prescriptionCount = medicines.filter((product) => product.prescriptionRequired).length

  const categoryData = [
    { key: "medicines", name: "Medicines", value: medicines.length },
    { key: "cosmetics", name: "Cosmetics", value: cosmetics.length },
  ]
  const priceBands = useMemo(() => {
    const bands = [
      { range: "Under 100", min: 0, max: 100 },
      { range: "100–499", min: 100, max: 500 },
      { range: "500–999", min: 500, max: 1000 },
      { range: "1,000+", min: 1000, max: Number.POSITIVE_INFINITY },
    ]
    return bands.map(({ range, min, max }) => ({
      range,
      products: products.filter((product) => product.price >= min && product.price < max).length,
    }))
  }, [products])

  const recentProducts = [...products]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)

  return (
    <div className="page-stack">
      <section className="welcome-banner flex flex-col gap-6 overflow-hidden rounded-3xl bg-primary px-6 py-7 text-primary-foreground md:flex-row md:items-center md:justify-between md:px-8 md:py-8">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white/95">
            <Sparkles aria-hidden="true" className="size-3.5" />
            Your pharmacy, at a glance
          </div>
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-white md:text-3xl">A clearer view of your catalog.</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 md:text-base">Keep medicines and cosmetics organized, find product details quickly, and maintain a tidy product catalogue.</p>
        </div>
        <Button onClick={() => onAddProduct()} className="h-10 w-fit shrink-0 gap-2 rounded-xl bg-white px-4 font-semibold text-primary shadow-sm hover:bg-white/90">
          <Plus aria-hidden="true" className="size-4" /> Add product
        </Button>
      </section>

      <section aria-label="Catalog summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total products" value={products.length} detail="Items in your product catalogue" icon={Box} />
        <SummaryCard label="Medicines" value={medicines.length} detail="Medicine products recorded" icon={FlaskConical} />
        <SummaryCard label="Cosmetics" value={cosmetics.length} detail="Cosmetic products recorded" icon={Sparkles} />
        <SummaryCard label="Prescription required" value={prescriptionCount} detail="Medicines marked as prescription-only" icon={ShieldCheck} tone="amber" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1.25fr_0.9fr]">
        <Card className="rounded-2xl border-0 bg-card p-5 shadow-card md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Catalog mix</h3>
              <p className="mt-1 text-sm text-muted-foreground">Products by category</p>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary"><ClipboardList aria-hidden="true" className="size-4" /></span>
          </div>
          {products.length ? (
            <div className="mt-3 flex flex-col items-center gap-1">
              <ChartContainer config={categoryChartConfig} className="h-[190px] w-full max-w-[230px]">
                <PieChart accessibilityLayer>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={59} outerRadius={84} paddingAngle={3} strokeWidth={0} isAnimationActive={false}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.key} fill={`var(--color-${entry.key})`} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2">
                {categoryData.map((entry) => (
                  <div key={entry.key} className="flex items-center gap-2 text-xs text-muted-foreground"><i className={`size-2.5 rounded-full ${entry.key === "medicines" ? "bg-primary" : "bg-navy"}`} />{entry.name}<span className="font-mono font-semibold text-foreground">{entry.value}</span></div>
                ))}
              </div>
              <p className="w-full border-t border-border pt-2 text-center text-xs text-muted-foreground">{products.length} total products</p>
            </div>
          ) : <ChartEmpty />}
        </Card>

        <Card className="rounded-2xl border-0 bg-card p-5 shadow-card md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Price range overview</h3>
              <p className="mt-1 text-sm text-muted-foreground">Number of products by listed price</p>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-amber-soft text-amber"><ArrowUpRight aria-hidden="true" className="size-4" /></span>
          </div>
          {products.length ? (
            <ChartContainer config={priceChartConfig} className="mt-5 h-[190px] w-full">
              <BarChart accessibilityLayer data={priceBands} margin={{ top: 6, right: 2, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="range" tickLine={false} axisLine={false} tickMargin={9} tick={{ fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Bar dataKey="products" fill="var(--color-products)" radius={[6, 6, 0, 0]} maxBarSize={34} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>
          ) : <ChartEmpty />}
          <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><ArrowDownRight aria-hidden="true" className="size-3.5 text-primary" />Based on listed unit prices only</p>
        </Card>

        <Card className="rounded-2xl border-0 bg-card p-5 shadow-card md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Quick actions</h3>
              <p className="mt-1 text-sm text-muted-foreground">Jump into a task</p>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary"><BadgePlus aria-hidden="true" className="size-4" /></span>
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            <QuickAction icon={Plus} label="Add a medicine" onClick={() => onAddProduct("medicine")} />
            <QuickAction icon={Plus} label="Add a cosmetic" onClick={() => onAddProduct("cosmetic")} />
            <QuickAction icon={ClipboardList} label="Browse inventory" onClick={() => onNavigate("inventory")} />
            <QuickAction icon={Search} label="Search products" onClick={() => onNavigate("search")} />
          </div>
        </Card>
      </section>

      <Card className="overflow-hidden rounded-2xl border-0 bg-card shadow-card">
        <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between md:px-6 md:pt-6">
          <div>
            <h3 className="text-base font-semibold text-foreground">Recently added</h3>
            <p className="mt-1 text-sm text-muted-foreground">The latest products in your catalogue</p>
          </div>
          <Button variant="ghost" onClick={() => onNavigate("inventory")} className="w-fit gap-2 rounded-lg text-primary hover:bg-primary-soft hover:text-primary">
            View inventory <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
        {recentProducts.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table w-full min-w-[680px] text-left">
              <thead><tr><th>Product</th><th>Product ID</th><th>Category</th><th>Final price</th><th>Expiry date</th><th><span className="sr-only">Open details</span></th></tr></thead>
              <tbody>
                {recentProducts.map((product) => (
                  <tr key={product.id}>
                    <td><button onClick={() => onOpenProduct(product)} className="text-left font-medium text-foreground transition-colors hover:text-primary">{product.name}</button><span className="mt-1 block text-xs text-muted-foreground">{product.brand ?? "—"}</span></td>
                    <td><span className="font-mono text-xs text-muted-foreground">{product.id}</span></td>
                    <td><CategoryPill category={product.category} /></td>
                    <td className="font-mono text-sm font-medium text-foreground">{formatPrice(getFinalPrice(product))}</td>
                    <td className="text-sm text-muted-foreground">{formatDate(product.expiryDate)}</td>
                    <td><button aria-label={`View ${product.name} details`} onClick={() => onOpenProduct(product)} className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"><ArrowRight aria-hidden="true" className="size-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="px-6 py-12 text-center text-sm text-muted-foreground">Your catalogue is empty. Add a product to get started.</div>}
        <div className="flex items-center gap-2 border-t border-border px-5 py-3.5 text-xs text-muted-foreground md:px-6"><CalendarDays aria-hidden="true" className="size-3.5" /> Product dates and prices reflect the saved catalogue.</div>
      </Card>
    </div>
  )
}

function QuickAction({ icon: Icon, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) {
  return <button onClick={onClick} className="quick-action group flex w-full items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 text-left transition-all hover:border-primary/30 hover:bg-primary-soft">
    <span className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-lg bg-muted text-primary transition-colors group-hover:bg-white"><Icon aria-hidden="true" className="size-4" /></span><span className="text-sm font-medium text-foreground">{label}</span></span>
    <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
  </button>
}

function CategoryPill({ category }: { category: ProductCategory }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${category === "medicine" ? "bg-primary-soft text-primary" : "bg-muted text-foreground/75"}`}>
    <i className={`size-1.5 rounded-full ${category === "medicine" ? "bg-primary" : "bg-navy/60"}`} />{category === "medicine" ? "Medicine" : "Cosmetic"}
  </span>
}

function ChartEmpty() {
  return <div className="mt-4 grid h-[190px] place-items-center rounded-xl bg-muted/50 text-sm text-muted-foreground">Add products to see the catalog breakdown.</div>
}
