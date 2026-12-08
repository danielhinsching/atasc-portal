<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

// Carrossel só manual (setas, bolinhas e arrastar): sem rotação automática, conforme o contrato.
defineProps<{ rotulo: string; total: number }>()
const trilho = ref<HTMLElement | null>(null)
const atual = ref(0)
let quadro = 0

function aoRolar() {
  cancelAnimationFrame(quadro)
  quadro = requestAnimationFrame(() => {
    const t = trilho.value
    if (t && t.clientWidth) atual.value = Math.round(t.scrollLeft / t.clientWidth)
  })
}
function ir(i: number) {
  const t = trilho.value
  if (t) t.scrollTo({ left: i * t.clientWidth, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
onBeforeUnmount(() => cancelAnimationFrame(quadro))
</script>

<template>
  <div class="relative overflow-hidden rounded-card shadow-card" role="region" aria-roledescription="carrossel" :aria-label="rotulo">
    <div ref="trilho" class="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" @scroll.passive="aoRolar">
      <slot />
    </div>
    <template v-if="total > 1">
      <button type="button" class="absolute left-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-base text-white hover:bg-black/65 disabled:opacity-0" aria-label="Anterior" :disabled="atual <= 0" @click="ir(atual - 1)">‹</button>
      <button type="button" class="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-base text-white hover:bg-black/65 disabled:opacity-0" aria-label="Próximo" :disabled="atual >= total - 1" @click="ir(atual + 1)">›</button>
      <div class="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 justify-center gap-1.5 rounded-full bg-black/35 px-2 py-1">
        <span v-for="i in total" :key="i" class="pointer-events-auto size-2 rounded-full" :class="i - 1 === atual ? 'bg-white' : 'bg-white/50'" />
      </div>
    </template>
  </div>
</template>
