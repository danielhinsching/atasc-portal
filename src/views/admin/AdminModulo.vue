<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { modulo } from '../../admin/modulos'
import AdminCrud from '../../components/admin/AdminCrud.vue'

const route = useRoute()
const m = computed(() => modulo(String(route.params.modulo)))
</script>

<template>
  <AdminCrud v-if="m" :key="m.id" :modulo="m" />
  <p v-else>Seção não encontrada.</p>
</template>
