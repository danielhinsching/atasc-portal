<script setup lang="ts">
import { ref } from 'vue'
import { modulo } from '../../admin/modulos'
import AdminCrud from '../../components/admin/AdminCrud.vue'
import { extrairVaga, lerBanner } from '../../lib/vagaOcr'
import { validarArquivo } from '../../lib/storage'

const m = modulo('vagas')!
const crud = ref<InstanceType<typeof AdminCrud> | null>(null)
const estado = ref<'ocioso' | 'lendo'>('ocioso')
const progresso = ref(0)
const msg = ref('')
const arrastando = ref(false)

async function processar(f: File | undefined) {
  msg.value = ''
  if (!f) return
  const erro = validarArquivo('midias', f)
  if (erro) { msg.value = erro; return }
  estado.value = 'lendo'; progresso.value = 0
  let dados: Record<string, string> = {}
  try {
    const x = extrairVaga(await lerBanner(f, (p) => (progresso.value = Math.round(p * 100))))
    dados = Object.fromEntries(Object.entries(x).filter(([, v]) => v).map(([k, v]) => [k, String(v)]))
    msg.value = Object.keys(dados).length > 1
      ? 'Preenchi o que consegui ler do banner. Confira cada campo antes de publicar.'
      : 'Não consegui ler texto nesse banner. A imagem foi anexada: preencha os campos à mão.'
  } catch {
    msg.value = 'A leitura automática falhou (talvez sem internet). A imagem foi anexada: preencha os campos à mão.'
  } finally { estado.value = 'ocioso' }
  crud.value?.abrirNovo(dados, { imagem_url: f })
}
function soltar(e: DragEvent) { arrastando.value = false; void processar(e.dataTransfer?.files?.[0]) }
</script>

<template>
  <div>
    <div
      class="mb-5 rounded-card border-2 border-dashed p-6 text-center" :class="arrastando ? 'border-primaria bg-green-50' : 'border-linha bg-white'"
      @dragover.prevent="arrastando = true" @dragleave="arrastando = false" @drop.prevent="soltar"
    >
      <p class="font-titulo font-bold text-escura">Arraste aqui o banner da vaga (PNG ou JPG)</p>
      <p class="mt-1 text-sm text-suave">O sistema lê o texto da imagem e já preenche cargo, empresa, cidade, contato e validade.</p>
      <label class="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-primaria px-6 font-titulo text-xs font-bold uppercase text-white hover:bg-escura">
        Escolher imagem
        <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" :disabled="estado === 'lendo'" @change="processar(($event.target as HTMLInputElement).files?.[0])" />
      </label>
      <p v-if="estado === 'lendo'" role="status" class="mt-3 text-sm">Lendo o banner… {{ progresso }}%</p>
      <p v-else-if="msg" role="status" class="mt-3 text-sm">{{ msg }}</p>
    </div>
    <AdminCrud ref="crud" :modulo="m" />
  </div>
</template>
