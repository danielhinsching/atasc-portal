<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatarData } from '../../lib/formatar'
import { cliente } from '../../lib/supabase'

type Etapa = 'chegou' | 'acompanhamento' | 'inscricao_completa' | 'vinculado'
interface Filiacao { id: string; nome: string; email: string; telefone: string | null; cidade: string | null; mensagem: string | null; etapa: Etapa; observacoes: string | null; criado_em: string }
const ETAPAS: { id: Etapa; rotulo: string; dica: string }[] = [
  { id: 'chegou', rotulo: 'Chegou', dica: 'Pedido novo pelo site' },
  { id: 'acompanhamento', rotulo: 'Em acompanhamento', dica: 'Equipe falou por telefone' },
  { id: 'inscricao_completa', rotulo: 'Inscrição completa', dica: 'Dados e documentos ok' },
  { id: 'vinculado', rotulo: 'Vinculado', dica: 'Já é associado' },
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

async function mover(i: Filiacao, passo: 1 | -1) {
  const nova = ETAPAS[ETAPAS.findIndex((e) => e.id === i.etapa) + passo]
  if (!nova) return
  const { error } = await cliente().from('filiacoes').update({ etapa: nova.id }).eq('id', i.id)
  if (error) erro.value = error.message; else i.etapa = nova.id
}
async function salvarObs(i: Filiacao) {
  const { error } = await cliente().from('filiacoes').update({ observacoes: i.observacoes || null }).eq('id', i.id)
  if (error) erro.value = error.message
}
const zap = (t: string | null) => (t ? `https://wa.me/55${t.replace(/\D/g, '').replace(/^55/, '')}` : '')
</script>

<template>
  <section>
    <h1 class="mb-1 font-titulo text-2xl font-extrabold text-escura">Filiações</h1>
    <p class="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">E-mail automático ao interessado: <strong>desativado por enquanto</strong>. O acompanhamento é feito pela equipe, por telefone ou WhatsApp.</p>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <p v-if="carregando" class="text-suave">Carregando…</p>
    <div v-else class="grid gap-4 xl:grid-cols-4">
      <div v-for="(e, n) in ETAPAS" :key="e.id" class="rounded-card bg-white/60 p-3">
        <h2 class="font-titulo font-bold">{{ e.rotulo }} <span class="text-suave">({{ por[e.id].length }})</span></h2>
        <p class="mb-2 text-xs text-suave">{{ e.dica }}</p>
        <ul class="space-y-3">
          <li v-for="i in por[e.id]" :key="i.id" class="rounded-card bg-white p-3 shadow-card">
            <p class="font-semibold">{{ i.nome }}</p>
            <p class="break-all text-sm"><a :href="`mailto:${i.email}`" class="underline">{{ i.email }}</a></p>
            <p v-if="i.telefone" class="text-sm">{{ i.telefone }} · <a :href="zap(i.telefone)" target="_blank" rel="noopener" class="underline">WhatsApp</a></p>
            <p class="text-xs text-suave">Chegou em {{ formatarData(i.criado_em.slice(0, 10)) }}</p>
            <textarea v-model="i.observacoes" rows="2" placeholder="Anotações da equipe" aria-label="Anotações da equipe" class="mt-2 w-full rounded border border-linha px-2 py-1 text-sm" @blur="salvarObs(i)" />
            <div class="mt-2 flex gap-2">
              <button type="button" :disabled="n === 0" class="min-h-11 flex-1 rounded border border-linha text-sm disabled:opacity-40" @click="mover(i, -1)">← Voltar</button>
              <button type="button" :disabled="n === ETAPAS.length - 1" class="min-h-11 flex-1 rounded bg-primaria text-sm font-semibold text-white disabled:opacity-40" @click="mover(i, 1)">Avançar →</button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
