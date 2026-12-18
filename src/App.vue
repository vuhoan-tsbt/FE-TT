<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  Store,
  ClipboardList,
  FileText,
  Wallet as WalletIcon,
  Search,
  RefreshCw,
  LogOut,
  KeyRound,
  Plus,
  Sparkles,
  Server,
  Eye,
  ShoppingBag,
  Package,
  Smartphone,
  Watch,
  Headphones,
  Mouse,
  Laptop,
  LayoutGrid,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  ChevronRight,
  X,
  Calendar,
} from 'lucide-vue-next'
import AuthView from './components/AuthView.vue'
import SagaFlowTracker from './components/SagaFlowTracker.vue'
import JwtInspectorModal from './components/JwtInspectorModal.vue'
import ProductDetailCheckoutModal from './components/ProductDetailCheckoutModal.vue'
import InvoiceDetailModal from './components/InvoiceDetailModal.vue'
import CustomSelect from './components/CustomSelect.vue'
import PaginationBar from './components/PaginationBar.vue'
import TopUpModal from './components/TopUpModal.vue'
import { useSagaApp } from './composables/useSagaApp'
import { formatReleaseDate, getDiscountPercent, getProductMeta } from './data/catalogMeta'
import type { CreateOrderPayload, Invoice, Product } from './types/saga'

const app = useSagaApp()

type NavTab = 'shop' | 'orders' | 'invoices' | 'wallet'
type SortOption = 'newest' | 'oldest' | 'price-asc' | 'price-desc' | 'discount'

const activeTab = ref<NavTab>('shop')
const jwtModalOpen = ref(false)
const topUpModalOpen = ref(false)
const selectedProduct = ref<Product | null>(null)
const selectedInvoice = ref<Invoice | null>(null)
const sortBy = ref<SortOption>('newest')
const priceRangePreset = ref<'all' | 'under200' | '200to600' | 'over600'>('all')
const inventorySearch = ref('')

const filter = reactive({
  keyword: '',
  category: '',
  minPrice: null as number | null,
  maxPrice: null as number | null,
  page: 0,
  size: 12,
})

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới ra mắt nhất', sublabel: 'Theo ngày ra mắt gần nhất' },
  { value: 'price-asc', label: 'Giá: Thấp → Cao', sublabel: 'Từ thấp đến cao' },
  { value: 'price-desc', label: 'Giá: Cao → Thấp', sublabel: 'Sản phẩm flagship trước' },
  { value: 'oldest', label: 'Ra mắt lâu hơn', sublabel: 'Theo thời gian ra mắt cũ hơn' },
  { value: 'discount', label: 'Giảm giá sâu nhất', sublabel: 'Ưu đãi % cao nhất' },
]

const CATEGORIES = [
  { value: '', label: 'Tất cả', icon: LayoutGrid },
  { value: 'PHONE', label: 'Điện thoại', icon: Smartphone },
  { value: 'WATCH', label: 'Apple Watch', icon: Watch },
  { value: 'HEADPHONE', label: 'Tai nghe', icon: Headphones },
  { value: 'MOUSE', label: 'Chuột', icon: Mouse },
  { value: 'LAPTOP', label: 'Laptop', icon: Laptop },
]

const hasActiveSaga = computed(
  () => Boolean(app.activeOrderId.value) || app.sagaSteps.value.some((s) => s.state !== 'idle'),
)

const displayedProducts = computed(() => app.products.value)

const heroProduct = computed(
  () => app.products.value.find((p) => p.productCode === 'IPHONE-16') || app.products.value[0] || null,
)

onMounted(() => {
  if (app.isAuthenticated.value) {
    void app.refreshDashboard({ ...filter, sortBy: sortBy.value })
  }
})

function applyFilter(resetPage = true) {
  if (resetPage) filter.page = 0
  void app.loadProducts({
    keyword: filter.keyword,
    category: filter.category,
    minPrice: filter.minPrice,
    maxPrice: filter.maxPrice,
    sortBy: sortBy.value,
    page: filter.page,
    size: filter.size,
  })
}

function handleSortChange(nextSort: string) {
  sortBy.value = nextSort as SortOption
  applyFilter(true)
}

function handleProductPageChange(nextPage: number) {
  filter.page = nextPage
  applyFilter(false)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function handleProductSizeChange(nextSize: number) {
  filter.size = nextSize
  applyFilter(true)
}

function selectCategory(cat: string) {
  activeTab.value = 'shop'
  filter.category = cat
  applyFilter()
}

function selectPricePreset(preset: 'all' | 'under200' | '200to600' | 'over600') {
  priceRangePreset.value = preset
  if (preset === 'all') {
    filter.minPrice = null
    filter.maxPrice = null
  } else if (preset === 'under200') {
    filter.minPrice = null
    filter.maxPrice = 200
  } else if (preset === '200to600') {
    filter.minPrice = 200
    filter.maxPrice = 600
  } else {
    filter.minPrice = 600
    filter.maxPrice = null
  }
  applyFilter()
}

function resetFilter() {
  filter.keyword = ''
  filter.category = ''
  filter.minPrice = null
  filter.maxPrice = null
  filter.page = 0
  priceRangePreset.value = 'all'
  sortBy.value = 'newest'
  applyFilter(true)
}

async function handleConfirmPayment(payload: CreateOrderPayload) {
  selectedProduct.value = null
  await app.placeOrder(payload)
}

async function handleConfirmTopUp(payload: { amount: number; sourceLabel: string }) {
  await app.topUp(payload.amount, payload.sourceLabel)
  topUpModalOpen.value = false
}

function openInvoiceByOrderId(orderId: string) {
  const found = app.invoices.value.find((i) => i.orderId === orderId)
  if (found) {
    selectedInvoice.value = found
  } else {
    activeTab.value = 'invoices'
  }
}

function formatMoney(value: number | undefined | null): string {
  return `$${Number(value ?? 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}
</script>

<template>
  <!-- Toasts -->
  <TransitionGroup name="toast-slide" tag="div" class="toast-stack">
    <div v-for="t in app.toasts.value" :key="t.id" class="toast-item" :class="`toast-${t.type}`">
      <strong>{{ t.title }}</strong>
      <p v-if="t.description">{{ t.description }}</p>
    </div>
  </TransitionGroup>

  <!-- Auth Screen -->
  <AuthView
    v-if="!app.isAuthenticated.value"
    :mode="app.mode.value"
    :loading="app.loading.auth"
    :server-field-errors="app.authFieldErrors.value"
    @change-mode="app.setMode"
    @login="({ username, password }) => app.login(username, password)"
    @register="(payload) => app.register(payload)"
  />

  <!-- E-Commerce Storefront -->
  <div v-else class="store-shell">
    <!-- Top Promo Strip -->
    <div class="promo-strip">
      <div class="promo-inner">
        <span><Truck :size="14" /> Giao nhanh 2h miễn phí</span>
        <span><ShieldCheck :size="14" /> Hàng chính hãng Apple · Samsung · Logitech · Sony</span>
        <span><RotateCcw :size="14" /> Hoàn tiền tự động qua Kafka Saga nếu hết kho</span>
      </div>
    </div>

    <!-- Main Sticky Header -->
    <header class="store-header">
      <div class="header-inner">
        <button type="button" class="brand-btn" @click="selectCategory('')">
          <span class="brand-mark">S</span>
          <div class="brand-text">
            <strong>SagaStore</strong>
            <span>Tech Flagship</span>
          </div>
        </button>

        <form class="header-search" @submit.prevent="activeTab = 'shop'; applyFilter()">
          <Search :size="17" class="search-ico" />
          <input
            v-model="filter.keyword"
            placeholder="Bạn cần tìm iPhone 16, Apple Watch, AirPods, chuột Logitech..."
          />
          <button
            v-if="filter.keyword"
            type="button"
            class="search-clear"
            title="Xóa từ khóa"
            @click="filter.keyword = ''; applyFilter()"
          >
            <X :size="14" />
          </button>
          <button type="submit" class="search-submit">Tìm</button>
        </form>

        <div class="header-actions">
          <button
            type="button"
            class="nav-pill"
            :class="{ active: activeTab === 'shop' }"
            @click="activeTab = 'shop'"
          >
            <Store :size="16" />
            <span>Cửa hàng</span>
          </button>

          <button
            type="button"
            class="nav-pill"
            :class="{ active: activeTab === 'orders' }"
            @click="activeTab = 'orders'"
          >
            <ClipboardList :size="16" />
            <span>Đơn hàng</span>
            <em v-if="app.orderPage.value.totalElements" class="count-dot">{{ app.orderPage.value.totalElements }}</em>
          </button>

          <button
            type="button"
            class="nav-pill"
            :class="{ active: activeTab === 'invoices' }"
            @click="activeTab = 'invoices'"
          >
            <FileText :size="16" />
            <span>Hóa đơn</span>
            <em v-if="app.invoicePage.value.totalElements" class="count-dot">{{ app.invoicePage.value.totalElements }}</em>
          </button>

          <button
            type="button"
            class="nav-pill wallet-pill"
            :class="{ active: activeTab === 'wallet' }"
            @click="activeTab = 'wallet'"
          >
            <WalletIcon :size="16" />
            <strong>{{ formatMoney(app.wallet.value?.balance) }}</strong>
          </button>

          <div class="mode-switch">
            <button type="button" :class="{ active: app.mode.value === 'demo' }" @click="app.setMode('demo')">
              <Sparkles :size="12" /> Demo
            </button>
            <button type="button" :class="{ active: app.mode.value === 'live' }" @click="app.setMode('live')">
              <Server :size="12" /> Live
            </button>
          </div>

          <button type="button" class="icon-action" title="JWT Inspector" @click="jwtModalOpen = true">
            <KeyRound :size="16" />
          </button>
          <button
            type="button"
            class="icon-action"
            title="Đồng bộ dữ liệu"
            :disabled="app.loading.dashboard"
            @click="app.refreshDashboard(filter)"
          >
            <RefreshCw :size="16" :class="{ spin: app.loading.dashboard }" />
          </button>
          <button type="button" class="icon-action" title="Đăng xuất" @click="app.logout()">
            <LogOut :size="16" />
          </button>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- Live Saga Tracker (hiện ngay khi có đơn hàng đang xử lý / vừa đặt) -->
      <SagaFlowTracker
        v-if="hasActiveSaga"
        :steps="app.sagaSteps.value"
        :active-order-id="app.activeOrderId.value"
      />

      <!-- ================= TAB 1: CỬA HÀNG ================= -->
      <template v-if="activeTab === 'shop'">
        <!-- Hero Showcase -->
        <section v-if="!filter.keyword && !filter.category" class="hero-grid">
          <div class="hero-main">
            <div class="hero-copy">
              <span class="hero-tag">FLASH SALE THÁNG 12 · TRẢ GÓP 0%</span>
              <h1>iPhone 16 Pro &amp; Hệ sinh thái Apple chính hãng</h1>
              <p>
                Đặt hàng trực tiếp, thanh toán chuyển khoản STK qua Kafka Saga — nhận hóa đơn điện tử tức thì
                hoặc hoàn tiền 100% tự động nếu hết kho.
              </p>
              <div class="hero-cta">
                <button
                  v-if="heroProduct"
                  type="button"
                  class="btn btn-brand"
                  @click="selectedProduct = heroProduct"
                >
                  <ShoppingBag :size="16" />
                  Mua ngay iPhone 16 Pro
                </button>
                <button type="button" class="btn btn-hero-outline" @click="selectCategory('WATCH')">
                  Xem Apple Watch <ChevronRight :size="16" />
                </button>
              </div>
            </div>
            <div class="hero-media">
              <img
                src="https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?auto=format&fit=crop&w=700&q=80"
                alt="iPhone 16 Pro"
              />
            </div>
          </div>

          <div class="hero-side">
            <div class="side-banner sb-watch" @click="selectCategory('WATCH')">
              <div>
                <span class="sb-kicker">APPLE WATCH</span>
                <h3>Ultra 2 &amp; Series 10</h3>
                <p>Chỉ từ <strong>$429</strong> · Giảm đến 11%</p>
              </div>
              <img
                src="https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?auto=format&fit=crop&w=400&q=80"
                alt="Apple Watch"
              />
            </div>

            <div class="side-banner sb-gear" @click="selectCategory('MOUSE')">
              <div>
                <span class="sb-kicker">PHỤ KIỆN WORK &amp; GAMING</span>
                <h3>Chuột MX Master 3S · Tai nghe ANC</h3>
                <p>Chỉ từ <strong>$89</strong> · Giao nhanh 2h</p>
              </div>
              <img
                src="https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&q=80"
                alt="Logitech MX Master 3S"
              />
            </div>
          </div>
        </section>

        <!-- Category Icon Bar -->
        <section class="cat-bar">
          <button
            v-for="cat in CATEGORIES"
            :key="cat.value"
            type="button"
            class="cat-tile"
            :class="{ active: filter.category === cat.value }"
            @click="selectCategory(cat.value)"
          >
            <component :is="cat.icon" :size="20" />
            <span>{{ cat.label }}</span>
          </button>
        </section>

        <!-- Filter & Sort Bar -->
        <section class="card toolbar">
          <div class="price-presets">
            <span class="toolbar-label">Mức giá:</span>
            <button
              type="button"
              class="preset-chip"
              :class="{ active: priceRangePreset === 'all' }"
              @click="selectPricePreset('all')"
            >
              Tất cả
            </button>
            <button
              type="button"
              class="preset-chip"
              :class="{ active: priceRangePreset === 'under200' }"
              @click="selectPricePreset('under200')"
            >
              Dưới $200
            </button>
            <button
              type="button"
              class="preset-chip"
              :class="{ active: priceRangePreset === '200to600' }"
              @click="selectPricePreset('200to600')"
            >
              $200 – $600
            </button>
            <button
              type="button"
              class="preset-chip"
              :class="{ active: priceRangePreset === 'over600' }"
              @click="selectPricePreset('over600')"
            >
              Trên $600
            </button>
            <button
              v-if="filter.keyword || filter.category || priceRangePreset !== 'all'"
              type="button"
              class="clear-link"
              @click="resetFilter"
            >
              Xóa bộ lọc
            </button>
          </div>

          <div class="sort-box">
            <span class="result-count"><strong>{{ app.productPage.value.totalElements.toLocaleString('vi-VN') }}</strong> sản phẩm</span>
            <CustomSelect
              :model-value="sortBy"
              :options="SORT_OPTIONS"
              prefix="Sắp xếp:"
              @update:model-value="handleSortChange"
            />
          </div>
        </section>

        <!-- Product Grid 4 Columns -->
        <div v-if="displayedProducts.length === 0" class="card empty-state">
          <p>Không tìm thấy sản phẩm phù hợp với từ khóa hoặc mức giá đã chọn.</p>
          <button type="button" class="btn btn-brand btn-sm" @click="resetFilter">Xem tất cả sản phẩm</button>
        </div>

        <section v-else class="product-grid">
          <article
            v-for="p in displayedProducts"
            :key="p.productCode"
            class="card product-card"
            @click="selectedProduct = p"
          >
            <div class="p-thumb" :style="{ background: getProductMeta(p).accentBg }">
              <span
                v-if="getDiscountPercent(p.price, getProductMeta(p).originalPrice) > 0"
                class="discount-ribbon"
              >
                -{{ getDiscountPercent(p.price, getProductMeta(p).originalPrice) }}%
              </span>
              <span class="installment-tag">{{ p.badge || 'Trả góp 0%' }}</span>
              <img :src="getProductMeta(p).imageUrl" :alt="p.name" loading="lazy" />
            </div>

            <div class="p-body">
              <div class="p-brand-row">
                <span class="p-brand">{{ getProductMeta(p).brand }}</span>
                <span class="mono p-sku">{{ p.productCode }}</span>
              </div>

              <h3 class="p-title">{{ p.name }}</h3>

              <div class="p-tags">
                <span v-for="tag in getProductMeta(p).tags" :key="tag" class="spec-chip">{{ tag }}</span>
              </div>

              <div class="p-price-row">
                <strong class="sale-price">{{ formatMoney(p.price) }}</strong>
                <span class="orig-price">{{ formatMoney(getProductMeta(p).originalPrice) }}</span>
              </div>

              <div class="p-meta-row">
                <span class="rating">
                  <Star :size="13" fill="#f59e0b" color="#f59e0b" />
                  <strong>{{ getProductMeta(p).rating }}</strong>
                  <small>({{ getProductMeta(p).soldCount }})</small>
                </span>
                <span class="release-pill" title="Thời gian ra mắt">
                  <Calendar :size="12" />
                  {{ formatReleaseDate(p.releaseDate) }}
                </span>
                <span
                  class="stock-pill"
                  :class="(app.stockMap.value[p.productCode] ?? 0) > 2 ? 'in-stock' : 'low-stock'"
                >
                  Còn {{ app.stockMap.value[p.productCode] ?? 0 }}
                </span>
              </div>

              <button type="button" class="btn btn-brand buy-btn" @click.stop="selectedProduct = p">
                <ShoppingBag :size="15" />
                Mua ngay
              </button>
            </div>
          </article>
        </section>

        <PaginationBar
          :page="app.productPage.value.page"
          :size="app.productPage.value.size"
          :total-elements="app.productPage.value.totalElements"
          :total-pages="app.productPage.value.totalPages"
          :size-options="[12, 24, 48]"
          item-label="sản phẩm"
          @change-page="handleProductPageChange"
          @change-size="handleProductSizeChange"
        />
      </template>

      <!-- ================= TAB 2: ĐƠN HÀNG (order-service) ================= -->
      <section v-else-if="activeTab === 'orders'" class="stack-section">
        <div class="card panel-card">
          <div class="panel-head">
            <div>
              <h2>Đơn hàng của tôi (order-service)</h2>
              <p>Theo dõi trạng thái Saga, callback từ payment-service và số hóa đơn điện tử</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Sản phẩm</th>
                  <th>Tổng tiền</th>
                  <th>STK Thanh toán</th>
                  <th>Callback Payment</th>
                  <th>Trạng thái</th>
                  <th>Hóa đơn</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="app.orders.value.length === 0">
                  <td colspan="7" class="empty-cell">Chưa có đơn hàng nào. Quay lại Cửa hàng để đặt mua ngay!</td>
                </tr>
                <tr v-for="o in app.orders.value" :key="o.orderId">
                  <td class="mono strong">#{{ o.orderId.slice(0, 8).toUpperCase() }}</td>
                  <td>
                    <strong>{{ o.productName || o.productCode }}</strong>
                    <div class="muted">SL: {{ o.quantity }} · {{ formatTime(o.updatedAt) }}</div>
                  </td>
                  <td class="strong price-red">{{ formatMoney(o.totalAmount) }}</td>
                  <td class="mono">{{ o.bankCode || '—' }} {{ o.bankAccountNumber || '' }}</td>
                  <td>
                    <span
                      class="badge"
                      :class="
                        o.paymentStatus === 'COMPLETED'
                          ? 'badge-success'
                          : o.paymentStatus === 'REFUNDED'
                            ? 'badge-warning'
                            : o.paymentStatus === 'FAILED'
                              ? 'badge-danger'
                              : 'badge-info'
                      "
                    >
                      {{ o.paymentStatus || 'PENDING' }}
                    </span>
                    <div v-if="o.paymentTransactionRef" class="mono muted">{{ o.paymentTransactionRef }}</div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      :class="
                        o.status === 'COMPLETED'
                          ? 'badge-success'
                          : o.status === 'CANCELLED'
                            ? 'badge-danger'
                            : 'badge-info'
                      "
                    >
                      {{ o.status }}
                    </span>
                    <div v-if="o.failureReason" class="reason-sub">{{ o.failureReason }}</div>
                  </td>
                  <td>
                    <button
                      v-if="o.invoiceNumber"
                      type="button"
                      class="btn btn-ghost btn-sm"
                      @click="openInvoiceByOrderId(o.orderId)"
                    >
                      <Eye :size="14" />
                      {{ o.invoiceNumber }}
                    </button>
                    <span v-else class="muted">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <PaginationBar
          :page="app.orderPage.value.page"
          :size="app.orderPage.value.size"
          :total-elements="app.orderPage.value.totalElements"
          :total-pages="app.orderPage.value.totalPages"
          :size-options="[10, 20, 50]"
          item-label="đơn hàng"
          @change-page="(p) => app.loadOrders(p, app.orderPage.value.size)"
          @change-size="(s) => app.loadOrders(0, s)"
        />
      </section>

      <!-- ================= TAB 3: HÓA ĐƠN & KHO (inventory-service) ================= -->
      <section v-else-if="activeTab === 'invoices'" class="stack-section">
        <div class="card panel-card">
          <div class="panel-head">
            <div>
              <h2>Hóa đơn điện tử của tôi (inventory-service)</h2>
              <p>Hóa đơn được phát hành tự động sau khi trừ kho thành công, hoặc VOIDED nếu hết hàng</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Số hóa đơn</th>
                  <th>Sản phẩm</th>
                  <th>Tổng tiền</th>
                  <th>STK / Mã GD</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="app.invoices.value.length === 0">
                  <td colspan="6" class="empty-cell">Chưa có hóa đơn nào.</td>
                </tr>
                <tr v-for="inv in app.invoices.value" :key="inv.invoiceNumber">
                  <td class="mono strong">{{ inv.invoiceNumber }}</td>
                  <td>
                    <strong>{{ inv.productName }}</strong>
                    <div class="muted">{{ inv.productCode }} × {{ inv.quantity }}</div>
                  </td>
                  <td class="strong price-red">{{ formatMoney(inv.totalAmount) }}</td>
                  <td class="mono">
                    {{ inv.bankCode || '—' }} {{ inv.bankAccountNumber || '' }}
                    <div class="muted">{{ inv.paymentTransactionRef || '—' }}</div>
                  </td>
                  <td>
                    <span class="badge" :class="inv.status === 'ISSUED' ? 'badge-success' : 'badge-danger'">
                      {{ inv.status }}
                    </span>
                  </td>
                  <td>
                    <button type="button" class="btn btn-primary btn-sm" @click="selectedInvoice = inv">
                      <Eye :size="14" /> Xem hóa đơn
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <PaginationBar
          :page="app.invoicePage.value.page"
          :size="app.invoicePage.value.size"
          :total-elements="app.invoicePage.value.totalElements"
          :total-pages="app.invoicePage.value.totalPages"
          :size-options="[10, 20, 50]"
          item-label="hóa đơn"
          @change-page="(p) => app.loadInvoices(p, app.invoicePage.value.size)"
          @change-size="(s) => app.loadInvoices(0, s)"
        />

        <div class="card panel-card">
          <div class="panel-head d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div class="head-inline">
              <Package :size="18" color="#2563eb" />
              <div>
                <h2>Quản lý tồn kho ({{ app.inventoryPage.value.totalElements }} mặt hàng)</h2>
                <p>Tìm kiếm mã sản phẩm hoặc nhập thêm kho nhanh (+5)</p>
              </div>
            </div>
            <form class="d-flex gap-2" @submit.prevent="app.loadInventory(inventorySearch, 0, app.inventoryPage.value.size)">
              <input
                v-model="inventorySearch"
                class="form-control form-control-sm"
                style="min-width: 230px"
                placeholder="Tìm mã hoặc tên sản phẩm trong kho..."
              />
              <button type="submit" class="btn btn-primary btn-sm">Tìm kho</button>
            </form>
          </div>
          <div class="inv-stock-grid">
            <div v-for="item in app.inventory.value" :key="item.productCode" class="stock-card">
              <div>
                <strong>{{ item.productName }}</strong>
                <div class="mono muted">{{ item.productCode }}</div>
              </div>
              <div class="stock-actions">
                <span class="badge" :class="item.availableStock > 2 ? 'badge-success' : 'badge-warning'">
                  Còn: {{ item.availableStock }}
                </span>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :disabled="app.loading.restock"
                  @click="app.restock(item.productCode, 5)"
                >
                  <Plus :size="14" /> 5
                </button>
              </div>
            </div>
          </div>
        </div>

        <PaginationBar
          :page="app.inventoryPage.value.page"
          :size="app.inventoryPage.value.size"
          :total-elements="app.inventoryPage.value.totalElements"
          :total-pages="app.inventoryPage.value.totalPages"
          :size-options="[12, 24, 48]"
          item-label="sản phẩm trong kho"
          @change-page="(p) => app.loadInventory(inventorySearch, p, app.inventoryPage.value.size)"
          @change-size="(s) => app.loadInventory(inventorySearch, 0, s)"
        />
      </section>

      <!-- ================= TAB 4: VÍ & THANH TOÁN (payment-service) ================= -->
      <section v-else class="stack-section">
        <div class="wallet-hero">
          <div class="wallet-top">
            <span>Ví thanh toán liên kết STK (payment-service)</span>
            <span class="mono">USER #{{ app.auth.value?.userId }} · {{ app.auth.value?.username }}</span>
          </div>
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-3 my-3">
            <div>
              <div class="wallet-balance mb-1">{{ formatMoney(app.wallet.value?.balance) }}</div>
              <small class="text-secondary">Hỗ trợ nạp tiền tức thì từ các tài khoản ngân hàng liên kết</small>
            </div>
            <button type="button" class="btn btn-brand px-4 py-2" @click="topUpModalOpen = true">
              <Plus :size="17" />
              Nạp tiền vào ví
            </button>
          </div>
        </div>

        <div class="card panel-card">
          <div class="panel-head">
            <div>
              <h2>Lịch sử chuyển khoản &amp; Hoàn tiền (payment-service)</h2>
              <p>Ghi nhận mọi giao dịch chuyển khoản qua STK, lỗi thanh toán và giao dịch hoàn tiền (REFUNDED)</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã giao dịch</th>
                  <th>Mã đơn</th>
                  <th>Ngân hàng / STK</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="app.payments.value.length === 0">
                  <td colspan="6" class="empty-cell">Chưa có giao dịch thanh toán nào.</td>
                </tr>
                <tr v-for="p in app.payments.value" :key="p.id">
                  <td class="mono strong">{{ p.transactionRef || '—' }}</td>
                  <td class="mono">#{{ p.orderId.slice(0, 8).toUpperCase() }}</td>
                  <td class="mono">{{ p.bankCode || 'WALLET' }} {{ p.bankAccountNumber || '' }}</td>
                  <td class="strong price-red">{{ formatMoney(p.amount) }}</td>
                  <td>
                    <span
                      class="badge"
                      :class="
                        p.status === 'COMPLETED'
                          ? 'badge-success'
                          : p.status === 'REFUNDED'
                            ? 'badge-warning'
                            : 'badge-danger'
                      "
                    >
                      {{ p.status }}
                    </span>
                  </td>
                  <td class="reason-sub">{{ p.reason || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <PaginationBar
          :page="app.paymentPage.value.page"
          :size="app.paymentPage.value.size"
          :total-elements="app.paymentPage.value.totalElements"
          :total-pages="app.paymentPage.value.totalPages"
          :size-options="[10, 20, 50]"
          item-label="giao dịch"
          @change-page="(p) => app.loadPayments(p, app.paymentPage.value.size)"
          @change-size="(s) => app.loadPayments(0, s)"
        />
      </section>
    </main>

    <!-- Modals -->
    <ProductDetailCheckoutModal
      :product="selectedProduct"
      :available-stock="selectedProduct ? (app.stockMap.value[selectedProduct.productCode] ?? 0) : 0"
      :wallet-balance="app.wallet.value?.balance ?? 0"
      :default-holder-name="(app.auth.value?.fullName || app.auth.value?.username || '').toUpperCase()"
      :loading="app.loading.checkout"
      @close="selectedProduct = null"
      @confirm-payment="handleConfirmPayment"
    />

    <InvoiceDetailModal :invoice="selectedInvoice" @close="selectedInvoice = null" />

    <TopUpModal
      :open="topUpModalOpen"
      :current-balance="app.wallet.value?.balance ?? 0"
      :default-holder-name="(app.auth.value?.fullName || app.auth.value?.username || '').toUpperCase()"
      :loading="app.loading.topup"
      @close="topUpModalOpen = false"
      @confirm-topup="handleConfirmTopUp"
    />

    <JwtInspectorModal
      :open="jwtModalOpen"
      :auth="app.auth.value"
      :decoded="app.decodedAccessJwt.value"
      @close="jwtModalOpen = false"
      @refresh="app.refreshTokenNow()"
    />
  </div>
</template>

<style scoped>
.store-shell {
  min-height: 100vh;
  padding-bottom: 56px;
}

.promo-strip {
  background: #111827;
  color: #e5e7eb;
  font-size: 12.5px;
  padding: 7px 20px;
}

.promo-inner {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 28px;
  flex-wrap: wrap;
}

.promo-inner span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.store-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: #ffffff;
  border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.05);
}

.header-inner {
  max-width: 1360px;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.brand-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  text-align: left;
  flex-shrink: 0;
  white-space: nowrap;
}

.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: linear-gradient(135deg, #e11d48, #d70018);
  color: #fff;
  font-weight: 800;
  font-size: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.brand-text strong {
  display: block;
  font-size: 17px;
  color: #111827;
  line-height: 1.1;
}

.brand-text span {
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 600;
}

.header-search {
  flex: 1 1 220px;
  min-width: 180px;
  max-width: 380px;
  display: flex;
  align-items: center;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 4px 4px 14px;
  overflow: hidden;
  transition: all 0.16s ease;
}

.header-search:focus-within {
  background: #fff;
  border-color: var(--brand);
  box-shadow: 0 0 0 3px rgba(215, 0, 24, 0.1);
}

.search-ico {
  color: var(--text-dim);
  flex-shrink: 0;
}

.header-search input {
  flex: 1;
  min-width: 0;
  width: 100%;
  border: none;
  background: transparent;
  outline: none;
  padding: 6px 8px;
  font-size: 13.5px;
  color: var(--text);
}

.search-submit {
  border: none;
  background: #111827;
  color: #fff;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  white-space: nowrap;
}

.search-clear {
  border: none;
  background: #e5e7eb;
  color: #4b5563;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-right: 6px;
  cursor: pointer;
  flex-shrink: 0;
}

.search-clear:hover {
  background: #d1d5db;
  color: #111827;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.nav-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.nav-pill:hover {
  background: #f3f4f6;
  color: var(--text);
}

.nav-pill.active {
  background: var(--brand-soft);
  color: var(--brand);
  border-color: #fecaca;
}

.wallet-pill {
  background: #f8fafc;
  border-color: var(--border);
  color: #111827;
}

.count-dot {
  font-style: normal;
  background: var(--brand);
  color: #fff;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
}

.mode-switch {
  display: inline-flex;
  background: #f3f4f6;
  padding: 3px;
  border-radius: 9px;
  border: 1px solid var(--border);
}

.mode-switch button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  color: var(--text-dim);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.mode-switch button.active {
  background: #111827;
  color: #fff;
}

.icon-action {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: #fff;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.icon-action:hover {
  background: #f3f4f6;
  color: var(--text);
}

.container {
  max-width: 1280px;
  margin: 20px auto 0;
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* HERO SECTION */
.hero-grid {
  display: grid;
  grid-template-columns: 1.65fr 1fr;
  gap: 16px;
}

.hero-main {
  border-radius: 18px;
  padding: 28px 30px;
  background: linear-gradient(125deg, #111827 0%, #1f2937 55%, #374151 100%);
  color: #fff;
  display: grid;
  grid-template-columns: 1.2fr 0.85fr;
  gap: 20px;
  align-items: center;
  overflow: hidden;
  box-shadow: var(--shadow);
}

.hero-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(215, 0, 24, 0.25);
  border: 1px solid rgba(248, 113, 113, 0.45);
  color: #fecaca;
  margin-bottom: 12px;
}

.hero-copy h1 {
  margin: 0 0 10px;
  font-size: 28px;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.hero-copy p {
  margin: 0 0 20px;
  font-size: 14px;
  color: #d1d5db;
  line-height: 1.55;
}

.hero-cta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-hero-outline {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #fff;
}

.btn-hero-outline:hover {
  background: rgba(255, 255, 255, 0.2);
}

.hero-media {
  height: 220px;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.35);
}

.hero-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.side-banner {
  flex: 1;
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  transition: transform 0.16s ease;
  box-shadow: var(--shadow-sm);
}

.side-banner:hover {
  transform: translateY(-2px);
}

.sb-watch {
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  border: 1px solid #fed7aa;
}

.sb-gear {
  background: linear-gradient(135deg, #eff6ff, #dbeafe);
  border: 1px solid #bfdbfe;
}

.sb-kicker {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--brand);
}

.side-banner h3 {
  margin: 4px 0 4px;
  font-size: 16.5px;
  color: #111827;
}

.side-banner p {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}

.side-banner img {
  width: 92px;
  height: 92px;
  border-radius: 12px;
  object-fit: cover;
  flex-shrink: 0;
}

/* CATEGORY BAR */
.cat-bar {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.cat-tile {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: #fff;
  color: var(--text-muted);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.cat-tile:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.cat-tile.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  box-shadow: 0 6px 16px rgba(215, 0, 24, 0.22);
}

/* TOOLBAR */
.toolbar {
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.price-presets {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}

.preset-chip {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: #f9fafb;
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.preset-chip.active {
  background: #111827;
  border-color: #111827;
  color: #fff;
}

.clear-link {
  background: transparent;
  border: none;
  color: var(--brand);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
}

.sort-box {
  display: flex;
  align-items: center;
  gap: 12px;
}

.result-count {
  font-size: 13px;
  color: var(--text-muted);
}

.sort-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--border-strong);
  border-radius: 9px;
  background: #fff;
}

.sort-select {
  border: none;
  outline: none;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  cursor: pointer;
}

/* PRODUCT GRID 4 COLUMNS */
.product-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.product-card {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow);
  border-color: #cbd5e1;
}

.p-thumb {
  position: relative;
  height: 205px;
  padding: 14px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.p-thumb img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.28s ease;
}

.product-card:hover .p-thumb img {
  transform: scale(1.06);
}

.discount-ribbon {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  background: var(--brand);
  color: #fff;
  font-size: 11.5px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 6px;
}

.installment-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  background: rgba(255, 255, 255, 0.92);
  color: #111827;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.p-body {
  padding: 14px 15px 16px;
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 8px;
}

.p-brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.p-brand {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--primary);
}

.p-sku {
  font-size: 11px;
  color: var(--text-dim);
}

.p-title {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.38;
  font-weight: 700;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 40px;
}

.p-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.spec-chip {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 5px;
  background: #f3f4f6;
  color: #4b5563;
  font-weight: 500;
}

.p-price-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: auto;
  padding-top: 4px;
}

.sale-price {
  font-size: 19px;
  font-weight: 800;
  color: var(--brand);
}

.orig-price {
  font-size: 13px;
  color: #9ca3af;
  text-decoration: line-through;
}

.p-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.rating {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--text);
}

.rating small {
  color: var(--text-dim);
}

.release-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--text-dim);
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 5px;
}

.stock-pill {
  font-weight: 600;
  font-size: 11.5px;
}

.in-stock {
  color: var(--success);
}

.low-stock {
  color: var(--warning);
}

.buy-btn {
  width: 100%;
  padding: 9px;
  font-size: 13.5px;
  margin-top: 4px;
}

/* TABLES & OTHER TABS */
.stack-section {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.panel-card {
  overflow: hidden;
}

.panel-head {
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
}

.panel-head h2 {
  margin: 0;
  font-size: 16.5px;
}

.panel-head p {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}

.head-inline {
  display: flex;
  align-items: center;
  gap: 10px;
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.data-table th {
  text-align: left;
  padding: 12px 18px;
  font-size: 11.5px;
  text-transform: uppercase;
  color: var(--text-dim);
  background: #f9fafb;
  border-bottom: 1px solid var(--border);
}

.data-table td {
  padding: 13px 18px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}

.strong {
  font-weight: 700;
}

.price-red {
  color: var(--brand);
}

.muted {
  color: var(--text-dim);
  font-size: 12px;
}

.reason-sub {
  color: var(--text-muted);
  font-size: 12px;
  max-width: 280px;
  margin-top: 3px;
}

.empty-cell,
.empty-state {
  text-align: center;
  color: var(--text-muted);
  padding: 36px !important;
}

.inv-stock-grid {
  padding: 18px 22px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.stock-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 14px;
  border-radius: 12px;
  background: #f9fafb;
  border: 1px solid var(--border);
}

.stock-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wallet-hero {
  border-radius: 18px;
  padding: 26px;
  background: linear-gradient(135deg, #111827 0%, #1e293b 60%, #334155 100%);
  color: #fff;
  box-shadow: var(--shadow);
}

.wallet-top {
  display: flex;
  justify-content: space-between;
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 600;
}

.wallet-balance {
  font-size: 38px;
  font-weight: 800;
  margin: 12px 0 18px;
}

.topup-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.quick-chip {
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #fff;
  padding: 7px 13px;
  border-radius: 9px;
  font-weight: 600;
  cursor: pointer;
}

.custom-topup {
  display: inline-flex;
  gap: 8px;
  margin-left: auto;
}

.topup-input {
  width: 110px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 9px;
  color: #fff;
  padding: 6px 10px;
}

.toast-stack {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 360px;
}

.toast-item {
  padding: 13px 16px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-lg);
}

.toast-item strong {
  display: block;
  font-size: 13.5px;
  margin-bottom: 3px;
  color: var(--text);
}

.toast-item p {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-muted);
}

.toast-success {
  border-left: 4px solid var(--success);
}

.toast-error {
  border-left: 4px solid var(--danger);
}

.toast-warning {
  border-left: 4px solid var(--warning);
}

.toast-info {
  border-left: 4px solid var(--primary);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1140px) {
  .product-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .hero-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 820px) {
  .product-grid,
  .inv-stock-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .cat-bar {
    grid-template-columns: repeat(3, 1fr);
  }
  .hero-main {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .product-grid,
  .inv-stock-grid {
    grid-template-columns: 1fr;
  }
}
</style>
