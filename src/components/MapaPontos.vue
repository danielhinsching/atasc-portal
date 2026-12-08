<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { temLocalizacao, type PontoMapa } from '../lib/mapa'

// Mapa local de Santa Catarina em SVG (limites municipais do IBGE): não depende de serviço de mapas nem de internet.
const props = withDefaults(defineProps<{ pontos: PontoMapa[]; selecionadoId?: string; altura?: string; lazy?: boolean }>(), { altura: 'h-80 md:h-[480px]', lazy: false })
const emit = defineEmits<{ selecionar: [id: string] }>()

type Dados = typeof import('../data/mapa-sc')
const dados = ref<Dados | null>(null)
const caixa = ref<HTMLElement | null>(null)
let observador: IntersectionObserver | null = null

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// Enquadramento (viewBox) com zoom e arrastar.
const vb = ref({ x: 0, y: 0, w: 1000, h: 700 })
const ZOOM_MAX = 12
const zoom = computed(() => 1000 / vb.value.w)
const viewBox = computed(() => `${vb.value.x} ${vb.value.y} ${vb.value.w} ${vb.value.h}`)
const escalaPonto = computed(() => 1 / Math.sqrt(zoom.value))

const comLoc = computed(() => props.pontos.filter(temLocalizacao))
const pinos = computed(() => {
  if (!dados.value) return []
  return comLoc.value.map((p) => {
    const [x, y] = dados.value!.projetar(p.lat, p.lng)
    return { p, x, y }
  })
})

// Municípios que têm algum ponto ficam realçados.
const realcados = computed(() => {
  const s = new Set<string>()
  for (const p of props.pontos) {
    s.add(norm(p.titulo.replace(/^Núcleo de /, '')))
    if (p.subtitulo) s.add(norm(p.subtitulo.split(' · ')[0].replace(/ \(não organizado\)$/, '')))
  }
  return s
})

const selecionado = ref<string | undefined>(props.selecionadoId)
const pontoSel = computed(() => pinos.value.find((n) => n.p.id === selecionado.value))

function enquadrar() {
  const d = dados.value
  if (!d) return
  const alvo = pinos.value
  if (!alvo.length) { vb.value = { x: 0, y: 0, w: d.mapaSC.largura, h: d.mapaSC.altura }; return }
  // Mostra o estado inteiro: o mapa de SC já cabe bem e dá noção de onde ficam os núcleos.
  vb.value = { x: 0, y: 0, w: d.mapaSC.largura, h: d.mapaSC.altura }
}

function definirZoom(fator: number, cx?: number, cy?: number) {
  const d = dados.value
  if (!d) return
  const v = vb.value
  const w = Math.min(d.mapaSC.largura, Math.max(d.mapaSC.largura / ZOOM_MAX, v.w / fator))
  const h = w * (d.mapaSC.altura / d.mapaSC.largura)
  const px = cx ?? v.x + v.w / 2, py = cy ?? v.y + v.h / 2
  const x = px - ((px - v.x) / v.w) * w
  const y = py - ((py - v.y) / v.h) * h
  vb.value = limitar({ x, y, w, h })
}
function limitar(v: { x: number; y: number; w: number; h: number }) {
  const d = dados.value!
  return { ...v, x: Math.min(Math.max(v.x, -20), d.mapaSC.largura - v.w + 20), y: Math.min(Math.max(v.y, -20), d.mapaSC.altura - v.h + 20) }
}
function focar(x: number, y: number, fator = 4) {
  const d = dados.value
  if (!d) return
  const w = d.mapaSC.largura / fator
  const h = w * (d.mapaSC.altura / d.mapaSC.largura)
  vb.value = limitar({ x: x - w / 2, y: y - h / 2, w, h })
}

// Arrastar para mover (mouse e toque).
const svg = ref<SVGSVGElement | null>(null)
let arrasto: { x: number; y: number; vx: number; vy: number; moveu: boolean } | null = null
function aoApertar(e: PointerEvent) {
  if ((e.target as Element).closest('[data-pino]')) return
  arrasto = { x: e.clientX, y: e.clientY, vx: vb.value.x, vy: vb.value.y, moveu: false }
  svg.value?.setPointerCapture(e.pointerId)
}
function aoMover(e: PointerEvent) {
  if (!arrasto || !svg.value) return
  const r = svg.value.getBoundingClientRect()
  const dx = ((e.clientX - arrasto.x) / r.width) * vb.value.w
  const dy = ((e.clientY - arrasto.y) / r.height) * vb.value.h
  if (Math.abs(e.clientX - arrasto.x) + Math.abs(e.clientY - arrasto.y) > 3) arrasto.moveu = true
  if (zoom.value > 1.01) vb.value = limitar({ ...vb.value, x: arrasto.vx - dx, y: arrasto.vy - dy })
}
function aoSoltar() { arrasto = null }

function escolher(id: string) {
  selecionado.value = id
  emit('selecionar', id)
}
function fechar() { selecionado.value = undefined }

watch(() => props.selecionadoId, (id) => {
  selecionado.value = id
  const n = pinos.value.find((q) => q.p.id === id)
  if (n) focar(n.x, n.y, Math.max(zoom.value, 3))
})
watch(pinos, () => { if (dados.value && !selecionado.value) enquadrar() })

async function carregar() {
  if (dados.value) return
  dados.value = await import('../data/mapa-sc')
  enquadrar()
  const n = pinos.value.find((q) => q.p.id === props.selecionadoId)
  if (n) focar(n.x, n.y, 3)
}
onMounted(() => {
  if (!props.lazy || typeof IntersectionObserver === 'undefined' || !caixa.value) return void carregar()
  observador = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { observador?.disconnect(); void carregar() } }, { rootMargin: '300px' })
  observador.observe(caixa.value)
})
onBeforeUnmount(() => observador?.disconnect())
</script>

<template>
  <div ref="caixa" class="relative overflow-hidden rounded-card bg-[#e8f1f4] shadow-card" :class="altura">
    <svg v-if="dados" ref="svg" :viewBox="viewBox" class="size-full select-none" :class="zoom > 1.01 ? 'cursor-grab touch-none' : 'touch-pan-y'" role="region" aria-label="Mapa de Santa Catarina"
      preserveAspectRatio="xMidYMid meet" @pointerdown="aoApertar" @pointermove="aoMover" @pointerup="aoSoltar" @pointercancel="aoSoltar" @click.self="fechar">
      <g stroke="#fff" stroke-width="0.6" stroke-linejoin="round">
        <path v-for="[nome, d] in dados.municipiosSC" :key="nome" :d="d" :fill="realcados.has(norm(nome)) ? '#9fd3b4' : '#dcebe1'"><title>{{ nome }}</title></path>
      </g>
      <g v-for="n in pinos" :key="n.p.id" data-pino role="button" tabindex="0" :aria-label="n.p.titulo" class="cursor-pointer outline-none"
        :transform="`translate(${n.x} ${n.y}) scale(${escalaPonto})`" @click.stop="escolher(n.p.id)" @keydown.enter.prevent="escolher(n.p.id)" @keydown.space.prevent="escolher(n.p.id)">
        <title>{{ n.p.titulo }}</title>
        <circle v-if="n.p.destaque" r="15" fill="#d35400" fill-opacity=".25" />
        <circle :r="n.p.destaque ? 9 : 6.5" :fill="n.p.destaque ? '#d35400' : '#008447'" stroke="#fff" stroke-width="2.5" />
        <circle v-if="n.p.id === selecionado" :r="n.p.destaque ? 15 : 12" fill="none" stroke="#003b1f" stroke-width="2.5" />
      </g>
    </svg>
    <p v-else class="flex size-full items-center justify-center text-sm text-suave" role="status">Carregando o mapa…</p>

    <div v-if="dados" class="absolute right-2 top-2 flex flex-col gap-1">
      <button type="button" class="flex size-9 items-center justify-center rounded bg-white text-lg font-bold text-escura shadow hover:bg-slate-50 disabled:opacity-40" aria-label="Aproximar" :disabled="zoom >= ZOOM_MAX - 0.01" @click="definirZoom(1.6)">+</button>
      <button type="button" class="flex size-9 items-center justify-center rounded bg-white text-lg font-bold text-escura shadow hover:bg-slate-50 disabled:opacity-40" aria-label="Afastar" :disabled="zoom <= 1.01" @click="definirZoom(1 / 1.6)">−</button>
    </div>

    <div v-if="pontoSel" class="absolute inset-x-2 bottom-2 max-w-sm rounded-card bg-white p-3 text-sm shadow-lg" role="status">
      <button type="button" class="absolute right-2 top-1 text-lg text-suave hover:text-texto" aria-label="Fechar" @click="fechar">×</button>
      <img v-if="pontoSel.p.foto" :src="pontoSel.p.foto" :alt="`Fachada: ${pontoSel.p.titulo}`" class="mb-2 h-24 w-full rounded object-cover" />
      <strong class="block pr-5 font-titulo">{{ pontoSel.p.titulo }}</strong>
      <span v-if="pontoSel.p.subtitulo" class="block text-suave">{{ pontoSel.p.subtitulo }}</span>
      <span v-if="pontoSel.p.contato" class="block text-suave">{{ pontoSel.p.contato }}</span>
    </div>
  </div>
</template>
