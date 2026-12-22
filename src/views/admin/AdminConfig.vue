<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { site, type Rede } from '../../config/site'
import { cliente } from '../../lib/supabase'

const contato = reactive({ email: site.email, telefone: site.telefone, celular: site.celular, whatsapp: site.whatsapp, endereco: site.endereco })
const redes = ref<Rede[]>(site.redes.map((r) => ({ ...r })))
const erro = ref('')
const aviso = ref('')
const salvando = ref(false)

onMounted(async () => {
  const { data } = await cliente().from('config_site').select('chave,valor')
  for (const l of (data ?? []) as { chave: string; valor: unknown }[]) {
    if (l.chave === 'contato') Object.assign(contato, l.valor)
    if (l.chave === 'redes' && Array.isArray(l.valor)) redes.value = (l.valor as Rede[]).map((r) => ({ ...r }))
  }
})

function adicionar() { redes.value.push({ rotulo: '', tipo: 'instagram', url: '' }) }
function remover(i: number) { redes.value.splice(i, 1) }

async function salvar() {
  erro.value = ''; aviso.value = ''
  const wa = contato.whatsapp.replace(/\D/g, '')
  if (wa && !/^55\d{10,11}$/.test(wa)) { erro.value = 'WhatsApp: use só números com 55 + DDD, ex.: 5548991088042.'; return }
  if (contato.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contato.email)) { erro.value = 'E-mail inválido.'; return }
  for (const r of redes.value) {
    if (!r.rotulo.trim() || !/^https:\/\//i.test(r.url)) { erro.value = 'Cada rede precisa de nome e endereço começando com https://'; return }
  }
  salvando.value = true
  const linhas = [
    { chave: 'contato', valor: { ...contato, whatsapp: wa } },
    { chave: 'redes', valor: redes.value.map((r) => ({ rotulo: r.rotulo.trim(), tipo: r.tipo, url: r.url.trim(), ...(r.header ? { header: true } : {}) })) },
  ]
  const { error } = await cliente().from('config_site').upsert(linhas.map((l) => ({ ...l, atualizado_em: new Date().toISOString() })), { onConflict: 'chave' })
  salvando.value = false
  if (error) erro.value = error.message
  else aviso.value = 'Salvo. O site mostra os novos dados na próxima vez que for aberto.'
}
const campo = 'min-h-11 w-full rounded border border-linha px-3'
</script>

<template>
  <section class="max-w-3xl">
    <h1 class="mb-4 font-titulo text-2xl font-extrabold text-escura">Configurações do site</h1>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <p v-if="aviso" role="status" class="mb-3 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">{{ aviso }}</p>
    <form class="space-y-6" @submit.prevent="salvar">
      <fieldset class="space-y-3 rounded-card bg-white p-5 shadow-card">
        <legend class="font-titulo text-lg font-bold">Contatos e sede</legend>
        <label class="block text-sm font-semibold">E-mail<input v-model="contato.email" type="email" :class="campo" /></label>
        <label class="block text-sm font-semibold">Telefone fixo<input v-model="contato.telefone" :class="campo" /></label>
        <label class="block text-sm font-semibold">Celular (como aparece no site)<input v-model="contato.celular" :class="campo" /></label>
        <label class="block text-sm font-semibold">WhatsApp (só números, com 55 e DDD)<input v-model="contato.whatsapp" inputmode="numeric" :class="campo" /></label>
        <label class="block text-sm font-semibold">Endereço da sede<textarea v-model="contato.endereco" rows="2" :class="campo + ' py-2'" /></label>
      </fieldset>
      <fieldset class="space-y-3 rounded-card bg-white p-5 shadow-card">
        <legend class="font-titulo text-lg font-bold">Redes sociais</legend>
        <div v-for="(r, i) in redes" :key="i" class="grid gap-2 rounded border border-linha p-3 sm:grid-cols-[1fr_9rem_2fr]">
          <input v-model="r.rotulo" placeholder="Nome (ex.: Instagram da ATASC)" aria-label="Nome da rede" :class="campo" />
          <select v-model="r.tipo" aria-label="Tipo" :class="campo + ' bg-white'"><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="linkedin">LinkedIn</option></select>
          <input v-model="r.url" type="url" placeholder="https://..." aria-label="Endereço" :class="campo" />
          <label class="flex items-center gap-2 text-sm"><input v-model="r.header" type="checkbox" /> Mostrar no topo do site</label>
          <button type="button" class="justify-self-end text-sm text-red-700 underline sm:col-span-2" @click="remover(i)">Remover</button>
        </div>
        <button type="button" class="text-sm font-semibold text-primaria underline" @click="adicionar">+ Adicionar rede</button>
      </fieldset>
      <button type="submit" :disabled="salvando" class="min-h-11 rounded bg-primaria px-6 font-bold text-white disabled:opacity-60">{{ salvando ? 'Salvando…' : 'Salvar' }}</button>
    </form>
  </section>
</template>
