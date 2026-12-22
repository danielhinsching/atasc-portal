<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { cliente } from '../../lib/supabase'
import { useAuth } from '../../stores/auth'

const auth = useAuth()

interface P { user_id: string; nome: string; email: string; papel: string; ativo: boolean }
interface C { email: string; papel: string }
const perfis = ref<P[]>([])
const convites = ref<C[]>([])
const email = ref('')
const papel = ref('editor')
const erro = ref('')

async function carregar() {
  const [p, c] = await Promise.all([cliente().from('perfis').select('*').order('criado_em'), cliente().from('convites').select('*').order('criado_em')])
  erro.value = p.error?.message ?? c.error?.message ?? ''
  perfis.value = (p.data as P[]) ?? []
  convites.value = ((c.data as C[]) ?? []).filter((x) => !perfis.value.some((u) => u.email.toLowerCase() === x.email.toLowerCase()))
}
onMounted(carregar)
async function convidar() {
  erro.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { erro.value = 'Informe um e-mail válido.'; return }
  const { error } = await cliente().rpc('convidar_usuario', { p_email: email.value.trim().toLowerCase(), p_papel: papel.value })
  if (error) erro.value = error.message; else { email.value = ''; await carregar() }
}
async function alternar(u: P) {
  if (u.ativo && u.email.toLowerCase() === auth.perfil?.email?.toLowerCase()) { erro.value = 'Você não pode desativar o próprio acesso.'; return }
  const { error } = await cliente().from('perfis').update({ ativo: !u.ativo }).eq('user_id', u.user_id)
  if (error) erro.value = error.message.includes('Limite') ? 'Limite de 5 usuários ativos atingido.' : error.message; else await carregar()
}
async function cancelar(c: C) {
  const { error } = await cliente().from('convites').delete().eq('email', c.email)
  if (error) erro.value = error.message; else await carregar()
}
</script>

<template>
  <section>
    <h1 class="mb-4 font-titulo text-2xl font-extrabold text-escura">Usuários do painel</h1>
    <p v-if="erro" role="alert" class="mb-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{{ erro }}</p>
    <form class="mb-6 flex flex-wrap items-end gap-3 rounded-card bg-white p-4 shadow-card" @submit.prevent="convidar">
      <div class="min-w-[220px] flex-1">
        <label for="u-email" class="mb-1 block text-sm font-semibold">Liberar um e-mail</label>
        <input id="u-email" v-model="email" type="email" class="min-h-11 w-full rounded border border-linha px-3" />
      </div>
      <select v-model="papel" aria-label="Papel" class="min-h-11 rounded border border-linha bg-white px-3"><option value="editor">Editor</option><option value="admin">Administrador</option></select>
      <button type="submit" class="min-h-11 rounded-full bg-primaria px-6 font-titulo text-xs font-bold uppercase text-white hover:bg-escura">Liberar</button>
    </form>
    <p class="mb-2 text-sm text-suave">Até 5 usuários ativos. A pessoa entra em /admin/entrar com o e-mail liberado.</p>
    <ul class="space-y-2">
      <li v-for="u in perfis" :key="u.user_id" class="flex flex-wrap items-center gap-3 rounded-card bg-white p-4 shadow-card">
        <span class="min-w-0 flex-1 truncate">{{ u.email }} <span class="text-xs text-suave">({{ u.papel === 'admin' ? 'administrador' : 'editor' }})</span></span>
        <span class="text-xs font-semibold" :class="u.ativo ? 'text-green-800' : 'text-gray-600'">{{ u.ativo ? 'Ativo' : 'Desativado' }}</span>
        <button type="button" class="min-h-11 px-3 text-sm underline" @click="alternar(u)">{{ u.ativo ? 'Desativar' : 'Reativar' }}</button>
      </li>
      <li v-for="c in convites" :key="c.email" class="flex flex-wrap items-center gap-3 rounded-card border border-dashed border-linha bg-white/60 p-4">
        <span class="min-w-0 flex-1 truncate">{{ c.email }} <span class="text-xs text-suave">(liberado, ainda não entrou)</span></span>
        <button type="button" class="min-h-11 px-3 text-sm text-red-700 underline" @click="cancelar(c)">Cancelar</button>
      </li>
    </ul>
  </section>
</template>
