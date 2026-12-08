import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CarrosselManual from './CarrosselManual.vue'

const scrollTo = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  scrollTo.mockClear()
  Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 300 })
})
afterEach(() => vi.useRealTimers())

const montar = (total = 2) => mount(CarrosselManual, { props: { rotulo: 'Teste', total, intervalo: 1000 }, slots: { default: '<div>a</div><div>b</div>' } })

describe('carrossel automático', () => {
  it('avança sozinho e volta ao primeiro no fim', () => {
    const w = montar()
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 300 }))
    w.unmount()
  })
  it('pausa enquanto o mouse está em cima', async () => {
    const w = montar()
    await w.trigger('mouseenter')
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    await w.trigger('mouseleave')
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    w.unmount()
  })
  it('com um item só não roda e ao desmontar para o timer', () => {
    const um = montar(1)
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    um.unmount()
    const w = montar()
    w.unmount()
    vi.advanceTimersByTime(5000)
    expect(scrollTo).not.toHaveBeenCalled()
  })
  it('respeita a preferência por menos movimento', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const w = montar()
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    w.unmount()
    vi.unstubAllGlobals()
  })
})
