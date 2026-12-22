import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FiliacaoView from './FiliacaoView.vue'

const RouterLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const opts = { global: { stubs: { RouterLink } } }

describe('formulário de filiação (pré-visualização)', () => {
  it('avisa que é pré-visualização e valida os campos', async () => {
    const w = mount(FiliacaoView, opts)
    expect(w.find('[data-aviso-demo]').exists()).toBe(true)
    await w.find('form').trigger('submit')
    expect(w.text()).toContain('Informe seu nome completo.')
    expect(w.text()).toContain('Informe um e-mail válido.')
    expect(w.text()).toContain('Informe um telefone com DDD.')
    expect(w.text()).toContain('concordar com o uso dos dados')
    expect(w.find('[data-sucesso]').exists()).toBe(false)
  })
  it('com dados válidos mostra a confirmação', async () => {
    const w = mount(FiliacaoView, opts)
    await w.find('#f-nome').setValue('Maria da Silva')
    await w.find('#f-email').setValue('maria@exemplo.com')
    await w.find('#f-tel').setValue('(48) 99108-8042')
    await w.find('#f-aceite').setValue(true)
    await w.find('form').trigger('submit')
    await new Promise((r) => setTimeout(r, 500))
    await flushPromises()
    expect(w.find('[data-sucesso]').exists()).toBe(true)
  })
})
