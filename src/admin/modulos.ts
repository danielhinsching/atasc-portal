import type { Bucket } from '../lib/storage'

export type TipoCampo = 'texto' | 'textarea' | 'data' | 'url' | 'numero' | 'select' | 'imagem' | 'pdf'
export interface Campo {
  chave: string
  rotulo: string
  tipo: TipoCampo
  obrigatorio?: boolean
  opcoes?: { valor: string; rotulo: string }[]
  ajuda?: string
  bucket?: Bucket
}
export interface Modulo {
  id: string
  tabela: string
  rotulo: string
  singular: string
  campos: Campo[]
  colunas: string[]
  ordem: { coluna: string; asc?: boolean }
  /** Gera o slug a partir deste campo quando a tabela tem coluna slug. */
  slugDe?: string
  publicadoPadrao?: boolean
}

const img = (chave: string, rotulo = 'Imagem'): Campo => ({ chave, rotulo, tipo: 'imagem', bucket: 'midias', ajuda: 'JPG, PNG ou WebP, até 5 MB.' })

export const MODULOS: Modulo[] = [
  {
    id: 'noticias', tabela: 'noticias', rotulo: 'Notícias', singular: 'notícia', slugDe: 'titulo',
    campos: [
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true },
      { chave: 'data_publicacao', rotulo: 'Data', tipo: 'data', obrigatorio: true },
      { chave: 'resumo', rotulo: 'Resumo (aparece nos cards)', tipo: 'textarea' },
      { chave: 'conteudo', rotulo: 'Texto da notícia', tipo: 'textarea' },
      img('imagem_url', 'Foto de capa'),
      img('arte_url', 'Arte ou cartaz completo (aparece dentro da notícia)'),
    ],
    colunas: ['titulo', 'data_publicacao'], ordem: { coluna: 'data_publicacao' },
  },
  {
    id: 'eventos', tabela: 'eventos', rotulo: 'Eventos', singular: 'evento', slugDe: 'titulo',
    campos: [
      { chave: 'titulo', rotulo: 'Nome do evento', tipo: 'texto', obrigatorio: true },
      { chave: 'data_inicio', rotulo: 'Início', tipo: 'data' },
      { chave: 'data_fim', rotulo: 'Fim', tipo: 'data' },
      { chave: 'data_texto', rotulo: 'Data por extenso (só se a data exata não é conhecida)', tipo: 'texto' },
      { chave: 'local', rotulo: 'Local', tipo: 'texto' },
      { chave: 'cidade', rotulo: 'Cidade', tipo: 'texto' },
      { chave: 'descricao', rotulo: 'Resumo / descrição do evento', tipo: 'textarea' },
      { chave: 'link', rotulo: 'Link (inscrição ou site)', tipo: 'url' },
      img('imagem_url', 'Imagem de capa'),
    ],
    colunas: ['titulo', 'data_inicio', 'cidade'], ordem: { coluna: 'data_inicio' },
  },
  {
    id: 'cursos', tabela: 'cursos', rotulo: 'Cursos', singular: 'curso', slugDe: 'titulo',
    campos: [
      { chave: 'titulo', rotulo: 'Nome do curso', tipo: 'texto', obrigatorio: true },
      { chave: 'data_inicio', rotulo: 'Início', tipo: 'data' },
      { chave: 'data_texto', rotulo: 'Data e detalhes (texto que aparece no card)', tipo: 'texto', ajuda: 'Ex.: 10 e 11 de julho · 12 horas · Cetrecampos, Campos Novos' },
      { chave: 'resumo', rotulo: 'Resumo', tipo: 'textarea' },
      { chave: 'carga_horaria', rotulo: 'Carga horária', tipo: 'texto' },
      { chave: 'local', rotulo: 'Local ou formato', tipo: 'texto' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { chave: 'link', rotulo: 'Link de inscrição', tipo: 'url' },
      img('imagem_url', 'Imagem de capa'),
    ],
    colunas: ['titulo', 'data_inicio'], ordem: { coluna: 'data_inicio' },
  },
  {
    id: 'agricolino', tabela: 'agricolinos', rotulo: 'Agricolino', singular: 'edição',
    campos: [
      { chave: 'titulo', rotulo: 'Título da edição', tipo: 'texto', obrigatorio: true },
      { chave: 'edicao', rotulo: 'Número ou mês', tipo: 'texto' },
      { chave: 'data_edicao', rotulo: 'Data da edição', tipo: 'data' },
      { chave: 'pdf_url', rotulo: 'PDF da revista', tipo: 'pdf', bucket: 'agricolino', ajuda: 'PDF de até 30 MB.' },
      { chave: 'capa_url', rotulo: 'Capa (imagem)', tipo: 'imagem', bucket: 'agricolino', ajuda: 'JPG, PNG ou WebP.' },
    ],
    colunas: ['titulo', 'data_edicao'], ordem: { coluna: 'data_edicao' },
  },
  {
    id: 'links', tabela: 'links_uteis', rotulo: 'Links úteis', singular: 'link', publicadoPadrao: true,
    campos: [
      { chave: 'titulo', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
      { chave: 'url', rotulo: 'Endereço (URL)', tipo: 'url', obrigatorio: true },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'texto' },
      { chave: 'ordem', rotulo: 'Ordem', tipo: 'numero' },
    ],
    colunas: ['titulo', 'categoria'], ordem: { coluna: 'ordem', asc: true },
  },
  {
    id: 'documentos', tabela: 'documentos', rotulo: 'Documentos', singular: 'documento',
    campos: [
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'texto', ajuda: 'Ex.: Estatuto, Atas, Editais.' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { chave: 'arquivo_url', rotulo: 'Arquivo (PDF)', tipo: 'pdf', bucket: 'documentos', ajuda: 'PDF de até 30 MB.' },
    ],
    colunas: ['titulo', 'categoria'], ordem: { coluna: 'criado_em' },
  },
  {
    id: 'vagas', tabela: 'vagas', rotulo: 'Vagas', singular: 'vaga',
    campos: [
      { chave: 'titulo', rotulo: 'Cargo / título da vaga', tipo: 'texto', obrigatorio: true },
      { chave: 'empresa', rotulo: 'Empresa', tipo: 'texto' },
      { chave: 'cidade', rotulo: 'Cidade(s)', tipo: 'texto' },
      { chave: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, opcoes: [{ valor: 'emprego', rotulo: 'Emprego' }, { valor: 'estagio', rotulo: 'Estágio' }] },
      { chave: 'contato', rotulo: 'Contato (e-mail ou telefone)', tipo: 'texto' },
      { chave: 'link', rotulo: 'Link para se candidatar', tipo: 'url' },
      { chave: 'validade', rotulo: 'Válida até', tipo: 'data', ajuda: 'Depois dessa data a vaga sai do site sozinha.' },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      img('imagem_url', 'Banner da vaga'),
    ],
    colunas: ['titulo', 'empresa', 'validade'], ordem: { coluna: 'criado_em' },
  },
]

export const modulo = (id: string) => MODULOS.find((m) => m.id === id)
