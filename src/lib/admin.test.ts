import { describe, expect, it } from 'vitest'
import { validarArquivo } from './storage'
import { slugify } from './texto'
import { extrairVaga } from './vagaOcr'

const BANNER = `VAGA ABERTA
Empresa: Cooperativa Agrícola Vale
Técnico Agrícola
Atuação em Chapecó/SC
Enviar currículo para rh@vale.coop.br ou (49) 99912-3456
Inscrições até 15/01/2027
www.vale.coop.br/trabalhe`

describe('extrairVaga', () => {
  it('lê cargo, empresa, cidade, contato, link e validade do texto do banner', () => {
    const v = extrairVaga(BANNER)
    expect(v.titulo).toBe('Técnico Agrícola')
    expect(v.empresa).toBe('Cooperativa Agrícola Vale')
    expect(v.cidade).toBe('Chapecó/SC')
    expect(v.contato).toContain('rh@vale.coop.br')
    expect(v.link).toBe('https://www.vale.coop.br/trabalhe')
    expect(v.validade).toBe('2027-01-15')
    expect(v.tipo).toBe('emprego')
  })
  it('reconhece estágio e ignora data impossível', () => {
    const v = extrairVaga('Vaga de estágio em agronomia\nAté 31/02/2027')
    expect(v.tipo).toBe('estagio')
    expect(v.validade).toBeUndefined()
  })
  it('texto vazio não quebra', () => { expect(extrairVaga('  \n ')).toEqual({}) })
})

describe('arquivos e slug', () => {
  it('recusa tipo e tamanho fora do limite', () => {
    expect(validarArquivo('midias', { size: 1000, type: 'image/png' })).toBeNull()
    expect(validarArquivo('midias', { size: 6 * 1024 * 1024, type: 'image/png' })).toMatch(/5 MB/)
    expect(validarArquivo('midias', { size: 10, type: 'application/pdf' })).toMatch(/Tipo/)
    expect(validarArquivo('documentos', { size: 31 * 1024 * 1024, type: 'application/pdf' })).toMatch(/30 MB/)
  })
  it('slugify tira acentos e símbolos', () => { expect(slugify('Posse do CFTA: São José!')).toBe('posse-do-cfta-sao-jose') })
})
