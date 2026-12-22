<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Noticia } from '../data'

// Carrossel de destaques (só notícias): setas grandes nas laterais, bolinhas e arrastar no celular.
// Passa sozinho a cada 6 s; pausa ao apontar, tocar ou focar, com a aba em segundo plano ou com "menos movimento" ligado.
const props = withDefaults(defineProps<{ itens: Noticia[]; intervalo?: number }>(), { intervalo: 6000 })
const trilho = ref<HTMLElement | null>(null)
const atual = ref(0)
const pausado = ref(false)
let quadro = 0
let timer: ReturnType<typeof setInterval> | undefined

const reduz = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
function aoRolar() {
  cancelAnimationFrame(quadro)
  quadro = requestAnimationFrame(() => {
    const t = trilho.value
    if (t && t.clientWidth) atual.value = Math.round(t.scrollLeft / t.clientWidth)
  })
}
function ir(i: number) {
  const n = props.itens.length
  const alvo = (i + n) % n // dá a volta: depois do último volta ao primeiro
  atual.value = alvo
  const t = trilho.value
  if (t && typeof t.scrollTo === 'function') t.scrollTo({ left: alvo * t.clientWidth, behavior: reduz() ? 'auto' : 'smooth' })
}
function passar() {
  if (pausado.value || document.hidden || props.itens.length < 2) return
  ir(atual.value + 1)
}
onMounted(() => { if (!reduz() && props.itens.length > 1) timer = setInterval(passar, props.intervalo) })
onBeforeUnmount(() => { cancelAnimationFrame(quadro); clearInterval(timer) })
</script>

<template>
  <section v-if="itens.length" class="group relative overflow-hidden rounded-card bg-escura text-white shadow-card" role="region" aria-roledescription="carrossel" aria-label="Destaques"
    @mouseenter="pausado = true" @mouseleave="pausado = false" @focusin="pausado = true" @focusout="pausado = false" @touchstart.passive="pausado = true" @touchend.passive="pausado = false">
    <div ref="trilho" aria-live="off" class="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" @scroll.passive="aoRolar">
      <article v-for="(item, i) in itens" :key="item.slug" class="relative min-h-72 w-full shrink-0 snap-center md:min-h-96" :aria-label="`${i + 1} de ${itens.length}`" :aria-hidden="i !== atual">
        <img v-if="item.capa" :src="item.capa" alt="" class="absolute inset-0 size-full object-cover" :loading="i === 0 ? 'eager' : 'lazy'" />
        <div class="absolute inset-0 bg-gradient-to-t from-escura via-escura/70 to-escura/10" />
        <div class="relative flex min-h-72 flex-col justify-end gap-2 px-14 pb-12 pt-6 md:min-h-96 md:px-20 md:pb-14">
          <span class="text-xs font-bold uppercase tracking-wide text-destaque">Notícia</span>
          <h2 class="line-clamp-3 max-w-2xl font-titulo text-2xl font-extrabold md:text-4xl">{{ item.titulo }}</h2>
          <p class="line-clamp-2 max-w-2xl text-sm text-white/85 md:text-base">{{ item.resumo }}</p>
          <RouterLink :to="`/noticias/${item.slug}`" :tabindex="i === atual ? 0 : -1" class="mt-2 inline-flex min-h-11 w-fit items-center rounded-full bg-destaque px-6 font-titulo text-xs font-extrabold uppercase text-escura">Ler notícia</RouterLink>
        </div>
      </article>
    </div>
    <template v-if="itens.length > 1">
      <button type="button" aria-label="Notícia anterior" class="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-3xl leading-none text-white backdrop-blur hover:bg-black/65 md:left-4 md:size-12" @click="ir(atual - 1)"><span aria-hidden="true" class="-mt-1">‹</span></button>
      <button type="button" aria-label="Próxima notícia" class="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-3xl leading-none text-white backdrop-blur hover:bg-black/65 md:right-4 md:size-12" @click="ir(atual + 1)"><span aria-hidden="true" class="-mt-1">›</span></button>
      <div class="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1" role="group" aria-label="Escolher destaque">
        <button v-for="(_, i) in itens" :key="i" type="button" class="flex size-11 items-center justify-center" :aria-label="`Ir para a notícia ${i + 1}`" :aria-current="i === atual" @click="ir(i)"><span class="size-2.5 rounded-full border border-white" :class="i === atual ? 'bg-white' : 'bg-transparent'" /></button>
      </div>
    </template>
  </section>
</template>
