import { ref } from 'vue'
import * as estatico from '../data'
import { sedes as sedesEstaticas } from '../data/sedes'
import type { Agricolino, Curso, Escola, Evento, LinkUtil, Noticia, Nucleo } from '../data/types'
import type { SedeEntidade } from '../data/sedes'
import { hojeSP } from '../lib/data'
import { supabase } from '../lib/supabase'

/* Fonte do conteúdo do site. Com o banco ativo e respondendo, o painel é a única fonte (inclusive se estiver vazio).
   Sem banco (testes, desenvolvimento) ou com erro, valem os dados estáticos de src/data. */
type L = Record<string, unknown>
const s = (v: unknown) => (v == null || v === '' ? undefined : String(v))

export const daNoticia = (l: L): Noticia => ({
  slug: String(l.slug), titulo: String(l.titulo), resumo: s(l.resumo) ?? '', corpo: s(l.conteudo) ?? '',
  publicadoEm: `${String(l.data_publicacao)}T12:00:00-03:00`, capa: s(l.imagem_url), arte: s(l.arte_url),
})
export const doEvento = (l: L, midias: string[]): Evento => ({
  slug: String(l.slug), titulo: String(l.titulo), inicio: s(l.data_inicio) ?? '', fim: s(l.data_fim), dataTexto: s(l.data_texto),
  local: [s(l.local), s(l.cidade)].filter(Boolean).join(', '), resumo: s(l.descricao) ?? '', capa: s(l.imagem_url) ?? '/exemplo/capa.svg', midias, link: s(l.link),
})
export const doCurso = (l: L, midias: string[]): Curso => ({
  slug: String(l.slug), titulo: String(l.titulo), dataTexto: s(l.data_texto), resumo: s(l.resumo) ?? s(l.descricao) ?? '', capa: s(l.imagem_url) ?? '/exemplo/capa.svg', midias,
})
export const doAgricolino = (l: L): Agricolino => ({
  id: String(l.id), mes: (s(l.data_edicao) ?? '').slice(0, 7), titulo: String(l.titulo), capa: s(l.capa_url) ?? '', pdf: s(l.pdf_url) ?? '',
})
export const doLink = (l: L): LinkUtil => ({ categoria: s(l.categoria) ?? 'Outros', titulo: String(l.titulo), url: String(l.url) })

const num = (v: unknown) => (v == null ? null : Number(v))
export const doNucleo = (l: L): Nucleo => ({
  id: String(l.chave ?? l.id), nome: String(l.nome), cidade: s(l.cidade) ?? '', lat: num(l.lat), lng: num(l.lng),
  organizado: l.organizado !== false, presidente: s(l.presidente), email: s(l.email), telefone: s(l.telefone),
})
export const daEscola = (l: L): Escola => ({
  id: String(l.chave ?? l.id), nome: String(l.nome), cidade: s(l.cidade) ?? '', tipo: s(l.tipo) ?? 'Escola', lat: num(l.lat), lng: num(l.lng),
  mantenedora: s(l.mantenedora), endereco: s(l.endereco), telefone: s(l.telefone), email: s(l.email), site: s(l.site),
})
export const daSede = (l: L): SedeEntidade => ({
  id: String(l.chave) as SedeEntidade['id'], sigla: s(l.sigla) ?? '', nome: String(l.nome), endereco: s(l.endereco) ?? '', telefone: s(l.telefone), email: s(l.email),
  site: s(l.site) ?? '', lat: Number(l.lat), lng: Number(l.lng), fachada: s(l.fachada_url),
})

const usaBanco = ref(false)
const db = {
  noticias: ref<Noticia[]>([]), eventos: ref<Evento[]>([]), cursos: ref<Curso[]>([]),
  agricolinos: ref<Agricolino[]>([]), links: ref<LinkUtil[]>([]),
  nucleos: ref<Nucleo[]>([]), escolas: ref<Escola[]>([]), sedes: ref<SedeEntidade[]>([]),
}
let carregou = false
let ultimaTentativa = 0

function midiasPor(linhas: L[] | null, chave: string): Map<string, string[]> {
  const m = new Map<string, string[]>()
  for (const l of linhas ?? []) m.set(String(l[chave]), [...(m.get(String(l[chave])) ?? []), String(l.url)])
  return m
}

export async function carregarConteudo(): Promise<void> {
  if (carregou || !supabase || Date.now() - ultimaTentativa < 30_000) return
  ultimaTentativa = Date.now()
  const q = (t: string) => supabase!.from(t).select('*')
  const [n, e, em, c, cm, a, k, nu, es, se] = await Promise.all([
    q('noticias').order('data_publicacao', { ascending: false }), q('eventos'), q('evento_midias').eq('tipo', 'foto').order('ordem'),
    q('cursos'), q('curso_midias').eq('tipo', 'foto').order('ordem'), q('agricolinos').order('data_edicao', { ascending: false }), q('links_uteis').order('ordem'),
    q('nucleos').order('cidade'), q('escolas').order('nome'), q('sede').order('criado_em'),
  ])
  if ([n, e, em, c, cm, a, k, nu, es, se].some((r) => r.error)) return // mantém o estático
  const mev = midiasPor(em.data, 'evento_id'); const mcu = midiasPor(cm.data, 'curso_id')
  db.noticias.value = (n.data as L[]).filter((x) => x.slug).map(daNoticia)
  db.eventos.value = (e.data as L[]).filter((x) => x.slug).map((x) => doEvento(x, mev.get(String(x.id)) ?? []))
  db.cursos.value = (c.data as L[]).filter((x) => x.slug).map((x) => doCurso(x, mcu.get(String(x.id)) ?? []))
  db.agricolinos.value = (a.data as L[]).map(doAgricolino)
  db.links.value = (k.data as L[]).map(doLink)
  db.nucleos.value = (nu.data as L[]).map(doNucleo)
  db.escolas.value = (es.data as L[]).map(daEscola)
  db.sedes.value = (se.data as L[]).filter((x) => x.chave).map(daSede)
  usaBanco.value = true
  carregou = true
}

export function useConteudo() {
  void carregarConteudo()
  return {
    listarNoticias(limite?: number): Noticia[] {
      if (!usaBanco.value) return estatico.listarNoticias(limite)
      const o = [...db.noticias.value].sort((x, y) => y.publicadoEm.localeCompare(x.publicadoEm))
      return limite ? o.slice(0, limite) : o
    },
    buscarNoticia: (slug: string) => (usaBanco.value ? db.noticias.value.find((x) => x.slug === slug) : estatico.buscarNoticia(slug)),
    listarEventos: (): Evento[] => (usaBanco.value ? [...db.eventos.value].sort((x, y) => y.inicio.localeCompare(x.inicio)) : estatico.listarEventos()),
    listarEventosFuturos(hoje: Date): Evento[] {
      if (!usaBanco.value) return estatico.listarEventosFuturos(hoje)
      const dia = hojeSP(hoje)
      return db.eventos.value.filter((x) => x.inicio && (x.inicio.length <= 10 ? x.inicio >= dia : new Date(x.inicio).getTime() > hoje.getTime())).sort((x, y) => x.inicio.localeCompare(y.inicio))
    },
    buscarEvento: (slug: string) => (usaBanco.value ? db.eventos.value.find((x) => x.slug === slug) : estatico.buscarEvento(slug)),
    listarCursos: (): Curso[] => (usaBanco.value ? db.cursos.value : estatico.listarCursos()),
    buscarCurso: (slug: string) => (usaBanco.value ? db.cursos.value.find((x) => x.slug === slug) : estatico.buscarCurso(slug)),
    listarAgricolinos: (): Agricolino[] => (usaBanco.value ? db.agricolinos.value : estatico.listarAgricolinos()),
    ultimaEdicao: (): Agricolino | null => (usaBanco.value ? db.agricolinos.value[0] ?? null : estatico.ultimaEdicao()),
    buscarAgricolino: (id: string) => (usaBanco.value ? db.agricolinos.value.find((x) => x.id === id) : estatico.buscarAgricolino(id)),
    listarNucleos: (): Nucleo[] => (usaBanco.value ? db.nucleos.value : estatico.listarNucleos()),
    listarEscolas: (): Escola[] => (usaBanco.value ? db.escolas.value : estatico.listarEscolas()),
    listarSedes: (): SedeEntidade[] => (usaBanco.value ? db.sedes.value : sedesEstaticas),
    listarLinks: (): LinkUtil[] => (usaBanco.value ? db.links.value : estatico.listarLinks()),
  }
}
