import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sem as variáveis (testes, dev sem .env) o site segue com os dados estáticos e o admin avisa. */
export const supabaseAtivo = Boolean(url && chave)
export const supabase: SupabaseClient | null = supabaseAtivo
  ? createClient(url!, chave!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

export function cliente(): SupabaseClient {
  if (!supabase) throw new Error('Banco de dados não configurado (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).')
  return supabase
}
