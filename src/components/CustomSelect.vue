<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronDown, Check } from 'lucide-vue-next'

export interface SelectOption {
  value: string
  label: string
  sublabel?: string
}

const props = defineProps<{
  modelValue: string
  options: SelectOption[]
  prefix?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const isOpen = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const activeOption = computed(
  () => props.options.find((o) => o.value === props.modelValue) || props.options[0],
)

function choose(value: string) {
  emit('update:modelValue', value)
  isOpen.value = false
}

function onOutsideClick(event: MouseEvent) {
  if (!rootRef.value) return
  if (!rootRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<template>
  <div ref="rootRef" class="custom-select-root" :class="{ open: isOpen }">
    <button
      type="button"
      class="cs-trigger"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span class="cs-text">
        <span v-if="prefix" class="cs-prefix">{{ prefix }}</span>
        <strong>{{ activeOption?.label }}</strong>
      </span>
      <ChevronDown :size="16" class="cs-arrow" :class="{ rotated: isOpen }" />
    </button>

    <Transition name="dropdown-pop">
      <div v-if="isOpen" class="cs-menu shadow-lg">
        <button
          v-for="opt in options"
          :key="opt.value"
          type="button"
          class="cs-option"
          :class="{ selected: opt.value === modelValue }"
          @click="choose(opt.value)"
        >
          <div class="cs-opt-text">
            <span>{{ opt.label }}</span>
            <small v-if="opt.sublabel">{{ opt.sublabel }}</small>
          </div>
          <Check v-if="opt.value === modelValue" :size="15" class="cs-check" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.custom-select-root {
  position: relative;
  min-width: 210px;
}

.cs-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 13px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: #fff;
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.cs-trigger:hover {
  border-color: #9ca3af;
  background: #fafafa;
}

.custom-select-root.open .cs-trigger {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px rgba(215, 0, 24, 0.12);
}

.cs-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.cs-prefix {
  color: var(--text-dim);
  font-weight: 500;
}

.cs-arrow {
  color: var(--text-dim);
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.cs-arrow.rotated {
  transform: rotate(180deg);
  color: var(--brand);
}

.cs-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  min-width: 220px;
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 6px;
  z-index: 40;
}

.cs-option {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.cs-option:hover {
  background: #f3f4f6;
}

.cs-option.selected {
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 700;
}

.cs-opt-text small {
  display: block;
  font-size: 11px;
  color: var(--text-dim);
}

.cs-check {
  color: var(--brand);
  flex-shrink: 0;
}

.dropdown-pop-enter-active,
.dropdown-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}

.dropdown-pop-enter-from,
.dropdown-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>
