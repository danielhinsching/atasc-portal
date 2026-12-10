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
  it('o destaque é um carrossel só de notícias, com setas, que passa sozinho e pausa ao apontar', async () => {
    vi.useFakeTimers()
    const itens = [1, 2, 3].map((n) => ({ slug: `n${n}`, titulo: `N${n}`, resumo: 'x', corpo: '', publicadoEm: '2026-01-0' + n + 'T00:00:00Z' }))
    const w = mount(HeroDestaque, { ...opts, props: { itens } })
    expect(w.findAll('article').length).toBe(3)
    expect(w.text()).not.toContain('Evento')
    expect(w.find('[aria-label="Próxima notícia"]').exists()).toBe(true)
    expect(w.find('[aria-label="Notícia anterior"]').exists()).toBe(true)
    await w.find('[aria-label="Próxima notícia"]').trigger('click')
    expect(w.findAll('[aria-current="true"]').length).toBe(1)
    expect(w.find('[aria-label="Ir para a notícia 2"]').attributes('aria-current')).toBe('true')
    await w.find('[aria-label="Notícia anterior"]').trigger('click')
    await w.find('[aria-label="Notícia anterior"]').trigger('click') // dá a volta até a última
    expect(w.find('[aria-label="Ir para a notícia 3"]').attributes('aria-current')).toBe('true')
    await w.trigger('mouseenter'); vi.advanceTimersByTime(20000)
    expect(w.find('[aria-label="Ir para a notícia 3"]').attributes('aria-current')).toBe('true') // pausado
    await w.trigger('mouseleave'); vi.advanceTimersByTime(6100); await w.vm.$nextTick()
    expect(w.find('[aria-label="Ir para a notícia 1"]').attributes('aria-current')).toBe('true') // passou sozinho e voltou ao início
    w.unmount(); vi.useRealTimers()
  })
  it('um único destaque não mostra setas', () => {
    const w = mount(HeroDestaque, { ...opts, props: { itens: [{ slug: 'a', titulo: 'A', resumo: 'x', corpo: '', publicadoEm: '2026-01-01T00:00:00Z' }] } })
    expect(w.find('[aria-label="Próxima notícia"]').exists()).toBe(false)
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
  it('tem o destaque e os dois carrosséis laterais (leituras e oportunidades), todos passando sozinhos', async () => {
    vi.resetModules()
    const spy = vi.spyOn(globalThis, 'setInterval')
    const { default: Home } = await import('./HomeView.vue')
    const w = mount(Home, opts)
    expect(w.find('[data-carrossel="leituras"] [data-card="agricolino"]').exists()).toBe(true)
    expect(w.find('[data-carrossel="leituras"] [data-banner="livro-conea"]').attributes('href')).toBe('/livro-conea')
    expect(w.findAll('[data-carrossel="oportunidades"] a').map((a) => a.attributes('href'))).toEqual(['https://empregoagricola.com.br/', 'https://tashop.com.br/'])
    expect(spy).toHaveBeenCalledTimes(3)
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
