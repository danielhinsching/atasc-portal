import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import HeroDestaque from '../components/HeroDestaque.vue'

const RouterLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const opts = { global: { stubs: { RouterLink } } }

describe('Início', () => {
  it('mostra os blocos na ordem de 04', async () => {
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    const ordem = w.findAll('[data-bloco]').map((e) => e.attributes('data-bloco'))
    expect(ordem).toEqual(['destaque', 'acesso', 'entidades', 'eventos', 'noticias', 'atalhos', 'fenata', 'rede', 'mapa'])
  })
  it('com listas vazias mostra estado vazio em cada bloco', async () => {
    vi.resetModules()
    vi.doMock('../data', () => ({ listarNoticias: () => [], listarEventosFuturos: () => [], ultimaEdicao: () => null, listarNucleos: () => [] }))
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.text()).toContain('Nenhum evento agendado.')
    expect(w.text()).toContain('Nenhuma notícia publicada ainda.')
    expect(w.text()).toContain('Nenhum destaque no momento.')
    vi.doUnmock('../data')
  })
  it('o destaque não usa timer de rotação automática', () => {
    const spy = vi.spyOn(globalThis, 'setInterval')
    mount(HeroDestaque, { ...opts, props: { itens: [
      { slug: 'a', titulo: 'A', resumo: 'x', corpo: '', publicadoEm: '2026-01-01T00:00:00Z' },
      { slug: 'b', titulo: 'B', resumo: 'y', corpo: '', publicadoEm: '2026-01-02T00:00:00Z' },
    ] } })
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})

describe('Início: entidades da ATASC', () => {
  it('traz cards de Unitagri, CONEA e Sintagri e o banner do Livro do CONEA', async () => {
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.findAll('[data-entidade]').map((e) => e.attributes('data-entidade'))).toEqual(['sintagri', 'conea', 'unitagri', 'cfta'])
    expect(w.find('[data-banner="livro-conea"]').attributes('href')).toBe('/livro-conea')
  })
})

describe('Início: referência ATARGS', () => {
  it('traz os cards de atalho, incluindo a Tabela de Honorários', async () => {
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.findAll('[data-card]').map((e) => e.attributes('data-card'))).toEqual(['tashop', 'honorarios', 'ebooks'])
    expect(w.find('[data-card="honorarios"]').attributes('href')).toBe('https://honorarios.fenata.com.br/')
  })
  it('mostra os Instagram da ATASC, SINTAGRI e FENATA e Direto do CFTA', async () => {
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.findAll('[data-widget="instagram"] a').map((a) => a.attributes('href'))).toEqual(['https://www.instagram.com/atasc.sc', 'https://www.instagram.com/sintagri', 'https://instagram.com/fenatabrasil'])
    expect(w.findAll('[data-widget="cfta"] li').length).toBe(8)
  })
})

describe('Notícias da FENATA', () => {
  it('lista todas as 52 notícias, mais recentes primeiro, com paginação', async () => {
    const { todasNoticiasFenata } = await import('../data/fenata-todas')
    expect(todasNoticiasFenata).toHaveLength(52)
    const datas = todasNoticiasFenata.map((n) => n.data)
    expect(datas).toEqual([...datas].sort().reverse())
    const { default: V } = await import('./NoticiasFenataView.vue')
    const w = mount(V, opts)
    expect(w.findAll('li')).toHaveLength(12)
    await w.find('button').trigger('click')
    expect(w.findAll('li')).toHaveLength(24)
  })
})

describe('Início: carrosséis e filiação', () => {
  it('tem dois carrosséis (leituras e oportunidades) que passam sozinhos', async () => {
    vi.resetModules()
    const spy = vi.spyOn(globalThis, 'setInterval')
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.find('[data-carrossel="leituras"] [data-card="agricolino"]').exists()).toBe(true)
    expect(w.find('[data-carrossel="leituras"] [data-banner="livro-conea"]').attributes('href')).toBe('/livro-conea')
    expect(w.findAll('[data-carrossel="oportunidades"] a').map((a) => a.attributes('href'))).toEqual(['https://empregoagricola.com.br/', 'https://tashop.com.br/'])
    expect(spy).toHaveBeenCalledTimes(2)
    w.unmount()
    spy.mockRestore()
  })
  it('destaca o Filie-se e traz os banners de núcleos e escolas', async () => {
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.find('[data-cta="filie-se"]').text()).toContain('filiar')
    expect(w.find('[data-cta="filie-se"]').attributes('href')).toBe('/filie-se')
    expect(w.find('[data-banner="nucleos"]').attributes('href')).toBe('/nucleos')
    expect(w.find('[data-banner="escolas"]').attributes('href')).toBe('/escolas')
  })
})
