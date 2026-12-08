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
  <div class="overflow-hidden rounded-card bg-white shadow-card" role="region" aria-roledescription="carrossel" :aria-label="rotulo">
    <div ref="trilho" class="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" @scroll.passive="aoRolar">
      <slot />
    </div>
    <div v-if="total > 1" class="flex items-center justify-center gap-3 py-1.5">
      <button type="button" class="flex size-7 items-center justify-center rounded-full text-lg leading-none text-primaria hover:bg-primaria/10 disabled:opacity-30" aria-label="Anterior" :disabled="atual <= 0" @click="ir(atual - 1)">‹</button>
      <span class="flex gap-1.5"><button v-for="i in total" :key="i" type="button" class="size-2 rounded-full" :class="i - 1 === atual ? 'bg-primaria' : 'bg-linha'" :aria-label="`Ir para o item ${i}`" :aria-current="i - 1 === atual" @click="ir(i - 1)" /></span>
      <button type="button" class="flex size-7 items-center justify-center rounded-full text-lg leading-none text-primaria hover:bg-primaria/10 disabled:opacity-30" aria-label="Próximo" :disabled="atual >= total - 1" @click="ir(atual + 1)">›</button>
    </div>
  </div>
</template>
