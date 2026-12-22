<script setup lang="ts">
import { reactive, ref } from 'vue'
import SecaoTitulo from '../components/SecaoTitulo.vue'
import { ENVIO_ATIVO, emailValido, enviarFiliacao, telefoneValido } from '../lib/filiacao'

const form = reactive({ nome: '', email: '', telefone: '' })
const erros = reactive({ nome: '', email: '', telefone: '' })
const enviando = ref(false)
const enviado = ref(false)
const erroEnvio = ref('')

function validar() {
  erros.nome = form.nome.trim().length >= 3 ? '' : 'Informe seu nome completo.'
  erros.email = emailValido(form.email) ? '' : 'Informe um e-mail válido.'
  erros.telefone = telefoneValido(form.telefone) ? '' : 'Informe um telefone com DDD.'
  return !erros.nome && !erros.email && !erros.telefone
}
async function enviar() {
  if (!validar()) return
  enviando.value = true
  erroEnvio.value = ''
  try {
    await enviarFiliacao({ nome: form.nome.trim(), email: form.email.trim(), telefone: form.telefone.trim() })
    enviado.value = true
  } catch (e) {
    erroEnvio.value = e instanceof Error ? e.message : 'Falha ao enviar.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-[640px] px-5 py-8">
    <SecaoTitulo titulo="Filie-se à ATASC" />
    <p v-if="!ENVIO_ATIVO" data-aviso-demo class="mb-4 rounded-card border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      Pré-visualização: este formulário mostra como será a filiação. Por enquanto os dados não são enviados.
    </p>
    <div v-if="enviado" role="status" data-sucesso class="rounded-card bg-white p-6 shadow-card">
      <h2 class="font-titulo text-xl font-bold text-primaria">Recebemos o seu interesse!</h2>
      <p class="mt-2">Nossa equipe vai entrar em contato pelo telefone informado para concluir a sua filiação.</p>
      <RouterLink to="/" class="mt-5 inline-flex min-h-11 items-center rounded-full bg-primaria px-6 font-titulo text-xs font-bold uppercase text-white hover:bg-escura">Voltar ao início</RouterLink>
    </div>
    <form v-else novalidate class="space-y-4 rounded-card bg-white p-6 shadow-card" @submit.prevent="enviar">
      <p class="text-suave">Deixe seus dados e a equipe da ATASC entra em contato para concluir a sua filiação.</p>
      <div>
        <label for="f-nome" class="mb-1 block text-sm font-semibold">Nome completo</label>
        <input id="f-nome" v-model="form.nome" type="text" autocomplete="name" class="min-h-11 w-full rounded border border-linha px-3" :aria-invalid="!!erros.nome" :aria-describedby="erros.nome ? 'e-nome' : undefined" />
        <p v-if="erros.nome" id="e-nome" class="mt-1 text-sm text-red-700">{{ erros.nome }}</p>
      </div>
      <div>
        <label for="f-email" class="mb-1 block text-sm font-semibold">E-mail</label>
        <input id="f-email" v-model="form.email" type="email" autocomplete="email" class="min-h-11 w-full rounded border border-linha px-3" :aria-invalid="!!erros.email" :aria-describedby="erros.email ? 'e-email' : undefined" />
        <p v-if="erros.email" id="e-email" class="mt-1 text-sm text-red-700">{{ erros.email }}</p>
      </div>
      <div>
        <label for="f-tel" class="mb-1 block text-sm font-semibold">Telefone / WhatsApp</label>
        <input id="f-tel" v-model="form.telefone" type="tel" autocomplete="tel" placeholder="(48) 99999-9999" class="min-h-11 w-full rounded border border-linha px-3" :aria-invalid="!!erros.telefone" :aria-describedby="erros.telefone ? 'e-tel' : undefined" />
        <p v-if="erros.telefone" id="e-tel" class="mt-1 text-sm text-red-700">{{ erros.telefone }}</p>
      </div>
      <p v-if="erroEnvio" role="alert" class="text-sm text-red-700">{{ erroEnvio }}</p>
      <p class="text-xs text-suave">Usamos seus dados apenas para contato sobre a filiação à ATASC (LGPD).</p>
      <button type="submit" :disabled="enviando" class="inline-flex min-h-12 items-center justify-center rounded-full bg-primaria px-8 font-titulo text-sm font-extrabold uppercase text-white hover:bg-escura disabled:opacity-60">{{ enviando ? 'Enviando…' : 'Quero me filiar' }}</button>
    </form>
  </div>
</template>
