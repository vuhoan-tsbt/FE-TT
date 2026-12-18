<script setup lang="ts">
import { CheckCircle2, XCircle, RotateCcw, Loader2, Circle, Radio } from 'lucide-vue-next'
import type { SagaStep } from '../types/saga'

defineProps<{
  steps: SagaStep[]
  activeOrderId: string | null
}>()
</script>

<template>
  <section class="card saga-panel">
    <div class="panel-header">
      <div class="title-group">
        <div class="live-dot"><Radio :size="16" /></div>
        <div>
          <h2>Theo dõi giao dịch trực tiếp (Kafka Saga + Payment Callback)</h2>
          <p>Order Outbox → Payment STK &amp; Callback → Inventory Xuất hóa đơn → Kết quả</p>
        </div>
      </div>
      <div v-if="activeOrderId" class="order-chip mono">
        Order #{{ activeOrderId.slice(0, 8).toUpperCase() }}
      </div>
    </div>

    <div class="steps-grid">
      <div
        v-for="(step, idx) in steps"
        :key="step.id"
        class="step-card"
        :class="[`state-${step.state}`, { 'pulse-active': step.state === 'active' }]"
      >
        <div class="step-top">
          <div class="step-icon">
            <CheckCircle2 v-if="step.state === 'success'" :size="17" />
            <XCircle v-else-if="step.state === 'failed'" :size="17" />
            <RotateCcw v-else-if="step.state === 'compensated'" :size="17" />
            <Loader2 v-else-if="step.state === 'active'" :size="17" class="spin" />
            <Circle v-else :size="17" />
          </div>
          <span class="topic-pill mono">{{ step.topic }}</span>
        </div>

        <h3>{{ step.title }}</h3>
        <p class="step-detail">{{ step.detail }}</p>

        <div v-if="idx < steps.length - 1" class="connector" aria-hidden="true">→</div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.saga-panel {
  padding: 18px 20px;
  border-left: 4px solid var(--brand);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 11px;
}

.live-dot {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--brand-soft);
  color: var(--brand);
  display: flex;
  align-items: center;
  justify-content: center;
}

.title-group h2 {
  margin: 0;
  font-size: 15.5px;
}

.title-group p {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--text-muted);
}

.order-chip {
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 8px;
  background: #111827;
  color: #fff;
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.step-card {
  position: relative;
  padding: 13px 14px;
  border-radius: 12px;
  background: #f9fafb;
  border: 1px solid var(--border);
  transition: all 0.2s ease;
}

.step-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
}

.step-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #e5e7eb;
  color: var(--text-muted);
}

.topic-pill {
  font-size: 10.5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid var(--border);
  color: var(--text-dim);
}

.step-card h3 {
  margin: 0 0 4px;
  font-size: 13.5px;
}

.step-detail {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--text-muted);
}

.connector {
  position: absolute;
  right: -12px;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
  font-weight: 700;
  z-index: 2;
}

.state-active {
  border-color: #93c5fd;
  background: #eff6ff;
}

.state-active .step-icon {
  background: #2563eb;
  color: #fff;
}

.state-success {
  border-color: #6ee7b7;
  background: #ecfdf5;
}

.state-success .step-icon {
  background: #059669;
  color: #fff;
}

.state-failed {
  border-color: #fca5a5;
  background: #fef2f2;
}

.state-failed .step-icon {
  background: #dc2626;
  color: #fff;
}

.state-compensated {
  border-color: #fcd34d;
  background: #fffbeb;
}

.state-compensated .step-icon {
  background: #d97706;
  color: #fff;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1024px) {
  .steps-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .connector {
    display: none;
  }
}

@media (max-width: 600px) {
  .steps-grid {
    grid-template-columns: 1fr;
  }
}
</style>
