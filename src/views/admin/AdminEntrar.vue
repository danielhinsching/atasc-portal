<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabaseAtivo } from '../../lib/supabase'
import { useAuth } from '../../stores/auth'

const auth = useAuth()
const router = useRouter()
const email = ref('')
const estado = ref<'form' | 'enviando' | 'enviado'>('form')
const erro = ref('')
if (auth.logado) void router.replace('/admin')

async function enviar() {
  erro.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { erro.value = 'Informe um e-mail válido.'; return }
  estado.value = 'enviando'
  try { await auth.entrar(email.value); estado.value = 'enviado' }
  catch (e) { erro.value = e instanceof Error ? e.message : String(e); estado.value = 'form' }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-fundo p-5">
    <div class="w-full max-w-sm rounded-card bg-white p-6 shadow-card">
      <h1 class="font-titulo text-xl font-extrabold text-escura">Painel da ATASC</h1>
      <p v-if="!supabaseAtivo" class="mt-3 rounded bg-amber-50 p-3 text-sm text-amber-900">Banco de dados não configurado neste ambiente.</p>
      <p v-else-if="auth.emailSessao && !auth.logado" role="alert" class="mt-3 rounded bg-amber-50 p-3 text-sm text-amber-900">
        {{ auth.emailSessao }} não tem acesso ao painel. Peça a um administrador para liberar o seu e-mail.
        <button type="button" class="underline" @click="auth.sair()">Sair</button>
      </p>
      <p v-if="estado === 'enviado'" role="status" class="mt-4">Enviamos um link de acesso para <strong>{{ email }}</strong>. Abra o e-mail neste aparelho e clique no link. Pode demorar um minuto.</p>
      <form v-else class="mt-4 space-y-4" novalidate @submit.prevent="enviar">
        <div>
          <label for="e-mail" class="mb-1 block text-sm font-semibold">Seu e-mail</label>
          <input id="e-mail" v-model="email" type="email" autocomplete="email" class="min-h-11 w-full rounded border border-linha px-3" />
        </div>
        <p v-if="erro" role="alert" class="text-sm text-red-700">{{ erro }}</p>
        <button type="submit" :disabled="estado === 'enviando' || !supabaseAtivo" class="min-h-12 w-full rounded-full bg-primaria font-titulo text-sm font-extrabold uppercase text-white hover:bg-escura disabled:opacity-60">{{ estado === 'enviando' ? 'Enviando…' : 'Receber link de acesso' }}</button>
        <p class="text-xs text-suave">Sem senha: o acesso é por um link enviado ao e-mail liberado pela associação.</p>
      </form>
    </div>
  </div>
</template>
