<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { cliente } from '../../lib/supabase'

type Etapa = 'chegou' | 'acompanhamento' | 'inscricao_completa' | 'vinculado'
interface Filiacao { id: string; nome: string; email: string; telefone: string | null; cidade: string | null; mensagem: string | null; etapa: Etapa; observacoes: string | null; criado_em: string }
const ETAPAS: { id: Etapa; rotulo: string; dica: string; ponto: string }[] = [
  { id: 'chegou', rotulo: 'Chegou', dica: 'Pedido novo pelo site', ponto: 'bg-sky-500' },
  { id: 'acompanhamento', rotulo: 'Em acompanhamento', dica: 'Equipe já entrou em contato', ponto: 'bg-amber-500' },
  { id: 'inscricao_completa', rotulo: 'Inscrição completa', dica: 'Dados e documentos ok', ponto: 'bg-violet-500' },
  { id: 'vinculado', rotulo: 'Vinculado', dica: 'Já é associado', ponto: 'bg-green-600' },
]
const itens = ref<Filiacao[]>([])
const carregando = ref(true)
const erro = ref('')
const por = computed(() => Object.fromEntries(ETAPAS.map((e) => [e.id, itens.value.filter((i) => i.etapa === e.id)])) as Record<Etapa, Filiacao[]>)

async function carregar() {
  const { data, error } = await cliente().from('filiacoes').select('*').order('criado_em', { ascending: false })
  if (error) erro.value = error.message
  itens.value = (data as Filiacao[]) ?? []
  carregando.value = false
}
onMounted(carregar)

async function irPara(i: Filiacao, etapa: Etapa) {
  if (i.etapa === etapa) return
  const antes = i.etapa
  i.etapa = etapa // move na hora; volta se o banco recusar
  const { error } = await cliente().from('filiacoes').update({ etapa }).eq('id', i.id)
  if (error) { i.etapa = antes; erro.value = error.message }
}
function mover(i: Filiacao, passo: 1 | -1) {
  const nova = ETAPAS[ETAPAS.findIndex((e) => e.id === i.etapa) + passo]
  if (nova) void irPara(i, nova.id)
}

const arrastando = ref<string | null>(null)
const sobre = ref<Etapa | null>(null)
function aoArrastar(e: DragEvent, i: Filiacao) {
  arrastando.value = i.id
  e.dataTransfer?.setData('text/plain', i.id)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function aoSoltar(etapa: Etapa) {
  const i = itens.value.find((x) => x.id === arrastando.value)
  sobre.value = null; arrastando.value = null
  if (i) void irPara(i, etapa)
}

const soNumeros = (t: string) => t.replace(/\D/g, '')
const zap = (i: Filiacao) => `https://wa.me/55${soNumeros(i.telefone ?? '').replace(/^55/, '')}?text=${encodeURIComponent(`Olá, ${i.nome.split(' ')[0]}! Aqui é da ATASC. Recebemos o seu interesse em se filiar e queremos ajudar a concluir a sua filiação.`)}`
const ha = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`
}

const copiado = ref<string | null>(null)
async function copiarEmail(i: Filiacao) {
  try { await navigator.clipboard.writeText(i.email) } catch {
    const t = document.createElement('textarea'); t.value = i.email; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
  }
  copiado.value = i.id
  setTimeout(() => { if (copiado.value === i.id) copiado.value = null }, 1800)
}

const abertas = ref<Set<string>>(new Set())
function alternarNota(i: Filiacao) { abertas.value.has(i.id) ? abertas.value.delete(i.id) : abertas.value.add(i.id) }
async function salvarObs(i: Filiacao) {
  const { error } = await cliente().from('filiacoes').update({ observacoes: i.observacoes?.trim() || null }).eq('id', i.id)
  if (error) erro.value = error.message
}
const btn = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold'
</script>

<template>
  <section class="flex flex-col">
    <div class="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <h1 class="font-titulo text-2xl font-extrabold text-escura">Filiações</h1>
      <p class="text-sm text-suave">Arraste os cartões entre as colunas conforme a equipe avança. E-mail automático: desativado por enquanto.</p>
    </div>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <p v-if="carregando" class="text-suave">Carregando…</p>

    <div v-else class="-mx-4 flex h-[calc(100dvh-11rem)] min-h-[440px] snap-x gap-3 overflow-x-auto px-4 pb-3 md:-mx-8 md:px-8">
      <div
        v-for="(e, n) in ETAPAS" :key="e.id" :data-coluna="e.id"
        class="flex w-[300px] shrink-0 snap-start flex-col rounded-xl border bg-[#eceff3] transition-colors sm:w-[320px]"
        :class="sobre === e.id ? 'border-primaria ring-2 ring-primaria/30' : 'border-linha'"
        @dragover.prevent="sobre = e.id" @dragleave.self="sobre = sobre === e.id ? null : sobre" @drop.prevent="aoSoltar(e.id)"
      >
        <header class="flex items-center gap-2 px-3 pt-3">
          <span class="h-2.5 w-2.5 rounded-full" :class="e.ponto" aria-hidden="true" />
          <h2 class="font-titulo text-sm font-bold">{{ e.rotulo }}</h2>
          <span class="rounded-full bg-black/10 px-2 text-xs font-semibold">{{ por[e.id].length }}</span>
        </header>
        <p class="px-3 pb-2 pl-[1.65rem] text-xs text-suave">{{ e.dica }}</p>

        <ul class="flex-1 space-y-2 overflow-y-auto px-2 pb-2">
          <li
            v-for="i in por[e.id]" :key="i.id" draggable="true" data-card
            class="cursor-grab rounded-lg border border-linha bg-white p-3 shadow-sm hover:border-primaria/50 active:cursor-grabbing" :class="arrastando === i.id ? 'opacity-40' : ''"
            @dragstart="aoArrastar($event, i)" @dragend="arrastando = null; sobre = null"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="min-w-0 font-semibold leading-snug">{{ i.nome }}</p>
              <span class="shrink-0 text-[11px] text-suave">{{ ha(i.criado_em) }}</span>
            </div>
            <p v-if="i.cidade" class="text-xs text-suave">{{ i.cidade }}</p>
            <p v-if="i.telefone" class="mt-1 text-sm font-semibold tabular-nums">{{ i.telefone }}</p>
            <p class="truncate text-xs text-suave" :title="i.email">{{ i.email }}</p>
            <p v-if="i.mensagem" class="mt-2 line-clamp-2 rounded bg-fundo px-2 py-1 text-xs italic text-suave">“{{ i.mensagem }}”</p>

            <div class="mt-3 flex flex-wrap gap-2">
              <a v-if="i.telefone" :href="zap(i)" target="_blank" rel="noopener" draggable="false" :class="[btn, 'bg-[#25d366] text-white hover:brightness-95']">WhatsApp</a>
              <a v-if="i.telefone" :href="`tel:${soNumeros(i.telefone)}`" draggable="false" :class="[btn, 'border border-linha bg-white hover:bg-fundo']">Ligar</a>
              <button type="button" :class="[btn, 'border border-linha bg-white hover:bg-fundo']" @click="copiarEmail(i)">{{ copiado === i.id ? 'Copiado ✓' : 'Copiar e-mail' }}</button>
            </div>

            <div class="mt-2 flex items-center justify-between gap-2 border-t border-linha pt-2">
              <button type="button" class="min-h-9 text-xs font-semibold text-suave hover:text-texto" :aria-expanded="abertas.has(i.id)" @click="alternarNota(i)">
                {{ i.observacoes ? '📝 Ver anotação' : '+ Anotação' }}
              </button>
              <div class="flex gap-1">
                <button type="button" :disabled="n === 0" aria-label="Voltar uma etapa" class="min-h-9 min-w-9 rounded-md border border-linha text-sm hover:bg-fundo disabled:opacity-30" @click="mover(i, -1)">←</button>
                <button type="button" :disabled="n === ETAPAS.length - 1" aria-label="Avançar uma etapa" class="min-h-9 min-w-9 rounded-md bg-primaria text-sm font-bold text-white hover:bg-escura disabled:opacity-30" @click="mover(i, 1)">→</button>
              </div>
            </div>
            <textarea v-if="abertas.has(i.id)" v-model="i.observacoes" rows="3" placeholder="Anotações da equipe" aria-label="Anotações da equipe" class="mt-2 w-full rounded-md border border-linha px-2 py-1 text-sm" @blur="salvarObs(i)" />
          </li>
          <li v-if="!por[e.id].length" class="rounded-lg border-2 border-dashed border-black/10 p-6 text-center text-xs text-suave">Solte um cartão aqui</li>
        </ul>
      </div>
    </div>
  </section>
</template>
