import { reactive } from 'vue'
import { supabase } from '../lib/supabase'

export interface ItemMenu {
  rotulo: string
  to?: string
  filhos?: ItemMenu[]
}

// Menu conforme 02-mapa-do-site.md: no máximo 8 itens no topo.
export const menuPrincipal: ItemMenu[] = [
  { rotulo: 'Início', to: '/' },
  {
    rotulo: 'A Entidade',
    filhos: [
      { rotulo: 'Histórico', to: '/entidade?aba=historico' },
      { rotulo: 'Missão', to: '/entidade?aba=missao' },
      { rotulo: 'Estatuto', to: '/entidade?aba=estatuto' },
      { rotulo: 'Diretoria', to: '/entidade?aba=diretoria' },
      { rotulo: 'Núcleos', to: '/nucleos' },
    ],
  },
  {
    rotulo: 'Técnico Agrícola',
    filhos: [
      { rotulo: 'Modalidades', to: '/tecnico-agricola/modalidades' },
      { rotulo: 'Atribuições', to: '/tecnico-agricola/atribuicoes' },
      { rotulo: 'Legislação', to: '/tecnico-agricola/legislacao' },
      { rotulo: 'Receituário', to: '/tecnico-agricola/receituario' },
      { rotulo: 'Empregos', to: '/empregos' },
      { rotulo: 'Links úteis', to: '/links-uteis' },
    ],
  },
  { rotulo: 'Escolas', to: '/escolas' },
  { rotulo: 'Eventos', to: '/eventos' },
  { rotulo: 'Cursos', to: '/cursos' },
  {
    rotulo: 'Notícias',
    filhos: [
      { rotulo: 'Todas as notícias', to: '/noticias' },
      { rotulo: 'Notícias da FENATA', to: '/noticias-fenata' },
      { rotulo: 'Agricolino', to: '/agricolino' },
    ],
  },
  { rotulo: 'Contato', to: '/contato' },
]

export const site = reactive({
  nome: 'ATASC',
  nomeCompleto: 'Associação Estadual dos Técnicos Agrícolas de Santa Catarina',
  sobre: 'Entidade que representa os técnicos agrícolas de Santa Catarina.',
  email: 'atasc@tecnicoagricolasc.com.br',
  telefone: '(48) 3223-5870',
  endereco: 'Rua Felipe Schmidt, 390, Ed. Florêncio Costa, Sala 1309, Centro, Florianópolis/SC, CEP 88010-001',
  // WhatsApp e celular da ATASC, enviados em 08/12/2026.
  whatsapp: '5548991088042',
  celular: '(48) 99108-8042',
  // Perfis enviados pela diretoria em 08/12/2026.
  redes: [
    { rotulo: 'Instagram da ATASC', tipo: 'instagram', url: 'https://www.instagram.com/atasc.sc', header: true },
    { rotulo: 'Instagram do SINTAGRI', tipo: 'instagram', url: 'https://www.instagram.com/sintagri' },
    { rotulo: 'Facebook do SINTAGRI/ATASC', tipo: 'facebook', url: 'https://www.facebook.com/Sintagriatasc/', header: true },
    { rotulo: 'LinkedIn da ATASC', tipo: 'linkedin', url: 'https://www.linkedin.com/in/associação-dos-técnicos-agrícolas-santa-catarina-87918b379' },
  ] as Array<{ rotulo: string; tipo: 'instagram' | 'facebook' | 'linkedin'; url: string; header?: boolean }>,
  // Destino do botão "Filie-se": formulário próprio (ainda em pré-visualização).
  filiacao: '/filie-se',
  // Portal do associado no Proind (PF e PJ usam a mesma entrada).
  proindPF: 'https://sweb.diretasistemas.com.br/prosindweb/index.php?sind=1660',
  proindPJ: 'https://sweb.diretasistemas.com.br/prosindweb/index.php?sind=1660',
  conea: 'https://conea.com.br/',
  unitagri: 'https://unitagri.com.br/',
  sintagri: 'https://www.tecnicoagricolasc.com.br/',
  // Agenda de TESTE (feriados do Brasil, pública do Google) até o Eliton liberar a agenda oficial da ATASC.
  agendaGoogleId: 'pt.brazilian#holiday@group.v.calendar.google.com' as string,
  agendaDeTeste: true,
})

export type Rede = { rotulo: string; tipo: 'instagram' | 'facebook' | 'linkedin'; url: string; header?: boolean }
export const CAMPOS_CONTATO = ['email', 'telefone', 'celular', 'whatsapp', 'endereco'] as const

/** Contatos e redes editados no painel (tabela config_site) valem sobre os valores acima; sem banco, ficam os padrões. */
export async function carregarConfigSite(): Promise<void> {
  if (!supabase) return
  const { data, error } = await supabase.from('config_site').select('chave,valor')
  if (error || !data) return
  for (const l of data as { chave: string; valor: unknown }[]) {
    if (l.chave === 'contato' && l.valor && typeof l.valor === 'object') {
      const v = l.valor as Record<string, unknown>
      for (const k of CAMPOS_CONTATO) if (typeof v[k] === 'string' && v[k]) site[k] = v[k] as string
    }
    if (l.chave === 'redes' && Array.isArray(l.valor)) site.redes = l.valor as Rede[]
  }
}
