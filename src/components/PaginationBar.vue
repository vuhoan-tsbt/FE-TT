<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next'
import CustomSelect from './CustomSelect.vue'

const props = withDefaults(
  defineProps<{
    page: number
    size: number
    totalElements: number
    totalPages: number
    sizeOptions?: number[]
    itemLabel?: string
  }>(),
  {
    sizeOptions: () => [12, 24, 48],
    itemLabel: 'mục',
  },
)

const emit = defineEmits<{
  (e: 'change-page', page: number): void
  (e: 'change-size', size: number): void
}>()

const rangeText = computed(() => {
  if (props.totalElements === 0) return `0 ${props.itemLabel}`
  const start = props.page * props.size + 1
  const end = Math.min((props.page + 1) * props.size, props.totalElements)
  return `${start}–${end} trên ${props.totalElements.toLocaleString('vi-VN')} ${props.itemLabel}`
})

const selectSizeOptions = computed(() =>
  props.sizeOptions.map((n) => ({ value: String(n), label: `${n} / trang` })),
)

const visiblePages = computed<(number | 'ellipsis-left' | 'ellipsis-right')[]>(() => {
  const total = props.totalPages
  const current = props.page
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i)
  }
  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [0]
  if (current > 2) pages.push('ellipsis-left')
  const start = Math.max(1, current - 1)
  const end = Math.min(total - 2, current + 1)
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  if (current < total - 3) pages.push('ellipsis-right')
  pages.push(total - 1)
  return pages
})

function goTo(p: number) {
  if (p < 0 || p >= props.totalPages || p === props.page) return
  emit('change-page', p)
}
</script>

<template>
  <div v-if="totalElements > 0" class="pg-bar">
    <div class="pg-info">
      Hiển thị <strong>{{ rangeText }}</strong>
    </div>

    <div class="pg-controls">
      <div v-if="sizeOptions.length > 1" class="pg-size">
        <CustomSelect
          :model-value="String(size)"
          :options="selectSizeOptions"
          @update:model-value="(val) => emit('change-size', Number(val))"
        />
      </div>

      <nav v-if="totalPages > 1" aria-label="Pagination">
        <ul class="pagination pagination-sm mb-0 pg-list">
          <li class="page-item" :class="{ disabled: page === 0 }">
            <button type="button" class="page-link" title="Trang đầu" @click="goTo(0)">
              <ChevronsLeft :size="14" />
            </button>
          </li>
          <li class="page-item" :class="{ disabled: page === 0 }">
            <button type="button" class="page-link" title="Trang trước" @click="goTo(page - 1)">
              <ChevronLeft :size="14" />
            </button>
          </li>

          <li
            v-for="(item, idx) in visiblePages"
            :key="`${item}-${idx}`"
            class="page-item"
            :class="{ active: item === page, disabled: typeof item !== 'number' }"
          >
            <span v-if="typeof item !== 'number'" class="page-link pg-dots">…</span>
            <button v-else type="button" class="page-link" @click="goTo(item)">
              {{ item + 1 }}
            </button>
          </li>

          <li class="page-item" :class="{ disabled: page >= totalPages - 1 }">
            <button type="button" class="page-link" title="Trang sau" @click="goTo(page + 1)">
              <ChevronRight :size="14" />
            </button>
          </li>
          <li class="page-item" :class="{ disabled: page >= totalPages - 1 }">
            <button type="button" class="page-link" title="Trang cuối" @click="goTo(totalPages - 1)">
              <ChevronsRight :size="14" />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.pg-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  flex-wrap: wrap;
}

.pg-info {
  font-size: 13px;
  color: var(--text-muted);
}

.pg-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.pg-size :deep(.custom-select-root) {
  min-width: 125px;
}

.pg-list {
  gap: 4px;
}

.pg-list .page-link {
  border-radius: 8px !important;
  border: 1px solid var(--border);
  color: var(--text);
  font-weight: 600;
  min-width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  transition: all 0.15s ease;
}

.pg-list .page-link:hover {
  background: #f3f4f6;
  border-color: var(--border-strong);
  color: var(--brand);
}

.pg-list .page-item.active .page-link {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  box-shadow: 0 4px 10px rgba(215, 0, 24, 0.25);
}

.pg-list .page-item.disabled .page-link {
  background: #f9fafb;
  color: #9ca3af;
  border-color: #f1f5f9;
}

.pg-dots {
  border: none !important;
  background: transparent !important;
}
</style>
