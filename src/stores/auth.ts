import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase, supabaseAtivo } from '../lib/supabase'

export interface Perfil { user_id: string; nome: string; email: string; papel: 'editor' | 'admin'; ativo: boolean }

export const useAuth = defineStore('auth', () => {
  const perfil = ref<Perfil | null>(null)
  const emailSessao = ref<string | null>(null)
  const pronto = ref(false)
  let iniciando: Promise<void> | null = null

  const logado = computed(() => !!perfil.value)
  const admin = computed(() => perfil.value?.papel === 'admin')

  async function carregarPerfil() {
    if (!supabase) return
    const { data: s } = await supabase.auth.getSession()
    emailSessao.value = s.session?.user.email ?? null
    if (!s.session) { perfil.value = null; return }
    const { data } = await supabase.from('perfis').select('*').eq('user_id', s.session.user.id).eq('ativo', true).maybeSingle()
    perfil.value = (data as Perfil | null) ?? null
  }

  function iniciar() {
    if (!iniciando) {
      iniciando = (async () => {
        if (supabaseAtivo && supabase) {
          await carregarPerfil()
          supabase.auth.onAuthStateChange((_e, _s) => { setTimeout(() => void carregarPerfil(), 0) })
        }
        pronto.value = true
      })()
    }
    return iniciando
  }

  async function entrar(email: string): Promise<void> {
    if (!supabase) throw new Error('Banco de dados não configurado.')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/admin`, shouldCreateUser: true },
    })
    if (error) throw new Error(error.message)
  }

  async function sair() {
    await supabase?.auth.signOut()
    perfil.value = null
    emailSessao.value = null
  }

  return { perfil, emailSessao, pronto, logado, admin, iniciar, entrar, sair }
})
