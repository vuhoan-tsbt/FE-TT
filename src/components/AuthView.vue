<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ShieldCheck, Sparkles, Server, ArrowRight, Lock, User, Mail, BadgeCheck, AlertCircle } from 'lucide-vue-next'
import type { AppMode, RegisterPayload } from '../types/saga'

const props = defineProps<{
  mode: AppMode
  loading: boolean
  serverFieldErrors: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'login', payload: { username: string; password: string }): void
  (e: 'register', payload: RegisterPayload): void
  (e: 'change-mode', mode: AppMode): void
}>()

const tab = ref<'login' | 'register'>('login')
const form = reactive({
  username: 'alice',
  email: 'alice@example.com',
  fullName: 'Nguyễn Minh An',
  password: 'Password123',
  confirmPassword: 'Password123',
})

const localErrors = reactive<Record<string, string>>({})

watch(tab, () => {
  Object.keys(localErrors).forEach((k) => delete localErrors[k])
})

const errors = computed(() => ({
  ...props.serverFieldErrors,
  ...localErrors,
}))

function validate(): boolean {
  Object.keys(localErrors).forEach((k) => delete localErrors[k])

  if (!form.username.trim()) {
    localErrors.username = 'Tên đăng nhập không được để trống'
  } else if (tab.value === 'register' && !/^[a-zA-Z0-9_]{3,30}$/.test(form.username.trim())) {
    localErrors.username = '3–30 ký tự, chỉ gồm chữ, số và dấu gạch dưới (_)'
  }

  if (tab.value === 'register') {
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      localErrors.fullName = 'Họ tên tối thiểu 2 ký tự'
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      localErrors.email = 'Email không đúng định dạng'
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/.test(form.password)) {
      localErrors.password = 'Tối thiểu 8 ký tự, có ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số'
    }
    if (form.password !== form.confirmPassword) {
      localErrors.confirmPassword = 'Mật khẩu xác nhận không khớp'
    }
  } else {
    if (!form.password) {
      localErrors.password = 'Vui lòng nhập mật khẩu'
    }
  }

  return Object.keys(localErrors).length === 0
}

function handleSubmit() {
  if (!validate()) return
  if (tab.value === 'login') {
    emit('login', { username: form.username.trim(), password: form.password })
  } else {
    emit('register', {
      username: form.username.trim(),
      email: form.email.trim(),
      fullName: form.fullName.trim(),
      password: form.password,
    })
  }
}
</script>

<template>
  <div class="auth-shell">
    <div class="auth-grid">
      <section class="auth-hero">
        <div class="brand-pill">
          <ShieldCheck :size="16" />
          <span>API Gateway · Auth JWT · Kafka Saga</span>
        </div>
        <h1>
          SagaPay <span class="gradient-text">Commerce &amp; Payment</span>
        </h1>
        <p class="hero-desc">
          Hệ thống phân hóa rõ 4 microservices: <strong>Auth/Gateway</strong> xác thực JWT,
          <strong>Order</strong> quản lý hàng hóa &amp; đặt hàng, <strong>Payment</strong> chuyển khoản STK &amp; trả callback,
          và <strong>Inventory</strong> giữ kho &amp; phát hành hóa đơn.
        </p>

        <div class="feature-list">
          <div class="feature-item">
            <span class="dot dot-indigo"></span>
            <div>
              <strong>Auth Service &amp; API Gateway</strong>
              <p>Validation chặt chẽ, cấp Access + Refresh Token Rotation, xác thực JWT tại Gateway.</p>
            </div>
          </div>
          <div class="feature-item">
            <span class="dot dot-emerald"></span>
            <div>
              <strong>Order → Kafka → Payment STK → Callback</strong>
              <p>Xem hàng hóa, lọc/tìm kiếm, đặt hàng nhập STK để chuyển thanh toán &amp; nhận callback về Order.</p>
            </div>
          </div>
          <div class="feature-item">
            <span class="dot dot-amber"></span>
            <div>
              <strong>Inventory &amp; Hóa đơn điện tử</strong>
              <p>Giữ tồn kho, xuất hóa đơn <code>INV-...</code> hoặc hủy + hoàn tiền tự động khi hết hàng.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="card auth-card">
        <div class="mode-switch">
          <button
            type="button"
            class="mode-btn"
            :class="{ active: props.mode === 'demo' }"
            @click="emit('change-mode', 'demo')"
          >
            <Sparkles :size="15" />
            Demo Simulator
          </button>
          <button
            type="button"
            class="mode-btn"
            :class="{ active: props.mode === 'live' }"
            @click="emit('change-mode', 'live')"
          >
            <Server :size="15" />
            Live Backend
          </button>
        </div>

        <div class="auth-tabs">
          <button type="button" :class="{ active: tab === 'login' }" @click="tab = 'login'">
            Đăng nhập
          </button>
          <button type="button" :class="{ active: tab === 'register' }" @click="tab = 'register'">
            Đăng ký tài khoản
          </button>
        </div>

        <form class="auth-form" novalidate @submit.prevent="handleSubmit">
          <template v-if="tab === 'register'">
            <label class="field">
              <span>Họ và tên</span>
              <div class="input-wrap">
                <BadgeCheck :size="16" class="input-icon" />
                <input
                  v-model="form.fullName"
                  class="input with-icon"
                  :class="{ 'input-error': errors.fullName }"
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <small v-if="errors.fullName" class="err-msg">
                <AlertCircle :size="13" /> {{ errors.fullName }}
              </small>
            </label>

            <label class="field">
              <span>Email</span>
              <div class="input-wrap">
                <Mail :size="16" class="input-icon" />
                <input
                  v-model="form.email"
                  type="email"
                  class="input with-icon"
                  :class="{ 'input-error': errors.email }"
                  placeholder="alice@example.com"
                />
              </div>
              <small v-if="errors.email" class="err-msg">
                <AlertCircle :size="13" /> {{ errors.email }}
              </small>
            </label>
          </template>

          <label class="field">
            <span>Tên đăng nhập</span>
            <div class="input-wrap">
              <User :size="16" class="input-icon" />
              <input
                v-model="form.username"
                class="input with-icon"
                :class="{ 'input-error': errors.username }"
                placeholder="alice"
              />
            </div>
            <small v-if="errors.username" class="err-msg">
              <AlertCircle :size="13" /> {{ errors.username }}
            </small>
          </label>

          <label class="field">
            <span>Mật khẩu</span>
            <div class="input-wrap">
              <Lock :size="16" class="input-icon" />
              <input
                v-model="form.password"
                type="password"
                class="input with-icon"
                :class="{ 'input-error': errors.password }"
                placeholder="Tối thiểu 8 ký tự (Hoa, thường, số)"
              />
            </div>
            <small v-if="errors.password" class="err-msg">
              <AlertCircle :size="13" /> {{ errors.password }}
            </small>
          </label>

          <label v-if="tab === 'register'" class="field">
            <span>Xác nhận mật khẩu</span>
            <div class="input-wrap">
              <Lock :size="16" class="input-icon" />
              <input
                v-model="form.confirmPassword"
                type="password"
                class="input with-icon"
                :class="{ 'input-error': errors.confirmPassword }"
                placeholder="Nhập lại mật khẩu"
              />
            </div>
            <small v-if="errors.confirmPassword" class="err-msg">
              <AlertCircle :size="13" /> {{ errors.confirmPassword }}
            </small>
          </label>

          <button type="submit" class="btn btn-primary submit-btn" :disabled="props.loading">
            <span>{{ props.loading ? 'Đang xác thực...' : tab === 'login' ? 'Đăng nhập & Nhận JWT' : 'Đăng ký & Nhận JWT' }}</span>
            <ArrowRight :size="16" />
          </button>
        </form>

        <p class="hint">
          <template v-if="props.mode === 'demo'">
            Đang ở <strong>Demo Mode</strong>: trải nghiệm đầy đủ giao diện, đặt hàng nhập STK &amp; hóa đơn ngay trên trình duyệt.
          </template>
          <template v-else>
            Đang ở <strong>Live Mode</strong>: gửi request tới <code>auth-service:8081</code> (validation chuẩn Bean Validation).
          </template>
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.auth-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
}

.auth-grid {
  width: 100%;
  max-width: 1060px;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 40px;
  align-items: center;
}

.brand-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--primary-soft);
  border: 1px solid rgba(99, 102, 241, 0.35);
  color: #a5b4fc;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 18px;
}

.auth-hero h1 {
  font-size: 40px;
  line-height: 1.12;
  margin: 0 0 14px;
  letter-spacing: -0.02em;
}

.gradient-text {
  background: linear-gradient(135deg, #818cf8, #22d3ee);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-desc {
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.65;
  margin: 0 0 26px;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.feature-item strong {
  display: block;
  font-size: 14.5px;
  margin-bottom: 3px;
}

.feature-item p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13.5px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

.dot-indigo {
  background: #818cf8;
  box-shadow: 0 0 12px #818cf8;
}

.dot-emerald {
  background: #34d399;
  box-shadow: 0 0 12px #34d399;
}

.dot-amber {
  background: #fbbf24;
  box-shadow: 0 0 12px #fbbf24;
}

.auth-card {
  padding: 26px;
}

.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  background: #f3f4f6;
  padding: 5px;
  border-radius: 12px;
  border: 1px solid var(--border);
  margin-bottom: 18px;
}

.mode-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 12px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.mode-btn.active {
  background: #111827;
  color: #fff;
}

.auth-tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  margin-bottom: 18px;
}

.auth-tabs button {
  flex: 1;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 10px 0;
  color: var(--text-muted);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}

.auth-tabs button.active {
  color: var(--brand);
  border-bottom-color: var(--brand);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.field span {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 5px;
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
}

.with-icon {
  padding-left: 38px;
}

.input-error {
  border-color: var(--danger) !important;
}

.err-msg {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #fb7185;
  font-size: 12px;
  margin-top: 5px;
}

.submit-btn {
  width: 100%;
  margin-top: 6px;
  padding: 12px;
}

.hint {
  margin: 16px 0 0;
  font-size: 12.5px;
  color: var(--text-muted);
  line-height: 1.5;
  text-align: center;
}

@media (max-width: 860px) {
  .auth-grid {
    grid-template-columns: 1fr;
  }
}
</style>
