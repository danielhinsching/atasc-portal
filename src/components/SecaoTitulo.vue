<script setup lang="ts">
defineProps<{ titulo: string; to?: string; rotuloLink?: string; h1?: boolean }>()
</script>

<template>
  <div class="mb-5 flex items-end justify-between gap-4">
    <component :is="h1 ? 'h1' : 'h2'" class="border-l-4 border-primaria pl-3 font-titulo text-xl font-bold uppercase text-texto">{{ titulo }}</component>
    <RouterLink v-if="to" :to="to" class="inline-flex min-h-11 items-center text-sm font-semibold text-primaria hover:underline">{{ rotuloLink ?? 'Ver todos' }}</RouterLink>
  </div>
</template>
