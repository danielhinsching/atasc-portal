export interface PedidoFiliacao { nome: string; email: string; telefone: string }

// Versão de demonstração: ainda não envia nada. Quando o painel administrativo existir, troque o corpo desta
// função pelo envio ao banco (o formulário e as telas não mudam).
export const ENVIO_ATIVO = false
export async function enviarFiliacao(_pedido: PedidoFiliacao): Promise<void> {
  await new Promise((r) => setTimeout(r, 400))
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())
export const telefoneValido = (t: string) => t.replace(/\D/g, '').length >= 10 && t.replace(/\D/g, '').length <= 13
