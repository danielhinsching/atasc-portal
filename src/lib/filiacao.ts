import { supabase, supabaseAtivo } from './supabase'

export interface PedidoFiliacao { nome: string; email: string; telefone: string }

/** Com o banco configurado o pedido vai para o painel (aba Filiações). Sem ele, o formulário segue em modo de demonstração. */
export const ENVIO_ATIVO = supabaseAtivo
export async function enviarFiliacao(p: PedidoFiliacao): Promise<void> {
  if (!supabase) { await new Promise((r) => setTimeout(r, 400)); return }
  // Sem .select(): visitantes podem criar o pedido, mas não ler pedidos (regra do banco).
  const { error } = await supabase.from('filiacoes').insert({ nome: p.nome, email: p.email, telefone: p.telefone, consentimento_lgpd: true })
  if (error?.code === '23505') return // já recebemos um pedido com este e-mail: trata como enviado
  if (error) throw new Error('Não foi possível enviar agora. Tente de novo em instantes ou fale conosco pelo WhatsApp.')
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())
export const telefoneValido = (t: string) => t.replace(/\D/g, '').length >= 10 && t.replace(/\D/g, '').length <= 13
