<script setup lang="ts">
import { useRouter } from 'vue-router'
import { MODULOS } from '../../admin/modulos'
import { useAuth } from '../../stores/auth'

const auth = useAuth()
const router = useRouter()
async function sair() { await auth.sair(); await router.push('/admin/entrar') }
const link = 'block rounded px-3 py-2 text-sm font-semibold hover:bg-white/10'
</script>

<template>
  <div class="min-h-screen bg-fundo md:flex">
    <aside class="bg-escura text-white md:w-60 md:shrink-0">
      <div class="flex items-center justify-between px-4 py-3 md:block">
        <RouterLink to="/admin" class="font-titulo text-lg font-extrabold">ATASC · Admin</RouterLink>
        <RouterLink to="/" class="text-xs underline md:mt-1 md:block">ver o site</RouterLink>
      </div>
      <nav aria-label="Painel" class="flex gap-1 overflow-x-auto px-2 pb-2 md:block md:space-y-1">
        <RouterLink to="/admin" :class="link" exact-active-class="bg-white/15">Início</RouterLink>
        <RouterLink to="/admin/vagas" :class="link" active-class="bg-white/15">Vagas</RouterLink>
        <RouterLink to="/admin/filiacoes" :class="link" active-class="bg-white/15">Filiações</RouterLink>
        <RouterLink v-for="m in MODULOS.filter((x) => x.id !== 'vagas')" :key="m.id" :to="`/admin/${m.id}`" :class="link" active-class="bg-white/15">{{ m.rotulo }}</RouterLink>
        <RouterLink to="/admin/galeria" :class="link" active-class="bg-white/15">Galeria de fotos</RouterLink>
        <RouterLink to="/admin/configuracoes" :class="link" active-class="bg-white/15">Configurações</RouterLink>
        <RouterLink v-if="auth.admin" to="/admin/usuarios" :class="link" active-class="bg-white/15">Usuários</RouterLink>
      </nav>
      <div class="hidden border-t border-white/20 p-4 text-xs md:block">
        <p class="truncate">{{ auth.perfil?.email }}</p>
        <button type="button" class="mt-2 underline" @click="sair">Sair</button>
      </div>
    </aside>
    <div class="min-w-0 flex-1 p-4 md:p-8">
      <RouterView />
      <p class="mt-8 text-xs text-suave md:hidden">{{ auth.perfil?.email }} · <button type="button" class="underline" @click="sair">Sair</button></p>
    </div>
  </div>
</template>
