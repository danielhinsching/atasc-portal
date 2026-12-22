<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Carrossel que passa sozinho a cada poucos segundos. Pausa quando a pessoa aponta, toca ou foca nele, com a aba
// em segundo plano, ou se ela pediu menos movimento no sistema; setas, bolinhas e arrastar continuam funcionando.
const props = withDefaults(defineProps<{ rotulo: string; total: number; intervalo?: number }>(), { intervalo: 5000 })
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
const pausado = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
function passar() {
  if (pausado.value || document.hidden || props.total < 2) return
  ir(atual.value >= props.total - 1 ? 0 : atual.value + 1)
}
onMounted(() => {
  const reduz = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduz && props.total > 1) timer = setInterval(passar, props.intervalo)
})
onBeforeUnmount(() => { cancelAnimationFrame(quadro); clearInterval(timer) })
</script>

<template>
  <div class="overflow-hidden rounded-card bg-white shadow-card" role="region" aria-roledescription="carrossel" :aria-label="rotulo"
    @mouseenter="pausado = true" @mouseleave="pausado = false" @focusin="pausado = true" @focusout="pausado = false" @touchstart.passive="pausado = true" @touchend.passive="pausado = false">
    <div ref="trilho" aria-live="off" class="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" @scroll.passive="aoRolar">
      <slot />
    </div>
    <div v-if="total > 1" class="flex items-center justify-center gap-3 py-1.5">
      <button type="button" class="flex size-11 items-center justify-center rounded-full text-lg leading-none text-primaria hover:bg-primaria/10 disabled:opacity-30" aria-label="Anterior" :disabled="atual <= 0" @click="ir(atual - 1)">‹</button>
      <span class="flex gap-1.5"><button v-for="i in total" :key="i" type="button" class="relative size-2 rounded-full before:absolute before:-inset-3 before:content-['']" :class="i - 1 === atual ? 'bg-primaria' : 'bg-linha'" :aria-label="`Ir para o item ${i}`" :aria-current="i - 1 === atual" @click="ir(i - 1)" /></span>
      <button type="button" class="flex size-11 items-center justify-center rounded-full text-lg leading-none text-primaria hover:bg-primaria/10 disabled:opacity-30" aria-label="Próximo" :disabled="atual >= total - 1" @click="ir(atual + 1)">›</button>
    </div>
  </div>
</template>
