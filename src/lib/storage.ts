import { cliente } from './supabase'

export type Bucket = 'agricolino' | 'midias' | 'documentos'
const LIMITES: Record<Bucket, { mb: number; tipos: string[] }> = {
  agricolino: { mb: 30, tipos: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] },
  midias: { mb: 5, tipos: ['image/jpeg', 'image/png', 'image/webp'] },
  documentos: { mb: 30, tipos: ['application/pdf'] },
}

/** Mensagem de erro em português, ou null se o arquivo é aceito. */
export function validarArquivo(bucket: Bucket, f: { size: number; type: string }): string | null {
  const l = LIMITES[bucket]
  if (!l.tipos.includes(f.type)) return `Tipo de arquivo não aceito aqui (${f.type || 'desconhecido'}).`
  if (f.size > l.mb * 1024 * 1024) return `O arquivo passa de ${l.mb} MB.`
  return null
}

export async function enviarArquivo(bucket: Bucket, f: File): Promise<string> {
  const erro = validarArquivo(bucket, f)
  if (erro) throw new Error(erro)
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
  const caminho = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`
  const { error } = await cliente().storage.from(bucket).upload(caminho, f, { contentType: f.type, upsert: false })
  if (error) throw new Error(error.message)
  return cliente().storage.from(bucket).getPublicUrl(caminho).data.publicUrl
}
