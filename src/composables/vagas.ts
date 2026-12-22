import { hojeSP } from '../lib/data'
import { onMounted, ref } from 'vue'
import { listarVagas } from '../data'
import type { Vaga } from '../data/types'
import { supabase } from '../lib/supabase'

interface LinhaVaga { id: string; titulo: string; empresa: string | null; cidade: string | null; tipo: 'emprego' | 'estagio'; descricao: string | null; contato: string | null; link: string | null; imagem_url: string | null; validade: string | null }

export function daLinha(l: LinhaVaga): Vaga {
  return { id: l.id, titulo: l.titulo, empresa: l.empresa ?? '', cidade: l.cidade ?? '', tipo: l.tipo, descricao: l.descricao ?? undefined, contato: l.contato ?? undefined, link: l.link ?? undefined, imagem: l.imagem_url ?? undefined, validade: l.validade ?? undefined }
}

/** Com o banco ativo, o painel é a fonte das vagas (só publicadas e dentro da validade). Sem banco ou com erro, usa a lista estática. */
export function useVagas() {
  const vagas = ref<Vaga[]>(listarVagas())
  const carregando = ref(!!supabase)
  onMounted(async () => {
    if (!supabase) return
    const hoje = hojeSP()
    const { data, error } = await supabase.from('vagas').select('*').or(`validade.is.null,validade.gte.${hoje}`).order('criado_em', { ascending: false })
    if (!error && data) vagas.value = (data as LinhaVaga[]).map(daLinha)
    carregando.value = false
  })
  return { vagas, carregando }
}
