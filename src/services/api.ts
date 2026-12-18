import type {
  AuthResponse,
  CreateOrderPayload,
  Invoice,
  OrderResponse,
  PageResponse,
  Payment,
  Product,
  ProductFilter,
  ProductInventory,
  RegisterPayload,
  Wallet,
} from '../types/saga'

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(url, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Không thể kết nối Backend. Hãy bật Spring Boot services hoặc chuyển sang chế độ Demo.')
  }

  if (!response.ok) {
    let message = `HTTP ${response.status}`
    let fieldErrors: Record<string, string> = {}
    try {
      const data = await response.json()
      message = data.message || data.error || message
      if (data.fieldErrors && typeof data.fieldErrors === 'object') {
        fieldErrors = data.fieldErrors
      }
    } catch {
      // ignore non-JSON
    }
    throw new ApiError(response.status, message, fieldErrors)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const sagaApi = {
  register(payload: RegisterPayload) {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  login(username: string, password: string) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  },

  refresh(refreshToken: string) {
    return request<AuthResponse>('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    })
  },

  logout(refreshToken: string) {
    return request<void>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    })
  },

  searchProducts(filter: ProductFilter = {}) {
    const params = new URLSearchParams()
    if (filter.keyword?.trim()) params.set('keyword', filter.keyword.trim())
    if (filter.category?.trim()) params.set('category', filter.category.trim())
    if (filter.minPrice != null && !Number.isNaN(filter.minPrice)) params.set('minPrice', String(filter.minPrice))
    if (filter.maxPrice != null && !Number.isNaN(filter.maxPrice)) params.set('maxPrice', String(filter.maxPrice))
    if (filter.sortBy) params.set('sortBy', filter.sortBy)
    params.set('page', String(filter.page ?? 0))
    params.set('size', String(filter.size ?? 12))
    return request<PageResponse<Product>>(`/api/products?${params.toString()}`, { method: 'GET' })
  },

  getProductDetail(productCode: string) {
    return request<Product>(`/api/products/${encodeURIComponent(productCode)}`, { method: 'GET' })
  },

  getWallet(token: string) {
    return request<Wallet>('/api/payments/wallet', { method: 'GET' }, token)
  },

  topUpWallet(token: string, amount: number) {
    return request<Wallet>(
      '/api/payments/wallet/topup',
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      },
      token,
    )
  },

  getPaymentHistory(token: string, page = 0, size = 10) {
    return request<PageResponse<Payment>>(`/api/payments/history?page=${page}&size=${size}`, { method: 'GET' }, token)
  },

  getInventory(keyword = '', page = 0, size = 12) {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (keyword.trim()) params.set('keyword', keyword.trim())
    return request<PageResponse<ProductInventory>>(`/api/inventory?${params.toString()}`, { method: 'GET' })
  },

  getStocksByCodes(codes: string[]) {
    if (codes.length === 0) return Promise.resolve({} as Record<string, number>)
    const params = new URLSearchParams()
    codes.forEach((c) => params.append('codes', c))
    return request<Record<string, number>>(`/api/inventory/stocks?${params.toString()}`, { method: 'GET' })
  },

  restockInventory(token: string, productCode: string, quantity: number) {
    return request<ProductInventory>(
      '/api/inventory/restock',
      {
        method: 'POST',
        body: JSON.stringify({ productCode, quantity }),
      },
      token,
    )
  },

  getMyInvoices(token: string, page = 0, size = 10) {
    return request<PageResponse<Invoice>>(`/api/invoices?page=${page}&size=${size}`, { method: 'GET' }, token)
  },

  createOrder(token: string, payload: CreateOrderPayload) {
    return request<OrderResponse>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    )
  },

  getMyOrders(token: string, page = 0, size = 10) {
    return request<PageResponse<OrderResponse>>(`/api/orders?page=${page}&size=${size}`, { method: 'GET' }, token)
  },

  getOrderById(token: string, orderId: string) {
    return request<OrderResponse>(`/api/orders/${orderId}`, { method: 'GET' }, token)
  },
}
