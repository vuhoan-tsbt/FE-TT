export type AppMode = 'live' | 'demo'

export interface AuthResponse {
  userId: number
  username: string
  email?: string
  fullName?: string
  roles: string[]
  accessToken: string
  refreshToken: string
  tokenType: string
}

export interface RegisterPayload {
  username: string
  email: string
  fullName: string
  password: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface ProductImage {
  id?: number
  imageUrl: string
  caption?: string
  displayOrder: number
  primaryImage: boolean
}

export interface Product {
  productCode: string
  name: string
  category: 'PHONE' | 'WATCH' | 'HEADPHONE' | 'MOUSE' | 'LAPTOP' | string
  price: number
  description: string
  specs: string
  badge: string
  releaseDate?: string
  images?: ProductImage[]
}

export interface ProductFilter {
  keyword?: string
  category?: string
  minPrice?: number | null
  maxPrice?: number | null
  sortBy?: string
  page?: number
  size?: number
}

export interface Wallet {
  userId: number
  balance: number
  updatedAt: string
}

export type PaymentStatus = 'COMPLETED' | 'FAILED' | 'REFUNDED'

export interface Payment {
  id: number
  orderId: string
  userId: number
  amount: number
  bankCode?: string
  bankAccountNumber?: string
  accountHolderName?: string
  transactionRef?: string | null
  status: PaymentStatus
  reason: string | null
  createdAt: string
  updatedAt: string
}

export type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED'

export interface OrderResponse {
  orderId: string
  userId: number
  username: string
  productCode: string
  productName?: string
  quantity: number
  unitPrice?: number
  totalAmount: number
  bankCode?: string
  bankAccountNumber?: string
  accountHolderName?: string
  paymentStatus?: string
  paymentTransactionRef?: string | null
  invoiceNumber?: string | null
  status: OrderStatus
  failureReason: string | null
  createdAt: string
  updatedAt: string
}

export interface ProductInventory {
  productCode: string
  productName: string
  availableStock: number
  updatedAt: string
}

export type InvoiceStatus = 'ISSUED' | 'VOIDED'

export interface Invoice {
  id: number
  invoiceNumber: string
  orderId: string
  userId: number
  username: string
  productCode: string
  productName: string
  quantity: number
  unitPrice: number
  totalAmount: number
  bankCode?: string
  bankAccountNumber?: string
  paymentTransactionRef?: string | null
  status: InvoiceStatus
  note: string | null
  issuedAt: string
}

export interface CreateOrderPayload {
  productCode: string
  quantity: number
  bankCode: string
  bankAccountNumber: string
  accountHolderName: string
}

export type SagaStepState = 'idle' | 'active' | 'success' | 'failed' | 'compensated'

export interface SagaStep {
  id: 'order' | 'payment' | 'inventory' | 'finalize'
  title: string
  topic: string
  detail: string
  state: SagaStepState
}

export interface DecodedJwtPayload {
  sub?: string
  userId?: number
  roles?: string[]
  tokenType?: string
  iat?: number
  exp?: number
}

export interface ToastMessage {
  id: number
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}
