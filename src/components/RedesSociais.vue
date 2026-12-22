<script setup lang="ts">
import { computed } from 'vue'
import { site } from '../config/site'

const props = withDefaults(defineProps<{ tamanho?: 'normal' | 'pequeno'; somenteHeader?: boolean }>(), { tamanho: 'normal', somenteHeader: false })
const redes = computed(() => site.redes.filter((r) => !props.somenteHeader || r.header))
</script>

<template>
  <ul class="flex items-center gap-1" aria-label="Redes sociais" data-redes>
    <li v-for="r in redes" :key="r.url">
      <a :href="r.url" target="_blank" rel="noopener noreferrer" :aria-label="r.rotulo" :title="r.rotulo"
        class="flex items-center justify-center rounded-full text-white/90 hover:bg-white/15 hover:text-white" :class="tamanho === 'pequeno' ? 'size-11' : 'size-11'">
        <svg v-if="r.tipo === 'instagram'" viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" /></svg>
        <svg v-else-if="r.tipo === 'facebook'" viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.600-1.500h1.700V3.400c-.3 0-1.300-.1-2.400-.1-2.400 0-4 1.400-4 4.100v2.400H7.700V13h2.700v8z" /></svg>
        <svg v-else viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true"><circle cx="6.800" cy="7.300" r="1.700" /><rect x="5.300" y="10" width="3" height="9" /><path d="M10.800 10h2.900v1.300c.5-.9 1.600-1.500 3-1.500 2.800 0 3.500 1.800 3.500 4.300V19h-3v-4.300c0-1.100-.1-2.200-1.500-2.200s-1.800 1-1.800 2.200V19h-3z" /></svg>
      </a>
    </li>
  </ul>
</template>
