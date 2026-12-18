<script setup lang="ts">
import { FileText, X, CheckCircle2, XCircle, Landmark } from 'lucide-vue-next'
import type { Invoice } from '../types/saga'

defineProps<{
  invoice: Invoice | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function formatMoney(v: number) {
  return `$${Number(v ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('vi-VN')
}
</script>

<template>
  <Transition name="modal-fade">
    <div v-if="invoice" class="modal-backdrop" @click.self="emit('close')">
      <div class="card invoice-modal">
      <div class="inv-head">
        <div class="head-left">
          <FileText :size="20" class="icon-cyan" />
          <div>
            <h3>Hóa đơn điện tử (inventory-service)</h3>
            <span class="mono inv-no">{{ invoice.invoiceNumber }}</span>
          </div>
        </div>
        <button type="button" class="icon-btn" @click="emit('close')">
          <X :size="18" />
        </button>
      </div>

      <div class="inv-body">
        <div class="status-banner" :class="invoice.status === 'ISSUED' ? 'banner-ok' : 'banner-void'">
          <CheckCircle2 v-if="invoice.status === 'ISSUED'" :size="18" />
          <XCircle v-else :size="18" />
          <div>
            <strong>{{ invoice.status === 'ISSUED' ? 'HÓA ĐƠN HỢP LỆ (ISSUED)' : 'HÓA ĐƠN ĐÃ HỦY (VOIDED)' }}</strong>
            <p>{{ invoice.note || '—' }}</p>
          </div>
        </div>

        <div class="meta-grid">
          <div>
            <span>Khách hàng</span>
            <strong>{{ invoice.username }} (User #{{ invoice.userId }})</strong>
          </div>
          <div>
            <span>Thời gian phát hành</span>
            <strong>{{ formatDateTime(invoice.issuedAt) }}</strong>
          </div>
          <div>
            <span>Mã đơn hàng</span>
            <strong class="mono">{{ invoice.orderId }}</strong>
          </div>
          <div>
            <span>Mã giao dịch Callback</span>
            <strong class="mono">{{ invoice.paymentTransactionRef || '—' }}</strong>
          </div>
        </div>

        <div class="bank-strip">
          <Landmark :size="16" />
          <span>
            Thanh toán qua: <strong>{{ invoice.bankCode || 'WALLET' }}</strong>
            — STK: <code class="mono">{{ invoice.bankAccountNumber || '—' }}</code>
          </span>
        </div>

        <table class="inv-table">
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>SL</th>
              <th>Đơn giá</th>
              <th class="right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>{{ invoice.productName }}</strong>
                <div class="mono code-sub">{{ invoice.productCode }}</div>
              </td>
              <td>{{ invoice.quantity }}</td>
              <td>{{ formatMoney(invoice.unitPrice) }}</td>
              <td class="right strong">{{ formatMoney(invoice.totalAmount) }}</td>
            </tr>
          </tbody>
        </table>

        <div class="inv-total">
          <span>Tổng cộng thanh toán</span>
          <strong>{{ formatMoney(invoice.totalAmount) }}</strong>
        </div>
      </div>

      <div class="inv-foot">
        <button type="button" class="btn btn-primary" @click="emit('close')">Đóng hóa đơn</button>
      </div>
    </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.62);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 50;
}

.invoice-modal {
  width: 100%;
  max-width: 620px;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

.inv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.head-left h3 {
  margin: 0;
  font-size: 16px;
}

.inv-no {
  font-size: 12.5px;
  color: var(--primary);
  font-weight: 700;
}

.icon-cyan {
  color: var(--primary);
}

.icon-btn {
  background: #f3f4f6;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 5px;
  border-radius: 8px;
}

.inv-body {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
}

.status-banner strong {
  display: block;
  font-size: 13px;
}

.status-banner p {
  margin: 3px 0 0;
  font-size: 12.5px;
}

.banner-ok {
  background: var(--success-soft);
  border: 1px solid #a7f3d0;
  color: var(--success);
}

.banner-void {
  background: var(--danger-soft);
  border: 1px solid #fecaca;
  color: var(--danger);
}

.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.meta-grid > div {
  background: #f9fafb;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
}

.meta-grid span {
  display: block;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-bottom: 3px;
}

.meta-grid strong {
  font-size: 12.5px;
  word-break: break-all;
}

.bank-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--primary-soft);
  border: 1px solid #bfdbfe;
  font-size: 13px;
  color: #1e40af;
}

.inv-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.inv-table th {
  text-align: left;
  padding: 9px 10px;
  font-size: 11.5px;
  text-transform: uppercase;
  color: var(--text-dim);
  background: #f9fafb;
  border-bottom: 1px solid var(--border);
}

.inv-table td {
  padding: 11px 10px;
  border-bottom: 1px solid var(--border);
}

.code-sub {
  font-size: 11.5px;
  color: var(--text-muted);
}

.right {
  text-align: right !important;
}

.strong {
  font-weight: 700;
}

.inv-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 15px;
}

.inv-total strong {
  font-size: 22px;
  color: var(--brand);
}

.inv-foot {
  display: flex;
  justify-content: flex-end;
  padding: 14px 22px;
  border-top: 1px solid var(--border);
}
</style>
