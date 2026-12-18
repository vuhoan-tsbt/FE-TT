<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  X,
  ShoppingBag,
  Landmark,
  ArrowLeft,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Check,
  Star,
  ShieldCheck,
  Truck,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-vue-next'
import { formatReleaseDate, getDiscountPercent, getProductGallery, getProductMeta } from '../data/catalogMeta'
import type { CreateOrderPayload, Product } from '../types/saga'

const props = defineProps<{
  product: Product | null
  availableStock: number
  walletBalance: number
  defaultHolderName: string
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm-payment', payload: CreateOrderPayload): void
}>()

const step = ref<'detail' | 'payment'>('detail')
const activeImgIdx = ref(0)
const quantity = ref(1)
const bankForm = reactive({
  bankCode: 'VCB',
  bankAccountNumber: '190368889999',
  accountHolderName: '',
})
const errors = reactive<Record<string, string>>({})

const BANKS = [
  { code: 'VCB', name: 'Vietcombank', badgeColor: '#006a4e', bgSoft: '#ecfdf5' },
  { code: 'TCB', name: 'Techcombank', badgeColor: '#d70018', bgSoft: '#fef2f2' },
  { code: 'MB', name: 'MB Bank', badgeColor: '#1d4ed8', bgSoft: '#eff6ff' },
  { code: 'BIDV', name: 'BIDV', badgeColor: '#0f766e', bgSoft: '#f0fdfa' },
  { code: 'TPB', name: 'TPBank', badgeColor: '#6d28d9', bgSoft: '#f5f3ff' },
  { code: 'ACB', name: 'ACB', badgeColor: '#0284c7', bgSoft: '#f0f9ff' },
]

watch(
  () => props.product,
  (p) => {
    if (p) {
      step.value = 'detail'
      activeImgIdx.value = 0
      quantity.value = 1
      bankForm.accountHolderName = props.defaultHolderName || 'NGUYEN MINH AN'
      Object.keys(errors).forEach((k) => delete errors[k])
    }
  },
)

const meta = computed(() => (props.product ? getProductMeta(props.product) : null))
const gallery = computed(() => (props.product ? getProductGallery(props.product) : []))
const activeImage = computed(() => gallery.value[activeImgIdx.value] || gallery.value[0] || null)

function prevImage() {
  if (gallery.value.length <= 1) return
  activeImgIdx.value = (activeImgIdx.value - 1 + gallery.value.length) % gallery.value.length
}

function nextImage() {
  if (gallery.value.length <= 1) return
  activeImgIdx.value = (activeImgIdx.value + 1) % gallery.value.length
}
const discount = computed(() =>
  props.product && meta.value ? getDiscountPercent(props.product.price, meta.value.originalPrice) : 0,
)
const totalAmount = computed(() =>
  props.product ? Number((props.product.price * quantity.value).toFixed(2)) : 0,
)

function decQty() {
  if (quantity.value > 1) quantity.value--
}

function incQty() {
  quantity.value++
}

function goToPaymentStep() {
  if (quantity.value < 1) return
  step.value = 'payment'
}

function validateAndSubmit() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!/^[0-9]{6,20}$/.test(bankForm.bankAccountNumber.trim())) {
    errors.bankAccountNumber = 'Số tài khoản phải gồm từ 6 đến 20 chữ số'
  }
  if (!bankForm.accountHolderName.trim() || bankForm.accountHolderName.trim().length < 2) {
    errors.accountHolderName = 'Vui lòng nhập tên chủ tài khoản'
  }
  if (Object.keys(errors).length > 0 || !props.product) return

  emit('confirm-payment', {
    productCode: props.product.productCode,
    quantity: quantity.value,
    bankCode: bankForm.bankCode,
    bankAccountNumber: bankForm.bankAccountNumber.trim(),
    accountHolderName: bankForm.accountHolderName.trim(),
  })
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80'

function onImgError(e: Event) {
  const img = e.target as HTMLImageElement
  if (img && img.src !== FALLBACK_IMG) {
    img.src = FALLBACK_IMG
  }
}

function formatMoney(v: number) {
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}
</script>

<template>
  <Transition name="modal-fade">
    <div v-if="product && meta" class="modal-backdrop" @click.self="emit('close')">
      <div class="card modal-box" :class="{ wide: step === 'detail' }">
        <div class="modal-head">
          <div class="head-left">
            <button v-if="step === 'payment'" type="button" class="icon-btn" @click="step = 'detail'">
              <ArrowLeft :size="18" />
            </button>
            <div>
              <h3>{{ step === 'detail' ? product.name : 'Thanh toán chuyển khoản ngân hàng (STK)' }}</h3>
              <span class="mono sub-code">
                {{ meta.brand }} · {{ product.productCode }} · Ra mắt: {{ formatReleaseDate(product.releaseDate) }}
              </span>
            </div>
          </div>
          <button type="button" class="icon-btn" @click="emit('close')">
            <X :size="18" />
          </button>
        </div>

        <!-- STEP 1: E-COMMERCE PRODUCT DETAIL WITH 3-IMAGE GALLERY -->
        <div v-if="step === 'detail'" class="detail-layout">
          <div class="gallery-col">
            <div class="detail-media" :style="{ background: meta.accentBg }">
              <span v-if="discount > 0" class="discount-tag">-{{ discount }}%</span>
              <span class="img-counter">{{ activeImgIdx + 1 }} / {{ gallery.length }}</span>
              <img
                :src="activeImage?.imageUrl || meta.imageUrl"
                :alt="activeImage?.caption || product.name"
                @error="onImgError"
              />
              <button v-if="gallery.length > 1" type="button" class="nav-arrow nav-prev" @click="prevImage">
                <ChevronLeft :size="18" />
              </button>
              <button v-if="gallery.length > 1" type="button" class="nav-arrow nav-next" @click="nextImage">
                <ChevronRight :size="18" />
              </button>
              <div v-if="activeImage?.caption" class="img-caption">{{ activeImage.caption }}</div>
            </div>

            <div v-if="gallery.length > 1" class="thumb-strip">
              <button
                v-for="(img, idx) in gallery"
                :key="img.imageUrl + idx"
                type="button"
                class="thumb-btn"
                :class="{ active: idx === activeImgIdx }"
                @click="activeImgIdx = idx"
              >
                <img :src="img.imageUrl" :alt="img.caption || product.name" @error="onImgError" />
              </button>
            </div>
          </div>

          <div class="detail-info">
            <div class="d-flex align-items-center justify-content-between">
              <span class="star-box">
                <Star :size="14" fill="#f59e0b" color="#f59e0b" />
                <strong>{{ meta.rating }}</strong> ({{ meta.soldCount }} đã bán)
              </span>
              <span
                class="badge"
                :class="availableStock > 2 ? 'badge-success' : availableStock > 0 ? 'badge-warning' : 'badge-danger'"
              >
                Kho còn: {{ availableStock }} sp
              </span>
            </div>

            <div class="price-box">
              <strong class="sale-price">{{ formatMoney(product.price) }}</strong>
              <span class="orig-price">{{ formatMoney(meta.originalPrice) }}</span>
              <span v-if="discount > 0" class="save-badge">Tiết kiệm {{ formatMoney(meta.originalPrice - product.price) }}</span>
            </div>

            <p class="desc">{{ product.description }}</p>

            <div class="specs-box">
              <span>Thông số kỹ thuật</span>
              <p>{{ product.specs }}</p>
            </div>

            <div class="perks">
              <span><ShieldCheck :size="15" color="#059669" /> Bảo hành chính hãng 12 tháng · 1 đổi 1 trong 30 ngày</span>
              <span><Truck :size="15" color="#2563eb" /> Freeship toàn quốc · Xuất hóa đơn VAT điện tử</span>
            </div>

            <div class="qty-row">
              <div>
                <strong>Số lượng đặt mua</strong>
                <small>Nhập &gt; {{ availableStock }} để test hoàn tiền tự động khi hết kho</small>
              </div>
              <div class="stepper">
                <button type="button" class="stepper-btn" :disabled="quantity <= 1" @click="decQty">
                  <Minus :size="14" />
                </button>
                <input v-model.number="quantity" type="number" min="1" class="stepper-input" />
                <button type="button" class="stepper-btn" @click="incQty">
                  <Plus :size="14" />
                </button>
              </div>
            </div>

            <div class="summary-bar">
              <span>Tạm tính ({{ quantity }} sản phẩm)</span>
              <strong>{{ formatMoney(totalAmount) }}</strong>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-1">
              <button type="button" class="btn btn-ghost" @click="emit('close')">Đóng</button>
              <button type="button" class="btn btn-brand" @click="goToPaymentStep">
                <ShoppingBag :size="16" />
                Đặt hàng &amp; Thanh toán
              </button>
            </div>
          </div>
        </div>

        <!-- STEP 2: BANK STK PAYMENT WITH VISUAL BANK CARDS -->
        <form v-else class="modal-body" novalidate @submit.prevent="validateAndSubmit">
          <div class="order-mini">
            <img :src="meta.imageUrl" :alt="product.name" class="mini-img" />
            <div class="mini-info">
              <strong>{{ product.name }} × {{ quantity }}</strong>
              <span>Số dư ví liên kết: <strong>{{ formatMoney(walletBalance) }}</strong></span>
            </div>
            <strong class="mini-total">{{ formatMoney(totalAmount) }}</strong>
          </div>

          <div class="field">
            <span class="field-label">Chọn ngân hàng thanh toán</span>
            <div class="bank-grid">
              <button
                v-for="b in BANKS"
                :key="b.code"
                type="button"
                class="bank-tile"
                :class="{ selected: bankForm.bankCode === b.code }"
                @click="bankForm.bankCode = b.code"
              >
                <span class="bank-badge" :style="{ background: b.badgeColor }">{{ b.code }}</span>
                <span class="bank-name">{{ b.name }}</span>
                <span v-if="bankForm.bankCode === b.code" class="bank-check">
                  <Check :size="13" />
                </span>
              </button>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <label class="field w-100">
                <span class="field-label">Số tài khoản (STK)</span>
                <div class="input-wrap">
                  <Landmark :size="16" class="input-icon" />
                  <input
                    v-model="bankForm.bankAccountNumber"
                    class="form-control with-icon mono"
                    :class="{ 'is-invalid': errors.bankAccountNumber }"
                    placeholder="VD: 190368889999"
                  />
                </div>
                <small v-if="errors.bankAccountNumber" class="err-msg">
                  <AlertCircle :size="13" /> {{ errors.bankAccountNumber }}
                </small>
              </label>
            </div>

            <div class="col-md-6">
              <label class="field w-100">
                <span class="field-label">Tên chủ tài khoản</span>
                <input
                  v-model="bankForm.accountHolderName"
                  class="form-control"
                  :class="{ 'is-invalid': errors.accountHolderName }"
                  placeholder="NGUYEN VAN A"
                />
                <small v-if="errors.accountHolderName" class="err-msg">
                  <AlertCircle :size="13" /> {{ errors.accountHolderName }}
                </small>
              </label>
            </div>
          </div>

          <div class="demo-tips">
            <CheckCircle2 :size="15" class="flex-shrink-0 mt-1" />
            <div>
              Đơn hàng sẽ chạy qua <strong>Kafka → Payment STK → Callback về Order → Inventory xuất Hóa đơn</strong>.
              Nhập STK bắt đầu bằng <code>0000</code> để mô phỏng ngân hàng từ chối.
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-1">
            <button type="button" class="btn btn-ghost" @click="step = 'detail'">Quay lại</button>
            <button type="submit" class="btn btn-brand" :disabled="loading">
              <CreditCard :size="16" />
              {{ loading ? 'Đang gửi sang Kafka...' : `Xác nhận thanh toán ${formatMoney(totalAmount)}` }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.58);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 1050;
}

.modal-box {
  width: 100%;
  max-width: 600px;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

.modal-box.wide {
  max-width: 840px;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 22px;
  border-bottom: 1px solid var(--border);
  background: #fff;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.head-left h3 {
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
}

.sub-code {
  font-size: 12px;
  color: var(--text-dim);
}

.icon-btn {
  background: #f3f4f6;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 6px;
  border-radius: 8px;
  transition: all 0.15s ease;
}

.icon-btn:hover {
  background: #e5e7eb;
  color: var(--text);
}

.detail-layout {
  display: grid;
  grid-template-columns: 0.95fr 1.15fr;
  gap: 22px;
  padding: 22px;
}

.gallery-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.detail-media {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  border: 1px solid var(--border);
}

.detail-media img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.img-counter {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(17, 24, 39, 0.75);
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}

.nav-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(255, 255, 255, 0.9);
  color: #111827;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.12);
}

.nav-prev {
  left: 10px;
}

.nav-next {
  right: 10px;
}

.img-caption {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, rgba(17, 24, 39, 0.8));
  color: #fff;
  font-size: 12px;
  padding: 16px 12px 8px;
  text-align: center;
}

.thumb-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.thumb-btn {
  height: 74px;
  border-radius: 10px;
  border: 2px solid var(--border);
  background: #f8fafc;
  padding: 4px;
  overflow: hidden;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.thumb-btn:hover {
  border-color: #9ca3af;
}

.thumb-btn.active {
  border-color: var(--brand);
  box-shadow: 0 0 0 2px rgba(215, 0, 24, 0.15);
}

.thumb-btn img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.discount-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  background: var(--brand);
  color: #fff;
  font-weight: 800;
  font-size: 12.5px;
  padding: 4px 10px;
  border-radius: 7px;
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.star-box {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--text-muted);
}

.price-box {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.sale-price {
  font-size: 28px;
  font-weight: 800;
  color: var(--brand);
}

.orig-price {
  font-size: 15px;
  color: #9ca3af;
  text-decoration: line-through;
}

.save-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--brand);
  background: var(--brand-soft);
  padding: 2px 8px;
  border-radius: 6px;
}

.desc {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-muted);
  line-height: 1.55;
}

.specs-box {
  padding: 11px 13px;
  border-radius: 10px;
  background: #f9fafb;
  border: 1px solid var(--border);
}

.specs-box span {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-dim);
  margin-bottom: 4px;
}

.specs-box p {
  margin: 0;
  font-size: 13px;
  color: var(--text);
}

.perks {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-muted);
}

.perks span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.qty-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.qty-row strong {
  display: block;
  font-size: 13.5px;
}

.qty-row small {
  color: var(--text-dim);
  font-size: 12px;
}

/* Quantity Stepper */
.stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
}

.stepper-btn {
  width: 34px;
  height: 36px;
  border: none;
  background: #f9fafb;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.14s ease;
}

.stepper-btn:hover:not(:disabled) {
  background: #e5e7eb;
}

.stepper-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.stepper-input {
  width: 46px;
  height: 36px;
  border: none;
  border-left: 1px solid var(--border);
  border-right: 1px solid var(--border);
  text-align: center;
  font-weight: 700;
  font-size: 14px;
  outline: none;
  -moz-appearance: textfield;
}

.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.summary-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 14px;
  border-radius: 10px;
  background: var(--brand-soft);
  border: 1px solid #fecaca;
}

.summary-bar strong {
  font-size: 20px;
  color: var(--brand);
}

.modal-body {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.order-mini {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 13px;
  border-radius: 11px;
  background: #f9fafb;
  border: 1px solid var(--border);
}

.mini-img {
  width: 50px;
  height: 50px;
  border-radius: 9px;
  object-fit: cover;
}

.mini-info {
  flex: 1;
}

.mini-info span {
  display: block;
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}

.mini-total {
  font-size: 18px;
  color: var(--brand);
}

.field-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}

/* Visual Bank Card Selector */
.bank-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.bank-tile {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: #fff;
  cursor: pointer;
  transition: all 0.16s ease;
  text-align: left;
}

.bank-tile:hover {
  border-color: #9ca3af;
  background: #f9fafb;
}

.bank-tile.selected {
  border-color: var(--brand);
  background: var(--brand-soft);
  box-shadow: 0 0 0 2px rgba(215, 0, 24, 0.12);
}

.bank-badge {
  font-size: 10.5px;
  font-weight: 800;
  color: #fff;
  padding: 4px 6px;
  border-radius: 6px;
  min-width: 38px;
  text-align: center;
  flex-shrink: 0;
}

.bank-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text);
}

.bank-check {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--brand);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(215, 0, 24, 0.35);
}

.input-wrap {
  position: relative;
}

.input-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  z-index: 2;
}

.with-icon {
  padding-left: 38px;
}

.err-msg {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--danger);
  font-size: 12px;
  margin-top: 4px;
}

.demo-tips {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--primary-soft);
  border: 1px solid #bfdbfe;
  color: #1e40af;
  font-size: 12.5px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .detail-layout {
    grid-template-columns: 1fr;
  }
  .detail-media {
    min-height: 200px;
  }
  .bank-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
