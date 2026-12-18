import { computed, reactive, ref } from 'vue'
import { ApiError, sagaApi } from '../services/api'
import { createDemoJwt, decodeJwt } from '../services/jwt'
import {
  createInitialDemoInventoryList,
  DEMO_CATALOG_PRODUCTS,
  getDiscountPercent,
  getProductMeta,
} from '../data/catalogMeta'
import type {
  AppMode,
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
  SagaStep,
  ToastMessage,
  Wallet,
} from '../types/saga'

const STORAGE_AUTH_KEY = 'sagapay_auth_v1'
const STORAGE_MODE_KEY = 'sagapay_mode_v1'

function emptyPage<T>(size: number): PageResponse<T> {
  return { content: [], page: 0, size, totalElements: 0, totalPages: 0, first: true, last: true }
}

function paginateLocal<T>(items: T[], page: number, size: number): PageResponse<T> {
  const safeSize = Math.max(1, size)
  const totalElements = items.length
  const totalPages = Math.ceil(totalElements / safeSize)
  const safePage = totalPages === 0 ? 0 : Math.min(Math.max(0, page), totalPages - 1)
  const start = safePage * safeSize
  return {
    content: items.slice(start, start + safeSize),
    page: safePage,
    size: safeSize,
    totalElements,
    totalPages,
    first: safePage === 0,
    last: totalPages <= 1 || safePage >= totalPages - 1,
  }
}

function initialSagaSteps(): SagaStep[] {
  return [
    { id: 'order', title: '1. Order + Outbox', topic: 'order-events', detail: 'Chờ đặt hàng & đẩy Outbox sang Kafka', state: 'idle' },
    { id: 'payment', title: '2. Payment STK + Callback', topic: 'payment-events', detail: 'Chuyển thanh toán qua STK & callback về Order', state: 'idle' },
    { id: 'inventory', title: '3. Inventory + Hóa đơn', topic: 'inventory-events', detail: 'Trừ tồn kho & xuất hóa đơn điện tử', state: 'idle' },
    { id: 'finalize', title: '4. Kết quả Saga', topic: 'order-service-group', detail: 'Hoàn tất đơn hoặc Refund hoàn tiền', state: 'idle' },
  ]
}

function isDemoToken(token?: string | null): boolean {
  return Boolean(token && token.endsWith('.demo-signature-hs256'))
}

function loadSavedAuth(currentMode: AppMode): AuthResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthResponse
    if (currentMode === 'live' && isDemoToken(parsed.accessToken)) {
      localStorage.removeItem(STORAGE_AUTH_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function useSagaApp() {
  const initialMode = (localStorage.getItem(STORAGE_MODE_KEY) as AppMode) || 'demo'
  const mode = ref<AppMode>(initialMode)
  const auth = ref<AuthResponse | null>(loadSavedAuth(initialMode))

  // Paginated collections
  const productPage = ref<PageResponse<Product>>(emptyPage(12))
  const orderPage = ref<PageResponse<OrderResponse>>(emptyPage(10))
  const invoicePage = ref<PageResponse<Invoice>>(emptyPage(10))
  const inventoryPage = ref<PageResponse<ProductInventory>>(emptyPage(12))
  const paymentPage = ref<PageResponse<Payment>>(emptyPage(10))

  const wallet = ref<Wallet | null>(null)
  const stockMap = ref<Record<string, number>>({})
  const sagaSteps = ref<SagaStep[]>(initialSagaSteps())
  const activeOrderId = ref<string | null>(null)
  const authFieldErrors = ref<Record<string, string>>({})

  const loading = reactive({
    auth: false,
    dashboard: false,
    products: false,
    checkout: false,
    topup: false,
    restock: false,
  })
  const toasts = ref<ToastMessage[]>([])

  // Local Demo datasets (500 products & 500 inventory items)
  let demoPaymentSeq = 1
  let demoInvoiceSeq = 1
  const demoWallet = ref<Wallet>({ userId: 1, balance: 5000, updatedAt: new Date().toISOString() })
  const demoPayments = ref<Payment[]>([])
  const demoOrders = ref<OrderResponse[]>([])
  const demoInvoices = ref<Invoice[]>([])
  const demoInventory = ref<ProductInventory[]>(createInitialDemoInventoryList())

  // Remember latest filters/pages so refresh keeps position
  let lastProductFilter: ProductFilter = { page: 0, size: 12, sortBy: 'newest' }
  let lastInventoryQuery = { keyword: '', page: 0, size: 12 }
  let pendingRefreshPromise: Promise<string> | null = null

  async function refreshAccessTokenSilently(): Promise<string> {
    if (pendingRefreshPromise) {
      return pendingRefreshPromise
    }
    if (!auth.value?.refreshToken) {
      throw new ApiError(401, 'Phiên đăng nhập đã hết hạn')
    }
    const currentRefresh = auth.value.refreshToken
    pendingRefreshPromise = sagaApi
      .refresh(currentRefresh)
      .then((refreshed) => {
        persistAuth(refreshed)
        return refreshed.accessToken
      })
      .catch((err) => {
        persistAuth(null)
        wallet.value = null
        orderPage.value = emptyPage(10)
        invoicePage.value = emptyPage(10)
        paymentPage.value = emptyPage(10)
        pushToast('warning', 'Phiên đăng nhập đã hết hạn', 'Vui lòng đăng nhập lại để tiếp tục.')
        throw err
      })
      .finally(() => {
        pendingRefreshPromise = null
      })

    return pendingRefreshPromise
  }

  /**
   * Automatically refreshes expired Access Token (HTTP 401) using Refresh Token Rotation
   * and retries the failed request seamlessly once.
   */
  async function withAutoRefresh<T>(action: (token: string) => Promise<T>): Promise<T> {
    if (!auth.value?.accessToken) {
      throw new ApiError(401, 'Chưa đăng nhập')
    }
    try {
      return await action(auth.value.accessToken)
    } catch (err) {
      if (mode.value === 'live' && err instanceof ApiError && err.status === 401 && auth.value?.refreshToken) {
        const newToken = await refreshAccessTokenSilently()
        return await action(newToken)
      }
      throw err
    }
  }

  const isAuthenticated = computed(() => Boolean(auth.value?.accessToken))
  const decodedAccessJwt = computed(() => decodeJwt(auth.value?.accessToken ?? null))

  // Convenience computed arrays for template compatibility
  const products = computed(() => productPage.value.content)
  const orders = computed(() => orderPage.value.content)
  const invoices = computed(() => invoicePage.value.content)
  const inventory = computed(() => inventoryPage.value.content)
  const payments = computed(() => paymentPage.value.content)

  function pushToast(type: ToastMessage['type'], title: string, description?: string) {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    toasts.value.unshift({ id, type, title, description })
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, 4500)
  }

  function persistAuth(data: AuthResponse | null) {
    auth.value = data
    if (data) {
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(data))
    } else {
      localStorage.removeItem(STORAGE_AUTH_KEY)
    }
  }

  function syncDemoStocks(codes: string[]) {
    const next: Record<string, number> = { ...stockMap.value }
    for (const c of codes) {
      const found = demoInventory.value.find((i) => i.productCode === c)
      if (found) next[c] = found.availableStock
    }
    stockMap.value = next
  }

  function syncAllDemoPages() {
    wallet.value = { ...demoWallet.value }
    orderPage.value = paginateLocal(demoOrders.value, orderPage.value.page, orderPage.value.size)
    invoicePage.value = paginateLocal(demoInvoices.value, invoicePage.value.page, invoicePage.value.size)
    paymentPage.value = paginateLocal(demoPayments.value, paymentPage.value.page, paymentPage.value.size)
    void loadProducts(lastProductFilter)
    void loadInventory(lastInventoryQuery.keyword, lastInventoryQuery.page, lastInventoryQuery.size)
  }

  function setMode(nextMode: AppMode) {
    mode.value = nextMode
    localStorage.setItem(STORAGE_MODE_KEY, nextMode)
    sagaSteps.value = initialSagaSteps()
    activeOrderId.value = null
    authFieldErrors.value = {}
    if (nextMode === 'demo') {
      if (!auth.value) {
        persistAuth({
          userId: 1,
          username: 'alice_demo',
          email: 'alice@example.com',
          fullName: 'Nguyễn Minh An',
          roles: ['ROLE_USER'],
          accessToken: createDemoJwt(1, 'alice_demo', 'ACCESS'),
          refreshToken: createDemoJwt(1, 'alice_demo', 'REFRESH'),
          tokenType: 'Bearer',
        })
      }
      syncAllDemoPages()
      pushToast('info', 'Đã bật chế độ Demo Simulator', '500 sản phẩm chia đều 5 danh mục kèm phân trang & Saga.')
    } else {
      if (isDemoToken(auth.value?.accessToken)) {
        persistAuth(null)
        wallet.value = null
        orderPage.value = emptyPage(10)
        invoicePage.value = emptyPage(10)
        paymentPage.value = emptyPage(10)
        pushToast('warning', 'Đã chuyển sang Live Backend Mode', 'Hãy đăng ký hoặc đăng nhập để lấy JWT thật từ auth-service (8081).')
        return
      }
      pushToast('info', 'Đã chuyển sang Live Backend Mode', 'Kết nối trực tiếp tới Spring Boot (8081–8084).')
      if (auth.value) {
        void refreshDashboard(lastProductFilter)
      }
    }
  }

  async function login(username: string, password: string) {
    loading.auth = true
    authFieldErrors.value = {}
    try {
      if (mode.value === 'demo') {
        await sleep(250)
        persistAuth({
          userId: 1,
          username: username.trim().toLowerCase(),
          email: `${username.trim().toLowerCase()}@example.com`,
          fullName: username.trim(),
          roles: ['ROLE_USER'],
          accessToken: createDemoJwt(1, username.trim(), 'ACCESS'),
          refreshToken: createDemoJwt(1, username.trim(), 'REFRESH'),
          tokenType: 'Bearer',
        })
        syncAllDemoPages()
        pushToast('success', 'Đăng nhập thành công (Demo)', `Xin chào ${username}!`)
        return
      }
      const res = await sagaApi.login(username, password)
      persistAuth(res)
      pushToast('success', 'Đăng nhập thành công', `Chào mừng ${res.fullName || res.username}!`)
      await refreshDashboard(lastProductFilter)
    } catch (err) {
      if (err instanceof ApiError) {
        authFieldErrors.value = err.fieldErrors
        pushToast('error', 'Đăng nhập thất bại', err.message)
      } else {
        pushToast('error', 'Đăng nhập thất bại', 'Lỗi không xác định')
      }
      throw err
    } finally {
      loading.auth = false
    }
  }

  async function register(payload: RegisterPayload) {
    loading.auth = true
    authFieldErrors.value = {}
    try {
      if (mode.value === 'demo') {
        await sleep(250)
        persistAuth({
          userId: 1,
          username: payload.username.trim().toLowerCase(),
          email: payload.email.trim().toLowerCase(),
          fullName: payload.fullName.trim(),
          roles: ['ROLE_USER'],
          accessToken: createDemoJwt(1, payload.username.trim(), 'ACCESS'),
          refreshToken: createDemoJwt(1, payload.username.trim(), 'REFRESH'),
          tokenType: 'Bearer',
        })
        syncAllDemoPages()
        pushToast('success', 'Đăng ký thành công (Demo)', `Tài khoản ${payload.username} đã sẵn sàng!`)
        return
      }
      const res = await sagaApi.register(payload)
      persistAuth(res)
      pushToast('success', 'Đăng ký thành công', `Đã cấp JWT cho ${res.fullName || res.username}.`)
      await refreshDashboard(lastProductFilter)
    } catch (err) {
      if (err instanceof ApiError) {
        authFieldErrors.value = err.fieldErrors
        pushToast('error', 'Đăng ký thất bại', err.message)
      } else {
        pushToast('error', 'Đăng ký thất bại', 'Lỗi không xác định')
      }
      throw err
    } finally {
      loading.auth = false
    }
  }

  async function refreshTokenNow() {
    if (!auth.value) return
    try {
      if (mode.value === 'demo') {
        persistAuth({
          ...auth.value,
          accessToken: createDemoJwt(auth.value.userId, auth.value.username, 'ACCESS'),
          refreshToken: createDemoJwt(auth.value.userId, auth.value.username, 'REFRESH'),
        })
        pushToast('success', 'Đã làm mới JWT Access Token (Demo)')
        return
      }
      const refreshed = await sagaApi.refresh(auth.value.refreshToken)
      persistAuth(refreshed)
      pushToast('success', 'Refresh Token Rotation thành công', 'Token cũ đã bị thu hồi và cấp cặp token mới.')
    } catch (err) {
      pushToast('error', 'Không thể làm mới token', err instanceof Error ? err.message : 'Refresh token hết hạn')
    }
  }

  async function logout() {
    if (mode.value === 'live' && auth.value?.refreshToken) {
      try {
        await sagaApi.logout(auth.value.refreshToken)
      } catch {
        // ignore
      }
    }
    persistAuth(null)
    wallet.value = null
    orderPage.value = emptyPage(10)
    invoicePage.value = emptyPage(10)
    paymentPage.value = emptyPage(10)
    sagaSteps.value = initialSagaSteps()
    activeOrderId.value = null
    pushToast('info', 'Đã đăng xuất', 'Refresh Token đã được thu hồi và xóa khỏi trình duyệt.')
  }

  async function loadProducts(filter: ProductFilter = {}) {
    lastProductFilter = { ...lastProductFilter, ...filter }
    loading.products = true
    try {
      if (mode.value === 'demo') {
        const kw = (lastProductFilter.keyword || '').trim().toLowerCase()
        const cat = (lastProductFilter.category || '').trim().toUpperCase()
        let filtered = DEMO_CATALOG_PRODUCTS.filter((p) => {
          const matchKw =
            !kw ||
            p.name.toLowerCase().includes(kw) ||
            p.productCode.toLowerCase().includes(kw) ||
            p.description.toLowerCase().includes(kw)
          const matchCat = !cat || p.category.toUpperCase() === cat
          const matchMin = lastProductFilter.minPrice == null || Number.isNaN(lastProductFilter.minPrice) || p.price >= lastProductFilter.minPrice
          const matchMax = lastProductFilter.maxPrice == null || Number.isNaN(lastProductFilter.maxPrice) || p.price <= lastProductFilter.maxPrice
          return matchKw && matchCat && matchMin && matchMax
        })

        const s = lastProductFilter.sortBy || 'newest'
        filtered = [...filtered]
        if (s === 'price-asc') filtered.sort((a, b) => a.price - b.price)
        else if (s === 'price-desc') filtered.sort((a, b) => b.price - a.price)
        else if (s === 'oldest') filtered.sort((a, b) => (a.releaseDate || '').localeCompare(b.releaseDate || ''))
        else if (s === 'discount') {
          filtered.sort((a, b) => {
            const da = getDiscountPercent(a.price, getProductMeta(a).originalPrice)
            const db = getDiscountPercent(b.price, getProductMeta(b).originalPrice)
            return db - da
          })
        } else {
          filtered.sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''))
        }

        productPage.value = paginateLocal(filtered, lastProductFilter.page ?? 0, lastProductFilter.size ?? 12)
        syncDemoStocks(productPage.value.content.map((p) => p.productCode))
        return
      }

      const pageRes = await sagaApi.searchProducts(lastProductFilter)
      productPage.value = pageRes
      const codes = pageRes.content.map((p) => p.productCode)
      if (codes.length > 0) {
        const stocks = await sagaApi.getStocksByCodes(codes)
        stockMap.value = { ...stockMap.value, ...stocks }
      }
    } catch (err) {
      pushToast('error', 'Không tải được sản phẩm', err instanceof Error ? err.message : 'Lỗi kết nối')
    } finally {
      loading.products = false
    }
  }

  async function loadOrders(page = orderPage.value.page, size = orderPage.value.size) {
    if (mode.value === 'demo') {
      orderPage.value = paginateLocal(demoOrders.value, page, size)
      return
    }
    if (!auth.value) return
    orderPage.value = await withAutoRefresh((token) => sagaApi.getMyOrders(token, page, size))
  }

  async function loadInvoices(page = invoicePage.value.page, size = invoicePage.value.size) {
    if (mode.value === 'demo') {
      invoicePage.value = paginateLocal(demoInvoices.value, page, size)
      return
    }
    if (!auth.value) return
    invoicePage.value = await withAutoRefresh((token) => sagaApi.getMyInvoices(token, page, size))
  }

  async function loadInventory(keyword = lastInventoryQuery.keyword, page = 0, size = inventoryPage.value.size) {
    lastInventoryQuery = { keyword, page, size }
    if (mode.value === 'demo') {
      const kw = keyword.trim().toLowerCase()
      const filtered = !kw
        ? demoInventory.value
        : demoInventory.value.filter(
            (i) => i.productCode.toLowerCase().includes(kw) || i.productName.toLowerCase().includes(kw),
          )
      inventoryPage.value = paginateLocal(filtered, page, size)
      syncDemoStocks(inventoryPage.value.content.map((i) => i.productCode))
      return
    }
    const res = await sagaApi.getInventory(keyword, page, size)
    inventoryPage.value = res
    const next: Record<string, number> = { ...stockMap.value }
    for (const i of res.content) next[i.productCode] = i.availableStock
    stockMap.value = next
  }

  async function loadPayments(page = paymentPage.value.page, size = paymentPage.value.size) {
    if (mode.value === 'demo') {
      paymentPage.value = paginateLocal(demoPayments.value, page, size)
      return
    }
    if (!auth.value) return
    paymentPage.value = await withAutoRefresh((token) => sagaApi.getPaymentHistory(token, page, size))
  }

  async function refreshDashboard(filter: ProductFilter = lastProductFilter) {
    if (mode.value === 'demo') {
      lastProductFilter = { ...lastProductFilter, ...filter }
      syncAllDemoPages()
      return
    }
    if (!auth.value) return

    loading.dashboard = true
    try {
      const [w] = await Promise.all([
        withAutoRefresh((token) => sagaApi.getWallet(token)),
        loadProducts(filter),
        loadOrders(orderPage.value.page, orderPage.value.size),
        loadInvoices(invoicePage.value.page, invoicePage.value.size),
        loadInventory(lastInventoryQuery.keyword, lastInventoryQuery.page, lastInventoryQuery.size),
        loadPayments(paymentPage.value.page, paymentPage.value.size),
      ])
      wallet.value = w
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        pushToast('warning', 'JWT không hợp lệ hoặc đã hết hạn', 'Vui lòng đăng nhập lại.')
      } else {
        pushToast('error', 'Lỗi đồng bộ dữ liệu', err instanceof Error ? err.message : 'Không tải được dữ liệu')
      }
    } finally {
      loading.dashboard = false
    }
  }

  async function topUp(amount: number, sourceLabel?: string) {
    if (!auth.value) return
    loading.topup = true
    try {
      const fromText = sourceLabel ? ` từ ${sourceLabel}` : ''
      if (mode.value === 'demo') {
        await sleep(220)
        demoWallet.value.balance = Number((demoWallet.value.balance + amount).toFixed(2))
        demoWallet.value.updatedAt = new Date().toISOString()
        wallet.value = { ...demoWallet.value }
        pushToast('success', 'Nạp tiền thành công', `Đã nạp $${amount.toLocaleString()}${fromText} vào ví.`)
        return
      }
      wallet.value = await withAutoRefresh((token) => sagaApi.topUpWallet(token, amount))
      pushToast('success', 'Nạp tiền thành công', `Đã nạp $${amount.toLocaleString()}${fromText}. Số dư mới: $${wallet.value.balance.toLocaleString()}`)
    } catch (err) {
      pushToast('error', 'Nạp tiền thất bại', err instanceof Error ? err.message : 'Lỗi không xác định')
    } finally {
      loading.topup = false
    }
  }

  async function restock(productCode: string, quantity: number) {
    if (!auth.value) return
    loading.restock = true
    try {
      if (mode.value === 'demo') {
        await sleep(200)
        const item = demoInventory.value.find((p) => p.productCode === productCode)
        if (item) {
          item.availableStock += quantity
          item.updatedAt = new Date().toISOString()
        }
        syncAllDemoPages()
        pushToast('success', 'Nhập kho thành công', `+${quantity} ${productCode}`)
        return
      }
      await withAutoRefresh((token) => sagaApi.restockInventory(token, productCode, quantity))
      await refreshDashboard(lastProductFilter)
      pushToast('success', 'Nhập kho thành công', `+${quantity} ${productCode}`)
    } catch (err) {
      pushToast('error', 'Nhập kho thất bại', err instanceof Error ? err.message : 'Lỗi không xác định')
    } finally {
      loading.restock = false
    }
  }

  async function placeOrder(payload: CreateOrderPayload): Promise<OrderResponse | null> {
    if (!auth.value) return null
    loading.checkout = true
    sagaSteps.value = initialSagaSteps()

    try {
      if (mode.value === 'demo') {
        return await runDemoSaga(payload)
      }

      sagaSteps.value[0].state = 'active'
      sagaSteps.value[0].detail = `Lưu Order + OutboxEvent (${payload.quantity} x ${payload.productCode})...`

      const created = await withAutoRefresh((token) => sagaApi.createOrder(token, payload))
      activeOrderId.value = created.orderId
      sagaSteps.value[0].state = 'success'
      sagaSteps.value[0].detail = `Order #${created.orderId.slice(0, 8).toUpperCase()} → Kafka order-events`
      sagaSteps.value[1].state = 'active'
      sagaSteps.value[1].detail = `Đang chuyển thanh toán STK ${payload.bankAccountNumber} (${payload.bankCode}) & gọi callback...`

      let latest = created
      for (let attempt = 0; attempt < 18; attempt++) {
        await sleep(450)
        latest = await withAutoRefresh((token) => sagaApi.getOrderById(token, created.orderId))
        if (latest.status === 'PAID') {
          sagaSteps.value[1].state = 'success'
          sagaSteps.value[1].detail = `Callback PAID (txRef=${latest.paymentTransactionRef || 'OK'})`
          sagaSteps.value[2].state = 'active'
          sagaSteps.value[2].detail = 'Inventory đang trừ kho & xuất hóa đơn...'
        }
        if (latest.status === 'COMPLETED' || latest.status === 'CANCELLED') break
      }

      await refreshDashboard(lastProductFilter)
      applyFinalLiveSagaVisual(latest)
      return latest
    } catch (err) {
      sagaSteps.value[0].state = 'failed'
      sagaSteps.value[0].detail = err instanceof Error ? err.message : 'Đặt hàng thất bại'
      pushToast('error', 'Đặt hàng thất bại', err instanceof Error ? err.message : 'Lỗi kết nối')
      return null
    } finally {
      loading.checkout = false
    }
  }

  function applyFinalLiveSagaVisual(order: OrderResponse) {
    if (order.status === 'COMPLETED') {
      sagaSteps.value[1].state = 'success'
      sagaSteps.value[1].detail = `Đã chuyển $${order.totalAmount.toLocaleString()} (txRef=${order.paymentTransactionRef || 'OK'}) → Callback OK`
      sagaSteps.value[2].state = 'success'
      sagaSteps.value[2].detail = `Đã xuất kho & phát hành hóa đơn ${order.invoiceNumber || ''}`
      sagaSteps.value[3].state = 'success'
      sagaSteps.value[3].detail = 'Đơn hàng COMPLETED! Bạn có thể xem hóa đơn ngay.'
      pushToast('success', 'Thanh toán & Xuất hóa đơn thành công!', `Hóa đơn ${order.invoiceNumber || order.orderId.slice(0, 8)} đã sẵn sàng.`)
    } else if (order.status === 'CANCELLED') {
      const isInventoryFail =
        order.paymentStatus === 'REFUNDED' ||
        (order.failureReason || '').toLowerCase().includes('inventory') ||
        (order.failureReason || '').toLowerCase().includes('tồn kho')
      if (isInventoryFail) {
        sagaSteps.value[1].state = 'compensated'
        sagaSteps.value[1].detail = `Đã hoàn tiền +$${order.totalAmount.toLocaleString()} về STK ${order.bankAccountNumber || ''} & Callback REFUNDED`
        sagaSteps.value[2].state = 'failed'
        sagaSteps.value[2].detail = order.failureReason || 'Hết tồn kho → Hóa đơn VOIDED'
        sagaSteps.value[3].state = 'compensated'
        sagaSteps.value[3].detail = 'CANCELLED — Đã kích hoạt Compensating Refund!'
        pushToast('warning', 'Hết hàng — Đã hoàn tiền tự động!', order.failureReason || undefined)
      } else {
        sagaSteps.value[1].state = 'failed'
        sagaSteps.value[1].detail = order.failureReason || 'Thanh toán thất bại → Callback FAILED'
        sagaSteps.value[2].state = 'idle'
        sagaSteps.value[2].detail = 'Bỏ qua (không trừ kho, không xuất hóa đơn)'
        sagaSteps.value[3].state = 'failed'
        sagaSteps.value[3].detail = 'CANCELLED — Rollback sớm tại Payment'
        pushToast('error', 'Thanh toán thất bại', order.failureReason || undefined)
      }
    }
  }

  async function runDemoSaga(payload: CreateOrderPayload): Promise<OrderResponse> {
    const user = auth.value!
    const product = DEMO_CATALOG_PRODUCTS.find((p) => p.productCode === payload.productCode.toUpperCase())!
    const orderId = crypto.randomUUID ? crypto.randomUUID() : `ord-${Date.now()}`
    const totalAmount = Number((product.price * payload.quantity).toFixed(2))
    const now = new Date().toISOString()

    activeOrderId.value = orderId

    sagaSteps.value[0].state = 'active'
    sagaSteps.value[0].detail = `Lưu Order + OutboxEvent (${payload.quantity} x ${product.productCode})...`
    const order: OrderResponse = {
      orderId,
      userId: user.userId,
      username: user.username,
      productCode: product.productCode,
      productName: product.name,
      quantity: payload.quantity,
      unitPrice: product.price,
      totalAmount,
      bankCode: payload.bankCode,
      bankAccountNumber: payload.bankAccountNumber,
      accountHolderName: payload.accountHolderName,
      paymentStatus: 'PENDING',
      paymentTransactionRef: null,
      invoiceNumber: null,
      status: 'PENDING',
      failureReason: null,
      createdAt: now,
      updatedAt: now,
    }
    demoOrders.value.unshift(order)
    syncAllDemoPages()
    await sleep(420)

    sagaSteps.value[0].state = 'success'
    sagaSteps.value[0].detail = `OutboxRelay đẩy OrderCreatedEvent → topic order-events`

    sagaSteps.value[1].state = 'active'
    sagaSteps.value[1].detail = `Chuyển khoản $${totalAmount.toLocaleString()} từ ${payload.bankCode} (${payload.bankAccountNumber})...`
    await sleep(600)

    if (payload.bankAccountNumber.startsWith('0000') || demoWallet.value.balance < totalAmount) {
      const reason = payload.bankAccountNumber.startsWith('0000')
        ? `Tài khoản ngân hàng ${payload.bankCode} (${payload.bankAccountNumber}) bị từ chối hoặc tạm khóa`
        : `Số dư không đủ (cần=${totalAmount.toFixed(2)}, hiện có=${demoWallet.value.balance.toFixed(2)})`

      demoPayments.value.unshift({
        id: demoPaymentSeq++,
        orderId,
        userId: user.userId,
        amount: totalAmount,
        bankCode: payload.bankCode,
        bankAccountNumber: payload.bankAccountNumber,
        accountHolderName: payload.accountHolderName,
        transactionRef: null,
        status: 'FAILED',
        reason,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      order.status = 'CANCELLED'
      order.paymentStatus = 'FAILED'
      order.failureReason = `Payment failed: ${reason}`
      order.updatedAt = new Date().toISOString()
      sagaSteps.value[1].state = 'failed'
      sagaSteps.value[1].detail = `${reason} → Callback FAILED về Order`
      sagaSteps.value[3].state = 'failed'
      sagaSteps.value[3].detail = 'Order → CANCELLED'
      syncAllDemoPages()
      pushToast('error', 'Thanh toán thất bại', reason)
      return order
    }

    const txRef = `TXN-${orderId.slice(0, 8).toUpperCase()}`
    demoWallet.value.balance = Number((demoWallet.value.balance - totalAmount).toFixed(2))
    demoWallet.value.updatedAt = new Date().toISOString()
    const paymentRecord: Payment = {
      id: demoPaymentSeq++,
      orderId,
      userId: user.userId,
      amount: totalAmount,
      bankCode: payload.bankCode,
      bankAccountNumber: payload.bankAccountNumber,
      accountHolderName: payload.accountHolderName,
      transactionRef: txRef,
      status: 'COMPLETED',
      reason: `Chuyển khoản qua ${payload.bankCode} - STK ${payload.bankAccountNumber}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    demoPayments.value.unshift(paymentRecord)
    order.status = 'PAID'
    order.paymentStatus = 'COMPLETED'
    order.paymentTransactionRef = txRef
    syncAllDemoPages()

    sagaSteps.value[1].state = 'success'
    sagaSteps.value[1].detail = `Đã chuyển $${totalAmount.toLocaleString()} (${txRef}) → Callback PAID về Order`

    sagaSteps.value[2].state = 'active'
    sagaSteps.value[2].detail = `Kiểm tra tồn kho ${product.productCode} & xuất hóa đơn...`
    await sleep(650)

    const invItem = demoInventory.value.find((i) => i.productCode === product.productCode)
    const invoiceNumber = `INV-2026-${String(demoInvoiceSeq++).padStart(4, '0')}`

    if (!invItem || invItem.availableStock < payload.quantity) {
      const reason = `Không đủ tồn kho cho ${product.productCode} (yêu cầu=${payload.quantity}, còn=${invItem?.availableStock ?? 0})`
      demoInvoices.value.unshift({
        id: demoInvoiceSeq,
        invoiceNumber,
        orderId,
        userId: user.userId,
        username: user.username,
        productCode: product.productCode,
        productName: product.name,
        quantity: payload.quantity,
        unitPrice: product.price,
        totalAmount,
        bankCode: payload.bankCode,
        bankAccountNumber: payload.bankAccountNumber,
        paymentTransactionRef: txRef,
        status: 'VOIDED',
        note: `Hủy hóa đơn & hoàn tiền tự động: ${reason}`,
        issuedAt: new Date().toISOString(),
      })

      sagaSteps.value[2].state = 'failed'
      sagaSteps.value[2].detail = `${reason} → Hóa đơn ${invoiceNumber} (VOIDED)`
      sagaSteps.value[3].state = 'active'
      sagaSteps.value[3].detail = 'Đang hoàn tiền về STK & gửi Callback REFUNDED...'
      await sleep(650)

      demoWallet.value.balance = Number((demoWallet.value.balance + totalAmount).toFixed(2))
      demoWallet.value.updatedAt = new Date().toISOString()
      paymentRecord.status = 'REFUNDED'
      paymentRecord.reason = `Hoàn tiền về ${payload.bankCode} (${payload.bankAccountNumber}) do kho hết hàng`
      paymentRecord.updatedAt = new Date().toISOString()

      order.status = 'CANCELLED'
      order.paymentStatus = 'REFUNDED'
      order.failureReason = `Inventory failed: ${reason} (Payment refunded)`
      order.updatedAt = new Date().toISOString()

      sagaSteps.value[1].state = 'compensated'
      sagaSteps.value[1].detail = `REFUNDED +$${totalAmount.toLocaleString()} về ${payload.bankCode} (${payload.bankAccountNumber}) → Callback OK`
      sagaSteps.value[3].state = 'compensated'
      sagaSteps.value[3].detail = 'Hoàn tất Compensating Saga: Đã hoàn tiền & hủy đơn.'
      syncAllDemoPages()
      pushToast('warning', 'Hết tồn kho — Đã hoàn tiền tự động!', `Hóa đơn ${invoiceNumber} bị hủy (VOIDED), ví đã hoàn $${totalAmount.toLocaleString()}.`)
      return order
    }

    invItem.availableStock -= payload.quantity
    invItem.updatedAt = new Date().toISOString()
    demoInvoices.value.unshift({
      id: demoInvoiceSeq,
      invoiceNumber,
      orderId,
      userId: user.userId,
      username: user.username,
      productCode: product.productCode,
      productName: product.name,
      quantity: payload.quantity,
      unitPrice: product.price,
      totalAmount,
      bankCode: payload.bankCode,
      bankAccountNumber: payload.bankAccountNumber,
      paymentTransactionRef: txRef,
      status: 'ISSUED',
      note: 'Đã xuất kho & phát hành hóa đơn điện tử',
      issuedAt: new Date().toISOString(),
    })

    sagaSteps.value[2].state = 'success'
    sagaSteps.value[2].detail = `Đã trừ kho & phát hành hóa đơn ${invoiceNumber}`
    await sleep(400)

    order.status = 'COMPLETED'
    order.invoiceNumber = invoiceNumber
    order.updatedAt = new Date().toISOString()
    sagaSteps.value[3].state = 'success'
    sagaSteps.value[3].detail = `Order COMPLETED! Hóa đơn ${invoiceNumber} đã sẵn sàng ở tab Hóa đơn.`
    syncAllDemoPages()
    pushToast('success', 'Thanh toán & Xuất hóa đơn thành công!', `Mã hóa đơn: ${invoiceNumber}`)
    return order
  }

  if (mode.value === 'demo' && auth.value) {
    syncAllDemoPages()
  }

  return {
    mode,
    auth,
    productPage,
    orderPage,
    invoicePage,
    inventoryPage,
    paymentPage,
    products,
    orders,
    invoices,
    inventory,
    payments,
    wallet,
    stockMap,
    sagaSteps,
    activeOrderId,
    authFieldErrors,
    loading,
    toasts,
    isAuthenticated,
    decodedAccessJwt,
    setMode,
    login,
    register,
    refreshTokenNow,
    logout,
    loadProducts,
    loadOrders,
    loadInvoices,
    loadInventory,
    loadPayments,
    refreshDashboard,
    topUp,
    restock,
    placeOrder,
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
