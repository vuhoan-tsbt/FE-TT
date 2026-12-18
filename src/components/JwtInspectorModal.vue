<script setup lang="ts">
import { ref } from 'vue'
import { KeyRound, Copy, Check, RefreshCw, X } from 'lucide-vue-next'
import type { AuthResponse, DecodedJwtPayload } from '../types/saga'

const props = defineProps<{
  open: boolean
  auth: AuthResponse | null
  decoded: DecodedJwtPayload | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'refresh'): void
}>()

const copied = ref(false)

async function copyToken() {
  if (!props.auth?.accessToken) return
  await navigator.clipboard.writeText(props.auth.accessToken)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1800)
}

function formatEpoch(sec?: number): string {
  if (!sec) return '—'
  return new Date(sec * 1000).toLocaleString('vi-VN')
}
</script>

<template>
  <Transition name="modal-fade">
    <div v-if="open && auth" class="modal-backdrop" @click.self="emit('close')">
      <div class="card modal-box">
      <div class="modal-head">
        <div class="head-title">
          <KeyRound :size="18" class="icon-indigo" />
          <h3>JWT Inspector (HS256 Stateless Auth)</h3>
        </div>
        <button type="button" class="icon-btn" @click="emit('close')">
          <X :size="18" />
        </button>
      </div>

      <div class="modal-body">
        <div class="section">
          <div class="section-head">
            <span>Access Token (Bearer)</span>
            <button type="button" class="btn btn-ghost btn-sm" @click="copyToken">
              <Check v-if="copied" :size="14" />
              <Copy v-else :size="14" />
              {{ copied ? 'Đã copy' : 'Copy Token' }}
            </button>
          </div>
          <div class="token-box mono">{{ auth.accessToken }}</div>
        </div>

        <div class="section">
          <div class="section-head">
            <span>Decoded Payload Claims</span>
            <span class="badge badge-info">{{ decoded?.tokenType || 'ACCESS' }}</span>
          </div>
          <pre class="json-box mono">{{ JSON.stringify(decoded, null, 2) }}</pre>
        </div>

        <div class="meta-row">
          <div>
            <span class="meta-label">Issued At</span>
            <strong>{{ formatEpoch(decoded?.iat) }}</strong>
          </div>
          <div>
            <span class="meta-label">Expires At</span>
            <strong>{{ formatEpoch(decoded?.exp) }}</strong>
          </div>
        </div>
      </div>

      <div class="modal-foot">
        <button type="button" class="btn btn-primary" @click="emit('refresh')">
          <RefreshCw :size="15" />
          Refresh Access Token
        </button>
        <button type="button" class="btn btn-ghost" @click="emit('close')">Đóng</button>
      </div>
    </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 50;
}

.modal-box {
  width: 100%;
  max-width: 640px;
  overflow: hidden;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
}

.head-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.head-title h3 {
  margin: 0;
  font-size: 16px;
}

.icon-indigo {
  color: #818cf8;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
}

.icon-btn:hover {
  background: rgba(148, 163, 184, 0.14);
  color: #fff;
}

.modal-body {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}

.token-box {
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
  font-size: 12px;
  color: #1d4ed8;
  word-break: break-all;
  max-height: 110px;
  overflow-y: auto;
}

.json-box {
  margin: 0;
  background: #111827;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
  font-size: 12.5px;
  color: #67e8f9;
  overflow-x: auto;
}

.meta-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.meta-row > div {
  background: #f9fafb;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
}

.meta-label {
  display: block;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 22px;
  border-top: 1px solid var(--border);
}
</style>
