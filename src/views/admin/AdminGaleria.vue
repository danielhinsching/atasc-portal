<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { otimizarFoto } from '../../lib/imagem'
import { cliente } from '../../lib/supabase'
import { enviarArquivo } from '../../lib/storage'

type Alvo = 'evento' | 'curso'
interface Item { id: string; titulo: string }
interface Foto { id: string; url: string; ordem: number }

const alvo = ref<Alvo>('evento')
const itens = ref<Item[]>([])
const itemId = ref('')
const fotos = ref<Foto[]>([])
const fila = ref<{ nome: string; estado: 'espera' | 'enviando' | 'ok' | 'erro'; msg?: string }[]>([])
const enviando = ref(false)
const erro = ref('')

const tabela = computed(() => (alvo.value === 'evento' ? 'evento_midias' : 'curso_midias'))
const coluna = computed(() => (alvo.value === 'evento' ? 'evento_id' : 'curso_id'))

async function carregarItens() {
  const { data, error } = await cliente().from(alvo.value === 'evento' ? 'eventos' : 'cursos').select('id,titulo').order('criado_em', { ascending: false })
  erro.value = error?.message ?? ''
  itens.value = (data as Item[]) ?? []
  itemId.value = itens.value[0]?.id ?? ''
}
async function carregarFotos() {
  fotos.value = []
  if (!itemId.value) return
  const { data, error } = await cliente().from(tabela.value).select('id,url,ordem').eq(coluna.value, itemId.value).eq('tipo', 'foto').order('ordem')
  if (error) erro.value = error.message
  fotos.value = (data as Foto[]) ?? []
}
onMounted(async () => { await carregarItens(); await carregarFotos() })
watch(alvo, async () => { await carregarItens(); await carregarFotos() })
watch(itemId, carregarFotos)

async function enviar(e: Event) {
  const input = e.target as HTMLInputElement
  const arquivos = [...(input.files ?? [])]
  input.value = ''
  if (!arquivos.length || !itemId.value) return
  erro.value = ''; enviando.value = true
  fila.value = arquivos.map((f) => ({ nome: f.name, estado: 'espera' as const }))
  let ordem = (fotos.value.at(-1)?.ordem ?? 0) + 1
  for (let i = 0; i < arquivos.length; i++) {
    const it = fila.value[i]!
    it.estado = 'enviando'
    try {
      const url = await enviarArquivo('midias', await otimizarFoto(arquivos[i]!))
      const { error } = await cliente().from(tabela.value).insert({ [coluna.value]: itemId.value, tipo: 'foto', url, ordem: ordem++, publicado: true })
      if (error) throw new Error(error.message)
      it.estado = 'ok'
    } catch (x) { it.estado = 'erro'; it.msg = x instanceof Error ? x.message : String(x) }
  }
  enviando.value = false
  await carregarFotos()
}
async function remover(f: Foto) {
  if (!confirm('Remover esta foto da galeria?')) return
  const { error } = await cliente().from(tabela.value).delete().eq('id', f.id)
  if (error) erro.value = error.message; else await carregarFotos()
}
const feitas = computed(() => fila.value.filter((x) => x.estado === 'ok').length)
</script>

<template>
  <section>
    <h1 class="mb-4 font-titulo text-2xl font-extrabold text-escura">Galeria de fotos</h1>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <div class="mb-4 grid gap-3 rounded-card bg-white p-4 shadow-card sm:grid-cols-[10rem_1fr]">
      <label class="text-sm font-semibold">De<select v-model="alvo" class="mt-1 min-h-11 w-full rounded border border-linha bg-white px-3"><option value="evento">Evento</option><option value="curso">Curso</option></select></label>
      <label class="text-sm font-semibold">{{ alvo === 'evento' ? 'Evento' : 'Curso' }}<select v-model="itemId" class="mt-1 min-h-11 w-full rounded border border-linha bg-white px-3"><option v-for="i in itens" :key="i.id" :value="i.id">{{ i.titulo }}</option></select></label>
      <div class="sm:col-span-2">
        <label class="inline-flex min-h-11 cursor-pointer items-center rounded bg-primaria px-5 font-bold text-white" :class="{ 'opacity-60': enviando || !itemId }">
          Enviar fotos (várias de uma vez)
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" :disabled="enviando || !itemId" @change="enviar" />
        </label>
        <p class="mt-2 text-xs text-suave">JPG, PNG ou WebP. As fotos são reduzidas automaticamente (até 1920 px) antes de subir.</p>
      </div>
    </div>
    <div v-if="fila.length" class="mb-4 rounded-card bg-white p-4 text-sm shadow-card" role="status">
      <p class="font-semibold">{{ feitas }} de {{ fila.length }} enviadas</p>
      <ul class="mt-1 max-h-40 overflow-y-auto text-xs">
        <li v-for="(x, i) in fila" :key="i" :class="x.estado === 'erro' ? 'text-red-700' : 'text-suave'">{{ x.nome }} — {{ x.estado === 'erro' ? x.msg : x.estado }}</li>
      </ul>
    </div>
    <p class="mb-2 text-sm text-suave">{{ fotos.length }} foto(s) na galeria.</p>
    <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
      <li v-for="f in fotos" :key="f.id" class="relative overflow-hidden rounded bg-white shadow-card">
        <img :src="f.url" alt="" loading="lazy" class="aspect-square w-full object-cover" />
        <button type="button" class="absolute right-1 top-1 rounded bg-white/90 px-2 py-1 text-xs font-semibold text-red-700" @click="remover(f)">Remover</button>
      </li>
    </ul>
  </section>
</template>
