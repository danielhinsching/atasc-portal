import { createRouter, createWebHistory } from 'vue-router'
import AgricolinoListaView from '../views/AgricolinoListaView.vue'
import AgricolinoView from '../views/AgricolinoView.vue'
import ContatoView from '../views/ContatoView.vue'
import ConteudoView from '../views/ConteudoView.vue'
import CursoView from '../views/CursoView.vue'
import CursosView from '../views/CursosView.vue'
import EmpregoView from '../views/EmpregoView.vue'
import EmpregosView from '../views/EmpregosView.vue'
import LivroConeaView from '../views/LivroConeaView.vue'
import EntidadeView from '../views/EntidadeView.vue'
import EscolasView from '../views/EscolasView.vue'
import EventoView from '../views/EventoView.vue'
import EventosView from '../views/EventosView.vue'
import FiliacaoView from '../views/FiliacaoView.vue'
import HomeView from '../views/HomeView.vue'
import LinksUteisView from '../views/LinksUteisView.vue'
import NoticiaView from '../views/NoticiaView.vue'
import NoticiasView from '../views/NoticiasView.vue'
import NaoEncontradoView from '../views/NaoEncontradoView.vue'
import NucleosView from '../views/NucleosView.vue'

import { useAuth } from '../stores/auth'

const admin = (c: () => Promise<unknown>) => c as () => Promise<never>

export const routes = [
  { path: '/', component: HomeView },
  { path: '/entidade', component: EntidadeView },
  { path: '/nucleos', component: NucleosView },
  { path: '/tecnico-agricola/:slug', component: ConteudoView },
  { path: '/empregos', component: EmpregosView },
  { path: '/empregos/:id', component: EmpregoView },
  { path: '/links-uteis', component: LinksUteisView },
  { path: '/escolas', component: EscolasView },
  { path: '/eventos', component: EventosView },
  { path: '/eventos/:slug', component: EventoView },
  { path: '/cursos', component: CursosView },
  { path: '/cursos/:slug', component: CursoView },
  { path: '/noticias', component: NoticiasView },
  { path: '/noticias/:slug', component: NoticiaView },
  { path: '/noticias-fenata', component: () => import('../views/NoticiasFenataView.vue') },
  { path: '/livro-conea', component: LivroConeaView },
  { path: '/agricolino', component: AgricolinoListaView },
  { path: '/agricolino/:id', component: AgricolinoView },
  { path: '/filie-se', component: FiliacaoView },
  { path: '/contato', component: ContatoView },
  { path: '/admin/entrar', component: admin(() => import('../views/admin/AdminEntrar.vue')), meta: { admin: true } },
  {
    path: '/admin',
    component: admin(() => import('../views/admin/AdminLayout.vue')),
    meta: { admin: true, requerLogin: true },
    children: [
      { path: '', component: admin(() => import('../views/admin/AdminHome.vue')) },
      { path: 'vagas', component: admin(() => import('../views/admin/AdminVagas.vue')) },
      { path: 'filiacoes', component: admin(() => import('../views/admin/AdminFiliacoes.vue')) },
      { path: 'galeria', component: admin(() => import('../views/admin/AdminGaleria.vue')) },
      { path: 'configuracoes', component: admin(() => import('../views/admin/AdminConfig.vue')) },
      { path: 'usuarios', component: admin(() => import('../views/admin/AdminUsuarios.vue')), meta: { soAdmin: true } },
      { path: ':modulo', component: admin(() => import('../views/admin/AdminModulo.vue')) },
    ],
  },
  { path: '/:pathMatch(.*)*', component: NaoEncontradoView },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  if (!to.matched.some((r) => r.meta.admin)) return true
  const auth = useAuth()
  await auth.iniciar()
  if (to.path === '/admin/entrar') return auth.logado ? '/admin' : true
  if (!auth.logado) return '/admin/entrar'
  if (to.matched.some((r) => r.meta.soAdmin) && !auth.admin) return '/admin'
  return true
})

const TITULOS: Record<string, string> = {
  entidade: 'A Entidade', nucleos: 'Núcleos regionais', 'tecnico-agricola': 'Técnico Agrícola', empregos: 'Empregos e estágios',
  'links-uteis': 'Links úteis', escolas: 'Escolas', eventos: 'Eventos', cursos: 'Cursos', noticias: 'Notícias', 'noticias-fenata': 'Notícias da FENATA',
  'livro-conea': 'Livro do CONEA', agricolino: 'Agricolino', 'filie-se': 'Filie-se', contato: 'Contato', admin: 'Painel',
}
router.afterEach((to) => {
  const base = 'ATASC · Técnicos Agrícolas de Santa Catarina'
  const t = TITULOS[to.path.split('/')[1] ?? '']
  document.title = t ? `${t} · ATASC` : base
})
