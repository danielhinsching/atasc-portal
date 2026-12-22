<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import EstadoVazio from '../components/EstadoVazio.vue'
import { useVagas } from '../composables/vagas'
import { formatarData } from '../lib/formatar'

const route = useRoute()
const { vagas, carregando } = useVagas()
const vaga = computed(() => vagas.value.find((v) => v.id === String(route.params.id)))
</script>

<template>
  <article class="mx-auto max-w-[800px] px-5 py-8">
    <RouterLink to="/empregos" class="text-sm font-semibold text-primaria hover:underline">← Todas as vagas</RouterLink>
    <template v-if="vaga">
      <h1 class="mb-1 mt-3 font-titulo text-3xl font-extrabold">{{ vaga.titulo }}</h1>
      <p class="text-suave">{{ vaga.empresa }} · {{ vaga.cidade }}</p>
      <img v-if="vaga.imagem" :src="vaga.imagem" :alt="`Banner da vaga: ${vaga.titulo}`" class="mt-4 w-full rounded-card" />
      <p v-if="vaga.descricao" class="mt-4 whitespace-pre-line">{{ vaga.descricao }}</p>
      <p v-if="vaga.validade" class="mt-3 text-sm text-suave">Inscrições até {{ formatarData(vaga.validade) }}</p>
      <p v-if="vaga.contato" class="mt-3"><strong>Contato:</strong> {{ vaga.contato }}</p>
      <a v-if="vaga.link" :href="vaga.link" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex min-h-11 items-center rounded-full bg-primaria px-6 font-titulo text-xs font-bold uppercase text-white hover:bg-escura">Candidatar-se</a>
      <p v-if="!vaga.descricao && !vaga.contato && !vaga.link" class="mt-4 rounded bg-white p-3 text-sm text-suave">Os detalhes e o contato desta vaga estão no mural da ATASC.</p>
    </template>
    <p v-else-if="carregando" class="mt-5 text-suave">Carregando…</p>
    <EstadoVazio v-else class="mt-5" mensagem="Vaga não encontrada." />
  </article>
</template>
