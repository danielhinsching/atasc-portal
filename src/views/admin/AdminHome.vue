<script setup lang="ts">
import { hojeSP } from '../../lib/data'
import { onMounted, ref } from 'vue'
import { cliente } from '../../lib/supabase'

const cont = ref({ filiacoes: 0, rascunhos: 0, vagas: 0, vencidas: 0 })
onMounted(async () => {
  const c = cliente()
  const hoje = hojeSP()
  const q = (t: string) => c.from(t).select('id', { count: 'exact', head: true })
  const [f, v, vv, ...rasc] = await Promise.all([
    q('filiacoes').eq('etapa', 'chegou'), q('vagas').eq('publicado', true), q('vagas').eq('publicado', true).lt('validade', hoje),
    ...['noticias', 'eventos', 'cursos', 'agricolinos', 'vagas'].map((t) => q(t).eq('publicado', false)),
  ])
  cont.value = { filiacoes: f.count ?? 0, vagas: v.count ?? 0, vencidas: vv.count ?? 0, rascunhos: rasc.reduce((s, r) => s + (r.count ?? 0), 0) }
})
</script>

<template>
  <section>
    <h1 class="mb-4 font-titulo text-2xl font-extrabold text-escura">O que precisa de atenção</h1>
    <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <li><RouterLink to="/admin/filiacoes" class="block rounded-card bg-white p-5 shadow-card"><span class="font-titulo text-3xl font-extrabold text-primaria">{{ cont.filiacoes }}</span><span class="block text-sm">filiações novas</span></RouterLink></li>
      <li><RouterLink to="/admin/vagas" class="block rounded-card bg-white p-5 shadow-card"><span class="font-titulo text-3xl font-extrabold text-primaria">{{ cont.vagas }}</span><span class="block text-sm">vagas no site</span></RouterLink></li>
      <li><RouterLink to="/admin/vagas" class="block rounded-card bg-white p-5 shadow-card"><span class="font-titulo text-3xl font-extrabold text-amber-700">{{ cont.vencidas }}</span><span class="block text-sm">vagas com prazo vencido</span></RouterLink></li>
      <li class="rounded-card bg-white p-5 shadow-card"><span class="font-titulo text-3xl font-extrabold text-suave">{{ cont.rascunhos }}</span><span class="block text-sm">rascunhos não publicados</span></li>
    </ul>
  </section>
</template>
