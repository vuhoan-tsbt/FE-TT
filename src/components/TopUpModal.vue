<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  X,
  Wallet,
  Landmark,
  Check,
  PlusCircle,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  currentBalance: number
  defaultHolderName: string
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm-topup', payload: { amount: number; sourceLabel: string }): void
}>()

interface SavedAccount {
  id: string
  bankCode: string
  bankName: string
  accountNumber: string
  holderName: string
  color: string
}

const SAVED_ACCOUNTS: SavedAccount[] = [
  {
    id: 'vcb-1',
    bankCode: 'VCB',
    bankName: 'Vietcombank',
    accountNumber: '190368889999',
    holderName: 'NGUYEN MINH AN',
    color: '#006a4e',
  },
  {
    id: 'tcb-1',
    bankCode: 'TCB',
    bankName: 'Techcombank',
    accountNumber: '190388886868',
    holderName: 'NGUYEN MINH AN',
    color: '#d70018',
  },
  {
    id: 'mb-1',
    bankCode: 'MB',
    bankName: 'MB Bank',
    accountNumber: '0988662026',
    holderName: 'NGUYEN MINH AN',
    color: '#1d4ed8',
  },
]

const OTHER_BANKS = [
  { code: 'VCB', name: 'Vietcombank', color: '#006a4e' },
  { code: 'TCB', name: 'Techcombank', color: '#d70018' },
  { code: 'MB', name: 'MB Bank', color: '#1d4ed8' },
  { code: 'BIDV', name: 'BIDV', color: '#0f766e' },
  { code: 'TPB', name: 'TPBank', color: '#6d28d9' },
  { code: 'ACB', name: 'ACB', color: '#0284c7' },
]

const PRESET_AMOUNTS = [100, 500, 1000, 2000, 5000]

const amount = ref<number>(1000)
const selectedAccountId = ref<string>('vcb-1')
const customBank = reactive({
  bankCode: 'BIDV',
  accountNumber: '',
  holderName: '',
})
const errors = reactive<Record<string, string>>({})

watch(
  () => props.open,
  (val) => {
    if (val) {
      amount.value = 1000
      selectedAccountId.value = 'vcb-1'
      customBank.holderName = props.defaultHolderName || 'NGUYEN MINH AN'
      customBank.accountNumber = ''
      Object.keys(errors).forEach((k) => delete errors[k])
    }
  },
)

const isCustomAccount = computed(() => selectedAccountId.value === 'custom')
const balanceAfter = computed(() =>
  Number((props.currentBalance + (Number(amount.value) > 0 ? Number(amount.value) : 0)).toFixed(2)),
)

function validateAndSubmit() {
  Object.keys(errors).forEach((k) => delete errors[k])

  if (!amount.value || Number.isNaN(amount.value) || amount.value < 1) {
    errors.amount = 'Số tiền nạp tối thiểu là $1'
  } else if (amount.value > 1000000) {
    errors.amount = 'Số tiền nạp tối đa mỗi lần là $1,000,000'
  }

  let sourceLabel = ''
  if (isCustomAccount.value) {
    if (!/^[0-9]{6,20}$/.test(customBank.accountNumber.trim())) {
      errors.accountNumber = 'Số tài khoản phải gồm 6–20 chữ số'
    }
    if (!customBank.holderName.trim() || customBank.holderName.trim().length < 2) {
      errors.holderName = 'Vui lòng nhập tên chủ tài khoản'
    }
    sourceLabel = `${customBank.bankCode} (${customBank.accountNumber.trim()})`
  } else {
    const acc = SAVED_ACCOUNTS.find((a) => a.id === selectedAccountId.value)
    sourceLabel = acc ? `${acc.bankName} (${acc.accountNumber})` : 'Ngân hàng liên kết'
  }

  if (Object.keys(errors).length > 0) return

  emit('confirm-topup', {
    amount: Number(amount.value),
    sourceLabel,
  })
}

function formatMoney(v: number) {
  return `$${Number(v ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
</script>

<template>
  <Transition name="modal-fade">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <form class="card modal-box" novalidate @submit.prevent="validateAndSubmit">
        <!-- Fixed Header -->
        <div class="modal-head">
          <div class="head-left">
            <div class="head-icon">
              <Wallet :size="18" />
            </div>
            <div>
              <h3>Nạp tiền vào ví SagaPay</h3>
              <span>Chọn tài khoản nguồn và nhập số tiền muốn nạp</span>
            </div>
          </div>
          <button type="button" class="icon-btn" @click="emit('close')">
            <X :size="18" />
          </button>
        </div>

        <!-- Scrollable 2-Column Body -->
        <div class="modal-body-grid">
          <!-- Left Column: Balance & Amount -->
          <div class="col-pane">
            <div class="balance-preview">
              <div>
                <small>Số dư hiện tại</small>
                <strong>{{ formatMoney(currentBalance) }}</strong>
              </div>
              <ArrowRight :size="18" class="arrow-ico" />
              <div class="text-end">
                <small>Sau khi nạp</small>
                <strong class="after-val">{{ formatMoney(balanceAfter) }}</strong>
              </div>
            </div>

            <div>
              <label class="field-label">Số tiền cần nạp (USD)</label>
              <div class="input-group">
                <span class="input-group-text fw-bold bg-light">$</span>
                <input
                  v-model.number="amount"
                  type="number"
                  min="1"
                  step="50"
                  class="form-control amount-input"
                  :class="{ 'is-invalid': errors.amount }"
                  placeholder="Nhập số tiền..."
                />
              </div>
              <small v-if="errors.amount" class="err-msg">
                <AlertCircle :size="13" /> {{ errors.amount }}
              </small>

              <div class="preset-row">
                <button
                  v-for="val in PRESET_AMOUNTS"
                  :key="val"
                  type="button"
                  class="amt-chip"
                  :class="{ active: amount === val }"
                  @click="amount = val"
                >
                  +${{ val.toLocaleString('en-US') }}
                </button>
              </div>
            </div>

            <div class="security-note mt-auto">
              <ShieldCheck :size="16" class="flex-shrink-0" />
              <span>Xác thực bảo mật JWT · Cộng số dư tức thì vào <code>payment-service</code>.</span>
            </div>
          </div>

          <!-- Right Column: Bank Source Selection -->
          <div class="col-pane">
            <label class="field-label">Chọn tài khoản nạp tiền</label>
            <div class="account-list">
              <button
                v-for="acc in SAVED_ACCOUNTS"
                :key="acc.id"
                type="button"
                class="account-card"
                :class="{ selected: selectedAccountId === acc.id }"
                @click="selectedAccountId = acc.id"
              >
                <span class="bank-pill" :style="{ background: acc.color }">{{ acc.bankCode }}</span>
                <div class="acc-info">
                  <strong>{{ acc.bankName }}</strong>
                  <span class="mono">{{ acc.accountNumber }} · {{ defaultHolderName || acc.holderName }}</span>
                </div>
                <span class="radio-mark" :class="{ checked: selectedAccountId === acc.id }">
                  <Check v-if="selectedAccountId === acc.id" :size="13" />
                </span>
              </button>

              <button
                type="button"
                class="account-card"
                :class="{ selected: isCustomAccount }"
                @click="selectedAccountId = 'custom'"
              >
                <span class="bank-pill other-pill"><PlusCircle :size="15" /></span>
                <div class="acc-info">
                  <strong>Tài khoản ngân hàng khác</strong>
                  <span>Nhập số tài khoản ngân hàng mới</span>
                </div>
                <span class="radio-mark" :class="{ checked: isCustomAccount }">
                  <Check v-if="isCustomAccount" :size="13" />
                </span>
              </button>
            </div>

            <div v-if="isCustomAccount" class="custom-bank-panel">
              <div class="mini-bank-grid">
                <button
                  v-for="b in OTHER_BANKS"
                  :key="b.code"
                  type="button"
                  class="mini-bank-btn"
                  :class="{ active: customBank.bankCode === b.code }"
                  @click="customBank.bankCode = b.code"
                >
                  <span class="mini-dot" :style="{ background: b.color }"></span>
                  {{ b.code }}
                </button>
              </div>

              <div class="row g-2 mt-1">
                <div class="col-sm-6">
                  <div class="input-wrap">
                    <Landmark :size="14" class="input-icon" />
                    <input
                      v-model="customBank.accountNumber"
                      class="form-control form-control-sm with-icon mono"
                      :class="{ 'is-invalid': errors.accountNumber }"
                      placeholder="STK (6–20 số)"
                    />
                  </div>
                  <small v-if="errors.accountNumber" class="err-msg">
                    <AlertCircle :size="12" /> {{ errors.accountNumber }}
                  </small>
                </div>
                <div class="col-sm-6">
                  <input
                    v-model="customBank.holderName"
                    class="form-control form-control-sm"
                    :class="{ 'is-invalid': errors.holderName }"
                    placeholder="Tên chủ tài khoản"
                  />
                  <small v-if="errors.holderName" class="err-msg">
                    <AlertCircle :size="12" /> {{ errors.holderName }}
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Fixed Footer -->
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" @click="emit('close')">Hủy</button>
          <button type="submit" class="btn btn-brand px-4" :disabled="loading">
            <Wallet :size="16" />
            {{ loading ? 'Đang xử lý...' : `Xác nhận nạp ${formatMoney(amount > 0 ? amount : 0)}` }}
          </button>
        </div>
      </form>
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
  padding: 24px 16px;
  z-index: 1050;
}

/* Always fits cleanly at 70% viewport width & max 70% viewport height across screens */
.modal-box {
  width: min(70vw, 880px);
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border);
  background: #fff;
  flex-shrink: 0;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 11px;
}

.head-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--brand-soft);
  color: var(--brand);
  display: flex;
  align-items: center;
  justify-content: center;
}

.head-left h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.head-left span {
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
}

.icon-btn:hover {
  background: #e5e7eb;
  color: var(--text);
}

.modal-body-grid {
  padding: 18px 20px;
  display: grid;
  grid-template-columns: 1fr 1.08fr;
  gap: 20px;
  overflow-y: auto;
  flex: 1;
}

.col-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.balance-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 15px;
  border-radius: 12px;
  background: linear-gradient(135deg, #111827, #1e293b);
  color: #fff;
}

.balance-preview small {
  display: block;
  font-size: 11px;
  color: #9ca3af;
}

.balance-preview strong {
  font-size: 17px;
}

.after-val {
  color: #34d399;
}

.arrow-ico {
  color: #6b7280;
}

.field-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.amount-input {
  font-size: 18px;
  font-weight: 800;
  color: var(--brand);
}

.preset-row {
  display: flex;
  gap: 7px;
  margin-top: 9px;
  flex-wrap: wrap;
}

.amt-chip {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: #fff;
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}

.amt-chip:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.amt-chip.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.account-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.account-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;
}

.account-card:hover {
  border-color: #9ca3af;
  background: #f9fafb;
}

.account-card.selected {
  border-color: var(--brand);
  background: var(--brand-soft);
}

.bank-pill {
  min-width: 42px;
  height: 30px;
  border-radius: 7px;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.other-pill {
  background: #e5e7eb;
  color: #374151;
}

.acc-info {
  flex: 1;
  min-width: 0;
}

.acc-info strong {
  display: block;
  font-size: 13px;
  color: var(--text);
}

.acc-info span {
  display: block;
  font-size: 11.5px;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.radio-mark {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid #d1d5db;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.radio-mark.checked {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.custom-bank-panel {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f9fafb;
  border: 1px solid var(--border);
}

.mini-bank-grid {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.mini-bank-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 7px;
  border: 1px solid var(--border-strong);
  background: #fff;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}

.mini-bank-btn.active {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
}

.mini-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.input-wrap {
  position: relative;
}

.input-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  z-index: 2;
}

.with-icon {
  padding-left: 30px;
}

.err-msg {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--danger);
  font-size: 12px;
  margin-top: 4px;
}

.security-note {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 9px;
  background: var(--success-soft);
  border: 1px solid #a7f3d0;
  color: var(--success);
  font-size: 12px;
}

.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 13px 20px;
  border-top: 1px solid var(--border);
  background: #fafafa;
  flex-shrink: 0;
}

@media (max-width: 820px) {
  .modal-box {
    width: 92vw;
    max-height: 82vh;
  }
  .modal-body-grid {
    grid-template-columns: 1fr;
  }
}
</style>
