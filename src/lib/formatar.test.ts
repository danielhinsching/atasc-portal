import { describe, expect, it } from 'vitest'
import { formatarData } from './formatar'

describe('formatarData', () => {
  it('data sem hora não volta um dia', () => {
    expect(formatarData('2027-01-19')).toBe('19/01/2027')
    expect(formatarData('2026-09-09')).toBe('09/09/2026')
  })
  it('data com hora usa o horário de Brasília', () => {
    expect(formatarData('2026-11-27T12:00:00-03:00')).toBe('27/11/2026')
    expect(formatarData('2026-11-27T01:00:00-03:00')).toBe('27/11/2026')
  })
})
