import type { Evento } from '../data'

const fmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' })

export function formatarData(iso: string): string {
  // Data sem hora ("2027-01-19") é lida como meia-noite UTC e cairia no dia anterior em Brasília: fixa ao meio-dia.
  const data = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00-03:00` : iso
  return fmt.format(new Date(data))
}

export function dataDoEvento(e: Evento): string {
  return e.dataTexto ?? formatarData(e.inicio)
}
