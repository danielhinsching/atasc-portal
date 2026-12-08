import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { pontosDeNucleos } from '../lib/mapa'
import { listarNucleos } from '../data'

const RouterLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const opts = { global: { stubs: { RouterLink } } }



describe('mapa de núcleos', () => {
  it('só desenha pino para pontos com coordenadas, sem serviço externo', async () => {
    const { default: MapaPontos } = await import('./MapaPontos.vue')
    const pontos = pontosDeNucleos(listarNucleos())
    const w = mount(MapaPontos, { props: { pontos } })
    await flushPromises()
    const pinos = w.findAll('[data-pino]')
    expect(pinos).toHaveLength(pontos.filter((p) => p.lat !== null).length)
    expect(pinos.length).toBeLessThan(pontos.length)
    expect(w.html()).not.toContain('openstreetmap')
    expect(w.findAll('path').length).toBeGreaterThan(250)
  })

  it('clicar num pino abre o cartão do ponto e avisa quem usa o mapa', async () => {
    const { default: MapaPontos } = await import('./MapaPontos.vue')
    const pontos = pontosDeNucleos(listarNucleos())
    const w = mount(MapaPontos, { props: { pontos } })
    await flushPromises()
    await w.find('[data-pino]').trigger('click')
    expect(w.emitted('selecionar')).toHaveLength(1)
    expect(w.find('[role="status"]').text()).toContain('Núcleo')
  })

  it('a lista mostra núcleo sem localização e Campo Erê como não organizado', async () => {
    const { default: NucleosView } = await import('../views/NucleosView.vue')
    const w = mount(NucleosView, opts)
    await flushPromises()
    expect(w.text()).toContain('sem localização no mapa')
    expect(w.text()).toContain('Campo Erê (não organizado)')
  })

  it('clicar num item da lista seleciona o ponto', async () => {
    const { default: NucleosView } = await import('../views/NucleosView.vue')
    const w = mount(NucleosView, opts)
    await flushPromises()
    const botoes = w.findAll('ul button').filter((b) => !b.attributes('disabled'))
    await botoes[0].trigger('click')
    expect(botoes[0].classes()).toContain('border-primaria')
  })

  it('com lazy só inicia o mapa quando a área fica visível', async () => {
    let aoVer: ((e: Array<{ isIntersecting: boolean }>) => void) | undefined
    class IO { constructor(cb: typeof aoVer) { aoVer = cb } observe() {} disconnect() {} }
    vi.stubGlobal('IntersectionObserver', IO)
    const { default: MapaPontos } = await import('./MapaPontos.vue')
    const w = mount(MapaPontos, { props: { pontos: pontosDeNucleos(listarNucleos()), lazy: true } })
    await flushPromises()
    expect(w.findAll('[data-pino]')).toHaveLength(0)
    aoVer?.([{ isIntersecting: true }])
    await flushPromises()
    expect(w.findAll('[data-pino]').length).toBeGreaterThan(0)
    vi.unstubAllGlobals()
  })

  it('mostra só o presidente e nunca e-mail ou telefone enquanto não houver autorização (LGPD)', () => {
    const nucleos = listarNucleos()
    const pontos = pontosDeNucleos(nucleos)
    expect(pontos.every((p) => !/@|\(\d{2}\)/.test(p.contato ?? ''))).toBe(true)
    expect(pontos.find((p) => p.id === 'chapeco')?.contato).toBe('Juarez Antonio Paduan')
    expect(pontosDeNucleos([{ id: 'x', nome: 'X', cidade: 'X', lat: 1, lng: 1, organizado: true }])[0].contato).toBeUndefined()
  })
})
