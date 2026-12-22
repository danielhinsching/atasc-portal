<script setup lang="ts">
import AcessoAssociado from '../components/AcessoAssociado.vue'
import CarrosselManual from '../components/CarrosselManual.vue'
import CardEvento from '../components/CardEvento.vue'
import CardNoticia from '../components/CardNoticia.vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import HeroDestaque from '../components/HeroDestaque.vue'
import MapaPontos from '../components/MapaPontos.vue'
import SecaoTitulo from '../components/SecaoTitulo.vue'
import { computed } from 'vue'
import { useConteudo } from '../composables/conteudo'
import { listarNucleos } from '../data'
import { pontosDeNucleos, pontosDeSedes } from '../lib/mapa'
import { cardsEntidades, livroConea } from '../data/entidades'
import { atalhosEco, bannersLaterais, instagramFenata, manchetesCfta, noticiasFenata } from '../data/fenata'
import { site } from '../config/site'

const fmtData = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR')

const { listarEventosFuturos, listarNoticias, ultimaEdicao } = useConteudo()
const noticias = computed(() => listarNoticias(3))
const eventos = computed(() => listarEventosFuturos(new Date()).slice(0, 3))
const edicao = computed(() => ultimaEdicao())
const pontosNucleos = [...pontosDeSedes(), ...pontosDeNucleos(listarNucleos())]
const perfisInstagram = [
  ...site.redes.filter((r) => r.tipo === 'instagram').map((r) => ({ rotulo: r.rotulo.replace(/^Instagram d[ao] /, ''), url: r.url })),
  { rotulo: 'FENATA', url: instagramFenata.href },
]
const destaques = computed(() => listarNoticias(5))
</script>

<template>
  <div class="mx-auto max-w-[1200px] space-y-10 px-5 py-6">
    <h1 class="sr-only">ATASC, Associação Estadual dos Técnicos Agrícolas de Santa Catarina</h1>
    <div data-bloco="destaque" class="grid gap-5 lg:grid-cols-[2fr_1fr]">
      <HeroDestaque v-if="destaques.length" :itens="destaques" />
      <EstadoVazio v-else mensagem="Nenhum destaque no momento." />
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <CarrosselManual rotulo="Leituras: Agricolino e Livro do CONEA" :total="edicao ? 2 : 1" data-carrossel="leituras">
          <RouterLink v-if="edicao" :to="`/agricolino/${edicao.id}`" data-card="agricolino" class="flex aspect-[1.83] w-full shrink-0 snap-center items-center gap-4 bg-gradient-to-br from-primaria to-escura p-4 text-white">
            <img :src="edicao.capa" :alt="`Capa: ${edicao.titulo}`" class="h-full w-auto rounded shadow-lg" />
            <span class="min-w-0"><span class="block text-[11px] font-bold uppercase text-destaque">Agricolino · mais recente</span><span class="mt-1 line-clamp-3 block font-titulo text-base font-bold leading-snug">{{ edicao.titulo }}</span><span class="mt-2 block text-xs font-bold uppercase">Ler agora →</span></span>
          </RouterLink>
          <RouterLink to="/livro-conea" data-banner="livro-conea" class="flex aspect-[1.83] w-full shrink-0 snap-center items-center gap-4 bg-gradient-to-br from-[#1f7a8c] to-[#0b3c49] p-4 text-white">
            <img :src="livroConea.capa" :alt="`Capa: ${livroConea.titulo}`" class="h-full w-auto rounded shadow-lg" />
            <span class="min-w-0"><span class="block text-[11px] font-bold uppercase text-destaque">Livro digital</span><span class="mt-1 line-clamp-3 block font-titulo text-base font-bold leading-snug">{{ livroConea.titulo }}</span><span class="mt-2 block text-xs font-bold uppercase">Ler o livro →</span></span>
          </RouterLink>
        </CarrosselManual>
        <CarrosselManual rotulo="Emprego Agrícola e TaShop" :total="bannersLaterais.length" data-carrossel="oportunidades">
          <a v-for="b in bannersLaterais" :key="b.href" :href="b.href" target="_blank" rel="noopener noreferrer" class="block aspect-[1.83] w-full shrink-0 snap-center">
            <img :src="b.src" :alt="b.alt" class="size-full object-cover" loading="lazy" />
          </a>
        </CarrosselManual>
      </div>
    </div>

    <section data-bloco="acesso" class="rounded-card bg-gradient-to-br from-primaria to-escura p-6 text-white shadow-card md:p-10">
      <div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 class="font-titulo text-3xl font-extrabold md:text-4xl">Filie-se à ATASC</h2>
          <p class="mt-2 max-w-xl text-lg text-white/90">Fortaleça sua profissão: representação, cursos, eventos e vantagens para o técnico agrícola catarinense.</p>
        </div>
        <RouterLink :to="site.filiacao" data-cta="filie-se" class="inline-flex min-h-14 shrink-0 items-center justify-center rounded-full bg-destaque px-10 py-3 font-titulo text-base font-extrabold uppercase tracking-wide text-escura shadow-lg hover:brightness-95">Quero me filiar</RouterLink>
      </div>
      <div class="mt-5 flex flex-wrap items-center gap-3 border-t border-white/20 pt-4 text-sm text-white/85">
        <span>Já é associado?</span>
        <AcessoAssociado variante="pequeno" />
      </div>
    </section>

    <section data-bloco="entidades" aria-label="Entidades do movimento">
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <a v-for="c in cardsEntidades" :key="c.id" :href="c.href" target="_blank" rel="noopener noreferrer" :data-entidade="c.id"
          class="relative overflow-hidden rounded-card p-6 text-white shadow-card transition hover:-translate-y-0.5" :style="{ background: `linear-gradient(135deg, ${c.de}, ${c.ate})` }">
          <span class="absolute -bottom-3 -right-1 text-7xl opacity-20" aria-hidden="true">{{ c.icone }}</span>
          <p class="font-titulo text-lg font-extrabold">{{ c.titulo }}</p>
          <p class="text-sm text-white/90">{{ c.subtitulo }}</p>
        </a>
      </div>
    </section>

    <section data-bloco="eventos">
      <SecaoTitulo titulo="Próximos eventos" to="/eventos" />
      <div v-if="eventos.length" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><CardEvento v-for="e in eventos" :key="e.slug" :evento="e" /></div>
      <EstadoVazio v-else mensagem="Nenhum evento agendado." />
    </section>

    <section data-bloco="noticias">
      <SecaoTitulo titulo="Últimas notícias" to="/noticias" />
      <div v-if="noticias.length" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><CardNoticia v-for="n in noticias" :key="n.slug" :noticia="n" /></div>
      <EstadoVazio v-else mensagem="Nenhuma notícia publicada ainda." />
    </section>

    <section data-bloco="atalhos" aria-label="Atalhos">
      <div class="grid gap-5 sm:grid-cols-3">
        <a v-for="c in atalhosEco" :key="c.id" :href="c.href" target="_blank" rel="noopener noreferrer" :data-card="c.id"
          class="relative overflow-hidden rounded-card p-6 text-white shadow-card transition hover:-translate-y-0.5" :style="{ background: `linear-gradient(135deg, ${c.de}, ${c.ate})` }">
          <span class="absolute -bottom-3 -right-1 text-7xl opacity-20" aria-hidden="true">{{ c.icone }}</span>
          <p class="font-titulo text-lg font-extrabold">{{ c.titulo }}</p>
          <p class="text-sm text-white/90">{{ c.subtitulo }}</p>
        </a>
      </div>
    </section>

    <section data-bloco="fenata" class="grid gap-8 lg:grid-cols-[2fr_1fr]">
      <div>
        <SecaoTitulo titulo="Notícias nacionais" to="/noticias-fenata" rotulo-link="Ver todas as notícias" />
        <ul class="space-y-4">
          <li v-for="n in noticiasFenata" :key="n.slug" class="flex gap-4 rounded-card bg-white p-4 shadow-card">
            <img :src="n.capa" alt="" referrerpolicy="no-referrer" class="h-24 w-36 shrink-0 rounded object-cover" loading="lazy" />
            <div class="min-w-0">
              <p class="text-xs text-suave">{{ fmtData(n.data) }}</p>
              <h3 class="font-titulo text-base font-bold"><a :href="n.href" target="_blank" rel="noopener noreferrer" class="hover:text-primaria">{{ n.titulo }}</a></h3>
              <p class="line-clamp-2 text-sm text-suave">{{ n.resumo }}</p>
              <a :href="n.href" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center text-xs font-bold uppercase text-primaria">Ler mais</a>
            </div>
          </li>
        </ul>
      </div>
      <aside class="space-y-6">
        <div data-widget="instagram" class="rounded-card bg-white p-5 shadow-card">
          <p class="mb-3 font-titulo text-sm font-bold uppercase text-texto">Instagram</p>
          <ul class="space-y-2">
            <li v-for="r in perfisInstagram" :key="r.url"><a :href="r.url" target="_blank" rel="noopener noreferrer" class="flex min-h-11 items-center justify-between rounded-full bg-primaria px-5 font-titulo text-xs font-bold uppercase text-white hover:bg-escura"><span>{{ r.rotulo }}</span><span aria-hidden="true">→</span></a></li>
          </ul>
        </div>
        <div data-widget="cfta" class="rounded-card bg-white p-5 shadow-card">
          <p class="mb-3 font-titulo text-sm font-bold uppercase text-texto">Direto do CFTA</p>
          <ul class="space-y-3 text-sm">
            <li v-for="m in manchetesCfta" :key="m.href" class="border-b border-linha pb-3 last:border-0 last:pb-0"><a :href="m.href" target="_blank" rel="noopener noreferrer" class="hover:text-primaria">{{ m.titulo }}</a></li>
          </ul>
        </div>
      </aside>
    </section>

    <section data-bloco="rede" aria-label="Núcleos e escolas" class="grid gap-5 sm:grid-cols-2">
      <RouterLink to="/nucleos" data-banner="nucleos" class="relative overflow-hidden rounded-card bg-gradient-to-br from-primaria to-escura p-6 text-white shadow-card transition hover:-translate-y-0.5">
        <span class="absolute -bottom-3 -right-1 text-7xl opacity-20" aria-hidden="true">📍</span>
        <p class="font-titulo text-xl font-extrabold">Núcleos regionais</p>
        <p class="text-sm text-white/90">Encontre o núcleo da ATASC mais perto de você.</p>
      </RouterLink>
      <RouterLink to="/escolas" data-banner="escolas" class="relative overflow-hidden rounded-card bg-gradient-to-br from-[#1f7a8c] to-[#0b3c49] p-6 text-white shadow-card transition hover:-translate-y-0.5">
        <span class="absolute -bottom-3 -right-1 text-7xl opacity-20" aria-hidden="true">🎓</span>
        <p class="font-titulo text-xl font-extrabold">Escolas de ensino agrícola</p>
        <p class="text-sm text-white/90">Conheça as escolas que formam técnicos agrícolas em SC.</p>
      </RouterLink>
    </section>

    <section data-bloco="mapa">
      <SecaoTitulo titulo="Núcleos pelo estado" to="/nucleos" rotulo-link="Ver mapa completo" />
      <MapaPontos :pontos="pontosNucleos" altura="h-72" lazy />
    </section>
  </div>
</template>
