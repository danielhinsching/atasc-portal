import type { Agricolino } from './types'

// Edições reais: outubro de 2026 (14 páginas, baixada do site atual) e novembro de 2026 (8 páginas, enviada pela ATASC em 08/12/2026), ambas em A1 retrato.
// As edições anteriores (set/2026 e antes) entram quando o Eliton enviar os PDFs ou pelo painel.
export const agricolinos: Agricolino[] = [
  { id: '2026-11', mes: '2026-11', titulo: 'Agricolino ATASC/SINTAGRI, novembro de 2026', capa: '/agricolino/2026-11-capa.jpg', pdf: '/agricolino/2026-11.pdf' },
  { id: '2026-10', mes: '2026-10', titulo: 'Agricolino ATASC/SINTAGRI, outubro de 2026', capa: '/agricolino/2026-10-capa.jpg', pdf: '/agricolino/2026-10.pdf' },
]

export function listarAgricolinos(): Agricolino[] {
  return [...agricolinos].sort((a, b) => b.mes.localeCompare(a.mes))
}

export function ultimaEdicao(): Agricolino | null {
  return listarAgricolinos()[0] ?? null
}

export function buscarAgricolino(id: string): Agricolino | undefined {
  return agricolinos.find((a) => a.id === id)
}
