<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import type { Campo, Modulo } from '../../admin/modulos'
import { enviarArquivo, validarArquivo } from '../../lib/storage'
import { cliente } from '../../lib/supabase'
import { slugify } from '../../lib/texto'
import { formatarData } from '../../lib/formatar'

const props = defineProps<{ modulo: Modulo }>()
type Linha = Record<string, unknown> & { id: string; publicado: boolean }

const linhas = ref<Linha[]>([])
const carregando = ref(true)
const erro = ref('')
const aviso = ref('')
const busca = ref('')
const editando = ref<Linha | null>(null)
const novo = ref(false)
const valores = reactive<Record<string, string>>({})
const arquivos = reactive<Record<string, File | undefined>>({})
const salvando = ref(false)
const apagar = ref<string | null>(null)

const rotulos = computed(() => Object.fromEntries(props.modulo.campos.map((c) => [c.chave, c.rotulo])))
const filtradas = computed(() => {
  const q = busca.value.trim().toLowerCase()
  return q ? linhas.value.filter((l) => JSON.stringify(Object.values(l)).toLowerCase().includes(q)) : linhas.value
})

async function carregar() {
  carregando.value = true; erro.value = ''
  const { data, error } = await cliente().from(props.modulo.tabela).select('*')
    .order(props.modulo.ordem.coluna, { ascending: !!props.modulo.ordem.asc, nullsFirst: false })
  if (error) erro.value = error.message
  linhas.value = (data as Linha[]) ?? []
  carregando.value = false
}
onMounted(carregar)
watch(() => props.modulo.id, () => { fechar(); void carregar() })

function limpar() {
  for (const k of Object.keys(valores)) delete valores[k]
  for (const k of Object.keys(arquivos)) delete arquivos[k]
}
function abrirNovo(inicial: Record<string, string> = {}, arqs: Record<string, File> = {}) {
  limpar(); aviso.value = ''
  for (const c of props.modulo.campos) valores[c.chave] = c.tipo === 'select' ? c.opcoes![0].valor : ''
  if (props.modulo.campos.some((c) => c.chave === 'data_publicacao')) valores.data_publicacao = new Date().toISOString().slice(0, 10)
  Object.assign(valores, inicial)
  Object.assign(arquivos, arqs)
  editando.value = null; novo.value = true
}
function abrirEdicao(l: Linha) {
  limpar(); aviso.value = ''
  for (const c of props.modulo.campos) valores[c.chave] = l[c.chave] == null ? '' : String(l[c.chave])
  editando.value = l; novo.value = false
}
function fechar() { editando.value = null; novo.value = false; limpar() }
defineExpose({ abrirNovo })

function escolher(c: Campo, e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const m = validarArquivo(c.bucket!, f)
  if (m) { erro.value = m; return }
  erro.value = ''; arquivos[c.chave] = f
}

async function salvar(publicar: boolean | null) {
  erro.value = ''; aviso.value = ''
  for (const c of props.modulo.campos) {
    if (c.obrigatorio && !(valores[c.chave] ?? '').trim()) { erro.value = `Preencha: ${c.rotulo}.`; return }
    if (c.tipo === 'url' && valores[c.chave] && !/^https?:\/\//i.test(valores[c.chave])) { erro.value = `${c.rotulo}: use um endereço que comece com https://`; return }
  }
  salvando.value = true
  try {
    const reg: Record<string, unknown> = {}
    for (const c of props.modulo.campos) {
      const v = (valores[c.chave] ?? '').trim()
      if (c.tipo === 'imagem' || c.tipo === 'pdf') {
        reg[c.chave] = arquivos[c.chave] ? await enviarArquivo(c.bucket!, arquivos[c.chave]!) : v || null
      } else if (c.tipo === 'numero') reg[c.chave] = v === '' ? (c.chave === 'ordem' ? 0 : null) : Number(v)
      else reg[c.chave] = v === '' ? null : v
    }
    if (props.modulo.slugDe && !editando.value) reg.slug = `${slugify(valores[props.modulo.slugDe])}-${Math.random().toString(36).slice(2, 6)}`
    if (publicar !== null) reg.publicado = publicar
    else if (!editando.value) reg.publicado = props.modulo.publicadoPadrao ?? false
    const q = editando.value
      ? cliente().from(props.modulo.tabela).update(reg).eq('id', editando.value.id)
      : cliente().from(props.modulo.tabela).insert(reg)
    const { error } = await q
    if (error) throw new Error(error.message)
    aviso.value = publicar ? 'Publicado no site.' : 'Salvo.'
    fechar(); await carregar()
  } catch (e) { erro.value = e instanceof Error ? e.message : String(e) }
  finally { salvando.value = false }
}

async function alternar(l: Linha) {
  const { error } = await cliente().from(props.modulo.tabela).update({ publicado: !l.publicado }).eq('id', l.id)
  if (error) erro.value = error.message; else await carregar()
}
async function remover(id: string) {
  const { error } = await cliente().from(props.modulo.tabela).delete().eq('id', id)
  apagar.value = null
  if (error) erro.value = error.message; else { aviso.value = 'Removido.'; await carregar() }
}
const previas = new Map<File, string>()
function previa(c: Campo): string {
  const f = arquivos[c.chave]
  if (!f) return valores[c.chave]
  if (!previas.has(f)) previas.set(f, URL.createObjectURL(f))
  return previas.get(f)!
}
const fmt = (k: string, v: unknown) => (v == null || v === '' ? '—' : /^data|validade/.test(k) ? formatarData(String(v)) : String(v))
const vencida = (l: Linha) => typeof l.validade === 'string' && l.validade < new Date().toISOString().slice(0, 10)
</script>

<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <h1 class="font-titulo text-2xl font-extrabold text-escura">{{ modulo.rotulo }}</h1>
      <input v-model="busca" type="search" placeholder="Buscar…" aria-label="Buscar" class="min-h-11 flex-1 rounded border border-linha bg-white px-3 sm:max-w-xs" />
      <button v-if="!novo && !editando" type="button" class="min-h-11 rounded-full bg-primaria px-5 font-titulo text-xs font-bold uppercase text-white hover:bg-escura" @click="abrirNovo()">Novo {{ modulo.singular }}</button>
    </div>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <p v-if="aviso" role="status" class="mb-3 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-900">{{ aviso }}</p>

    <form v-if="novo || editando" class="mb-6 space-y-4 rounded-card bg-white p-5 shadow-card" @submit.prevent="salvar(null)">
      <h2 class="font-titulo text-lg font-bold">{{ editando ? 'Editar' : 'Novo' }} {{ modulo.singular }}</h2>
      <div v-for="c in modulo.campos" :key="c.chave">
        <label :for="`c-${c.chave}`" class="mb-1 block text-sm font-semibold">{{ c.rotulo }}<span v-if="c.obrigatorio" class="text-red-700"> *</span></label>
        <textarea v-if="c.tipo === 'textarea'" :id="`c-${c.chave}`" v-model="valores[c.chave]" rows="5" class="w-full rounded border border-linha px-3 py-2" />
        <select v-else-if="c.tipo === 'select'" :id="`c-${c.chave}`" v-model="valores[c.chave]" class="min-h-11 w-full rounded border border-linha bg-white px-3">
          <option v-for="o in c.opcoes" :key="o.valor" :value="o.valor">{{ o.rotulo }}</option>
        </select>
        <div v-else-if="c.tipo === 'imagem' || c.tipo === 'pdf'" class="space-y-2">
          <img v-if="c.tipo === 'imagem' && (arquivos[c.chave] || valores[c.chave])" :src="previa(c)" alt="Pré-visualização" class="max-h-40 rounded border border-linha" />
          <p v-else-if="valores[c.chave] || arquivos[c.chave]" class="text-sm">Arquivo: {{ arquivos[c.chave]?.name ?? 'já enviado' }}</p>
          <input :id="`c-${c.chave}`" type="file" :accept="c.tipo === 'pdf' ? 'application/pdf' : c.bucket === 'agricolino' ? 'image/*' : 'image/jpeg,image/png,image/webp'" @change="escolher(c, $event)" />
        </div>
        <input v-else :id="`c-${c.chave}`" v-model="valores[c.chave]" :type="c.tipo === 'data' ? 'date' : c.tipo === 'numero' ? 'number' : c.tipo === 'url' ? 'url' : 'text'" :step="c.tipo === 'numero' ? 'any' : undefined" class="min-h-11 w-full rounded border border-linha px-3" />
        <p v-if="c.ajuda" class="mt-1 text-xs text-suave">{{ c.ajuda }}</p>
      </div>
      <div class="flex flex-wrap gap-3">
        <button type="submit" :disabled="salvando" class="min-h-11 rounded-full border border-primaria px-6 font-titulo text-xs font-bold uppercase text-primaria disabled:opacity-60">{{ salvando ? 'Salvando…' : 'Salvar rascunho' }}</button>
        <button type="button" :disabled="salvando" class="min-h-11 rounded-full bg-primaria px-6 font-titulo text-xs font-bold uppercase text-white hover:bg-escura disabled:opacity-60" @click="salvar(true)">Salvar e publicar</button>
        <button type="button" class="min-h-11 px-4 text-sm underline" @click="fechar">Cancelar</button>
      </div>
    </form>

    <p v-if="carregando" class="text-suave">Carregando…</p>
    <p v-else-if="!filtradas.length" class="rounded-card bg-white p-5 text-suave shadow-card">Nada cadastrado ainda.</p>
    <ul v-else class="space-y-2">
      <li v-for="l in filtradas" :key="l.id" class="flex flex-wrap items-center gap-3 rounded-card bg-white p-4 shadow-card">
        <div class="min-w-0 flex-1">
          <p class="truncate font-titulo font-bold">{{ fmt(modulo.colunas[0], l[modulo.colunas[0]]) }}</p>
          <p class="text-sm text-suave">
            <template v-for="(k, i) in modulo.colunas.slice(1)" :key="k"><span v-if="i">· </span>{{ rotulos[k] }}: {{ fmt(k, l[k]) }} </template>
          </p>
        </div>
        <span v-if="vencida(l)" class="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Vencida</span>
        <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="l.publicado ? 'bg-green-100 text-green-900' : 'bg-gray-100 text-gray-700'">{{ l.publicado ? 'No site' : 'Rascunho' }}</span>
        <button type="button" class="min-h-11 px-3 text-sm underline" @click="alternar(l)">{{ l.publicado ? 'Tirar do site' : 'Publicar' }}</button>
        <button type="button" class="min-h-11 px-3 text-sm underline" @click="abrirEdicao(l)">Editar</button>
        <template v-if="apagar === l.id">
          <button type="button" class="min-h-11 rounded bg-red-700 px-3 text-sm font-semibold text-white" @click="remover(l.id)">Apagar de vez</button>
          <button type="button" class="min-h-11 px-3 text-sm underline" @click="apagar = null">Não</button>
        </template>
        <button v-else type="button" class="min-h-11 px-3 text-sm text-red-700 underline" @click="apagar = l.id">Apagar</button>
      </li>
    </ul>
  </section>
</template>
