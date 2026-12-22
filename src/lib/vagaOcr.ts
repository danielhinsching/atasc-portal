export interface VagaExtraida {
  titulo?: string; empresa?: string; cidade?: string; tipo?: 'emprego' | 'estagio'
  contato?: string; link?: string; validade?: string; descricao?: string
}

const CARGOS = /(t[eé]cnic[oa]|auxiliar|assistente|analista|estagi[aá]ri[oa]|engenheir[oa]|vendedor[a]?|representante|operador[a]?|gerente|supervisor[a]?|consultor[a]?|agr[oô]nom[oa]|veterin[aá]ri[oa]|monitor[a]?)/i

function dataIso(d: string, m: string, a: string): string | undefined {
  const ano = a.length === 2 ? 2000 + Number(a) : Number(a)
  const dt = new Date(Date.UTC(ano, Number(m) - 1, Number(d)))
  if (dt.getUTCFullYear() !== ano || dt.getUTCMonth() !== Number(m) - 1 || dt.getUTCDate() !== Number(d)) return undefined
  return dt.toISOString().slice(0, 10)
}

/** Heurística sobre o texto lido do banner. O resultado é sugestão: a pessoa sempre confere antes de publicar. */
export function extrairVaga(bruto: string): VagaExtraida {
  const texto = bruto.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  const linhas = texto.split('\n').map((l) => l.trim()).filter((l) => l.length > 2)
  const r: VagaExtraida = {}
  if (!texto) return r

  r.tipo = /est[aá]gio|estagi[aá]ri/i.test(texto) ? 'estagio' : 'emprego'

  const email = texto.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)
  const fone = texto.match(/(?:\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}/)
  const contatos = [email?.[0], fone?.[0]?.trim()].filter(Boolean)
  if (contatos.length) r.contato = contatos.join(' · ')

  const link = texto.match(/https?:\/\/[^\s)]+|www\.[^\s)]+/i)
  if (link) r.link = link[0].startsWith('www.') ? `https://${link[0]}` : link[0]

  const cid = texto.match(/([A-ZÀ-Ú][\p{L}'’]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][\p{L}'’]+){0,3})\s*[-/–]\s*(SC|PR|RS)\b/u)
  if (cid) r.cidade = `${cid[1].trim()}/${cid[2]}`
  else {
    const em = texto.match(/\bem\s+([A-ZÀ-Ú][\p{L}'’]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][\p{L}'’]+){0,3})/u)
    if (em) r.cidade = em[1]
  }

  const emp = texto.match(/(?:empresa|contratante)\s*[:\-–]\s*(.+)/i)
  if (emp) r.empresa = emp[1].trim().slice(0, 120)

  const tit = linhas.find((l) => CARGOS.test(l) && l.length <= 90)
  r.titulo = (tit ?? linhas[0]).replace(/^[^\p{L}\d]+/u, '').slice(0, 90)

  const val = texto.match(/(?:at[eé]|prazo|inscri[cç][oõ]es?|validade)[^\d\n]{0,30}(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/i)
  if (val) r.validade = dataIso(val[1], val[2], val[3])

  r.descricao = texto.slice(0, 2000)
  return r
}

/** Lê o texto do banner no navegador (nada sai do computador da pessoa). Carrega a biblioteca só quando usada. */
export async function lerBanner(arquivo: File, aoProgredir?: (p: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('por', 1, { logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') aoProgredir?.(m.progress) } })
  try {
    const { data } = await worker.recognize(arquivo)
    return data.text
  } finally {
    await worker.terminate()
  }
}
