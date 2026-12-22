/** Data de hoje (AAAA-MM-DD) no fuso de Brasília — evita virar o dia às 21h como acontece com toISOString (UTC). */
export const hojeSP = (d = new Date()): string => d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
