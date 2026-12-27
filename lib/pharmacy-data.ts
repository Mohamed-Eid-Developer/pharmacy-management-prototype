export type ProductCategory = "medicine" | "cosmetic"

export type Product = {
  id: string
  name: string
  category: ProductCategory
  price: number
  expiryDate: string
  createdAt: string
  brand?: string
  productType?: string
  prescriptionRequired?: boolean
  discountPercent?: number
}

const sampleCreatedAt = (daysAgo: number) => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "MED-1001",
    name: "Panadol Extra",
    category: "medicine",
    price: 74.5,
    expiryDate: "2028-05-31",
    createdAt: sampleCreatedAt(1),
    brand: "Panadol",
    productType: "Pain relief",
    prescriptionRequired: false,
  },
  {
    id: "MED-1002",
    name: "Augmentin 1g",
    category: "medicine",
    price: 126,
    expiryDate: "2027-11-30",
    createdAt: sampleCreatedAt(3),
    brand: "Augmentin",
    productType: "Antibiotic",
    prescriptionRequired: true,
  },
  {
    id: "COS-2001",
    name: "Mineral 89 Hyaluronic Serum",
    category: "cosmetic",
    price: 860,
    expiryDate: "2028-02-28",
    createdAt: sampleCreatedAt(4),
    brand: "Vichy",
    productType: "Skincare",
    discountPercent: 10,
  },
  {
    id: "MED-1003",
    name: "Brofen 400mg",
    category: "medicine",
    price: 42,
    expiryDate: "2027-08-31",
    createdAt: sampleCreatedAt(7),
    brand: "Brofen",
    productType: "Pain relief",
    prescriptionRequired: false,
  },
  {
    id: "COS-2002",
    name: "Daily Protect Sunscreen SPF 50",
    category: "cosmetic",
    price: 580,
    expiryDate: "2027-12-31",
    createdAt: sampleCreatedAt(10),
    brand: "Vichy",
    productType: "Suncare",
    discountPercent: 15,
  },
  {
    id: "COS-2003",
    name: "Volume Mascara",
    category: "cosmetic",
    price: 345,
    expiryDate: "2028-06-30",
    createdAt: sampleCreatedAt(13),
    brand: "Maybelline",
    productType: "Makeup",
    discountPercent: 20,
  },
]

export function getFinalPrice(product: Product) {
  if (product.category === "cosmetic") {
    return product.price * (1 - (product.discountPercent ?? 0) / 100)
  }
  return product.price
}

export function formatPrice(value: number) {
  return `${new Intl.NumberFormat("en-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} ج.م`
}

export function formatDate(value: string) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

export function getDaysUntilExpiry(expiryDate: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const expiry = new Date(`${expiryDate}T00:00:00`)
  return Math.ceil((expiry.getTime() - today.getTime()) / 86_400_000)
}

export function matchesProduct(product: Product, search: string) {
  const query = search.trim().toLocaleLowerCase()
  if (!query) return true
  return [product.name, product.id, product.brand, product.productType, product.category]
    .filter(Boolean)
    .some((value) => value!.toLocaleLowerCase().includes(query))
}
