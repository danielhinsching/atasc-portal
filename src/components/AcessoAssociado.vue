<script setup lang="ts">
import { site } from '../config/site'

withDefaults(defineProps<{ variante?: 'header' | 'bloco' | 'pequeno' }>(), { variante: 'header' })
</script>

<template>
  <div class="flex gap-2" :class="variante === 'bloco' ? 'flex-col sm:flex-row' : ''">
    <a
      :href="site.proindPF"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center justify-center whitespace-nowrap rounded-full font-titulo font-bold uppercase tracking-wide"
      :class="[variante === 'pequeno' ? 'min-h-11 px-3 py-1 text-[11px] md:min-h-9' : 'min-h-11 px-4 py-2 text-xs', variante !== 'bloco' ? 'bg-destaque text-escura hover:brightness-95' : 'bg-primaria text-white hover:bg-escura']"
    >Associado PF</a>
    <a
      :href="site.proindPJ"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 font-titulo font-bold uppercase tracking-wide"
      :class="[variante === 'pequeno' ? 'min-h-11 px-3 py-1 text-[11px] md:min-h-9' : 'min-h-11 px-4 py-2 text-xs', variante !== 'bloco' ? 'border-white text-white hover:bg-white/10' : 'border-primaria text-primaria hover:bg-primaria hover:text-white']"
    >Empresa PJ</a>
  </div>
</template>
