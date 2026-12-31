<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { portfolioStore } from '@/data/store'
import { openLightbox } from '@/data/lightbox'
import MediaSmart from '@/components/MediaSmart.vue'
import BlockRenderer from '@/components/BlockRenderer.vue'
import MarkerSlipView from '@/views/MarkerSlipView.vue'

type TabId = 'design' | 'systems' | 'devlog'

const route = useRoute()
const router = useRouter()

const publishedGames = computed(() => portfolioStore.games.filter((g) => g.published))
const gameIndex = computed(() =>
  publishedGames.value.findIndex((g) => g.slug === route.params.slug)
)
const game = computed(() => (gameIndex.value >= 0 ? publishedGames.value[gameIndex.value] : null))

const prevGame = computed(() => {
  if (gameIndex.value < 0 || publishedGames.value.length < 2) return null
  const idx = (gameIndex.value - 1 + publishedGames.value.length) % publishedGames.value.length
  return publishedGames.value[idx]
})

const nextGame = computed(() => {
  if (gameIndex.value < 0 || publishedGames.value.length < 2) return null
  const idx = (gameIndex.value + 1) % publishedGames.value.length
  return publishedGames.value[idx]
})

const availableTabs = computed<{ id: TabId; label: string }[]>(() => {
  if (!game.value) return []
  const tabs: { id: TabId; label: string }[] = []
  if (game.value.pageMode === 'both' || game.value.pageMode === 'design') {
    tabs.push({ id: 'design', label: 'Game Design' })
  }
  if (game.value.pageMode === 'both' || game.value.pageMode === 'systems') {
    tabs.push({ id: 'systems', label: 'Systems & Code' })
  }
  if (game.value.devlogEnabled) {
    tabs.push({ id: 'devlog', label: 'Devlog' })
  }
  return tabs
})

const activeTab = ref<TabId>('design')

function syncTabFromQuery() {
  const queryTab = route.query.tab as TabId | undefined
  if (queryTab && availableTabs.value.some((t) => t.id === queryTab)) {
    activeTab.value = queryTab
  } else if (availableTabs.value.length) {
    activeTab.value = availableTabs.value[0].id
  }
}

watch([() => route.params.slug, () => route.query.tab, availableTabs], syncTabFromQuery, {
  immediate: true
})

function selectTab(tabId: TabId) {
  activeTab.value = tabId
  router.replace({ query: { ...route.query, tab: tabId } })
}

const currentBlocks = computed(() => {
  if (!game.value) return []
  if (activeTab.value === 'design') return game.value.designBlocks
  if (activeTab.value === 'systems') return game.value.systemsBlocks
  return []
})

const tocItems = computed(() =>
  currentBlocks.value
    .filter((b) => 'title' in b && b.title)
    .map((b) => ({ id: `block-${b.id}`, label: ('title' in b && b.title) || b.type }))
)
</script>

<template>
  <main id="main-content" v-if="game" :style="{ '--game-accent': game.accentColor }">
    <section class="case-hero">
      <div class="container">
        <router-link to="/#games" class="back-link">← Back to All Games</router-link>

        <div v-if="game.coverOrientation === 'portrait'" class="case-portrait-split">
          <div
            class="case-cover is-portrait"
            :class="{ 'is-zoomable': !!game.coverMedia }"
            :role="game.coverMedia ? 'button' : undefined"
            :tabindex="game.coverMedia ? 0 : undefined"
            :aria-label="game.coverMedia ? `Open ${game.title} cover fullscreen` : undefined"
            :style="game.coverMedia ? { cursor: 'zoom-in' } : undefined"
            @click="openLightbox(game.coverMedia, game.title)"
            @keydown.enter.prevent="game.coverMedia && openLightbox(game.coverMedia, game.title)"
            @keydown.space.prevent="game.coverMedia && openLightbox(game.coverMedia, game.title)"
          >
            <MediaSmart
              :src="game.coverMedia"
              :alt="game.title"
              fit="cover"
              eager
              label="Hero Portrait Cover · 9:16"
              sub="Add media in local /editor"
            />
          </div>

          <div class="case-header-top is-portrait-side">
            <div>
              <span class="tag is-accent">{{ game.status }} · {{ game.year }}</span>
              <h1 class="case-title">{{ game.title }}</h1>
              <p class="case-tagline">{{ game.tagline }}</p>
            </div>
            <div v-if="game.links.length" class="case-ctas">
              <a
                v-for="(link, idx) in game.links"
                :key="link.url"
                :href="link.url"
                target="_blank"
                rel="noopener"
                class="btn"
                :class="link.style === 'accent' || idx === 0 ? 'btn-accent' : 'btn-secondary'"
              >
                {{ link.label }} ↗
              </a>
            </div>
          </div>
        </div>

        <template v-else>
          <div class="case-header-top">
            <div>
              <span class="tag is-accent">{{ game.status }} · {{ game.year }}</span>
              <h1 class="case-title">{{ game.title }}</h1>
              <p class="case-tagline">{{ game.tagline }}</p>
            </div>
            <div v-if="game.links.length" class="case-ctas">
              <a
                v-for="(link, idx) in game.links"
                :key="link.url"
                :href="link.url"
                target="_blank"
                rel="noopener"
                class="btn"
                :class="link.style === 'accent' || idx === 0 ? 'btn-accent' : 'btn-secondary'"
              >
                {{ link.label }} ↗
              </a>
            </div>
          </div>

          <div v-if="game.slug === 'marker-slip'" class="case-embed-game">
            <MarkerSlipView embedded />
          </div>

          <div
            v-else
            class="case-cover"
            :class="{ 'is-zoomable': !!game.coverMedia }"
            :role="game.coverMedia ? 'button' : undefined"
            :tabindex="game.coverMedia ? 0 : undefined"
            :aria-label="game.coverMedia ? `Open ${game.title} cover fullscreen` : undefined"
            :style="game.coverMedia ? { cursor: 'zoom-in' } : undefined"
            @click="openLightbox(game.coverMedia, game.title)"
            @keydown.enter.prevent="game.coverMedia && openLightbox(game.coverMedia, game.title)"
            @keydown.space.prevent="game.coverMedia && openLightbox(game.coverMedia, game.title)"
          >
            <MediaSmart
              :src="game.coverMedia"
              :alt="game.title"
              fit="cover"
              eager
              label="Hero Cover / GIF / Trailer · 16:9"
              sub="Add media in local /editor"
            />
          </div>
        </template>

        <div class="specs-bar">
          <div class="spec-cell">
            <div class="spec-key">Role</div>
            <div class="spec-val">{{ game.specs.role }}</div>
          </div>
          <div class="spec-cell">
            <div class="spec-key">Engine</div>
            <div class="spec-val">{{ game.specs.engine }}</div>
          </div>
          <div class="spec-cell">
            <div class="spec-key">Team Size</div>
            <div class="spec-val">{{ game.specs.teamSize }}</div>
          </div>
          <div class="spec-cell">
            <div class="spec-key">Timeline</div>
            <div class="spec-val">{{ game.specs.timeline }}</div>
          </div>
          <div class="spec-cell">
            <div class="spec-key">Platform</div>
            <div class="spec-val">{{ game.specs.platform }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3-Tab Hybrid Switcher (only shown if more than 1 tab applies!) -->
    <div v-if="availableTabs.length > 1" class="case-tabs-wrap">
      <div class="container case-tabs-inner">
        <div class="case-tab-bar" role="tablist" aria-label="Case study views">
          <button
            v-for="tab in availableTabs"
            :key="tab.id"
            class="case-tab-btn"
            :class="{ 'is-active': activeTab === tab.id }"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            @click="selectTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- Active Tab Body -->
    <div class="container case-layout">
      <aside v-if="activeTab !== 'devlog' && tocItems.length > 1" class="case-toc" aria-label="On this page">
        <div class="toc-heading">{{ activeTab === 'design' ? 'Game Design' : 'Systems & Code' }}</div>
        <a
          v-for="item in tocItems"
          :key="item.id"
          :href="`#${item.id}`"
          class="toc-link"
        >
          {{ item.label }}
        </a>
      </aside>
      <div v-else></div>

      <!-- Design or Systems Block Stack -->
      <BlockRenderer v-if="activeTab !== 'devlog'" :blocks="currentBlocks" />

      <!-- Optional Per-Game Devlog Tab -->
      <div v-else class="case-blocks">
        <div class="devlog-wrap">
          <div class="devlog-top-row">
            <div>
              <div class="block-eyebrow">Development Log</div>
              <h2 class="block-title" style="margin-bottom:4px;">{{ game.title }} — Devlog</h2>
            </div>
          </div>
          <div v-if="game.devlogEntries.length" class="devlog-list">
            <article v-for="entry in game.devlogEntries" :key="entry.id" class="devlog-entry">
              <div class="devlog-date">{{ entry.date }}</div>
              <h4>{{ entry.title }}</h4>
              <p>{{ entry.body }}</p>
              <div v-if="entry.mediaUrl" style="margin-top:12px;border-radius:6px;overflow:hidden;border:1px solid var(--line);">
                <MediaSmart :src="entry.mediaUrl" :alt="entry.title" />
              </div>
            </article>
          </div>
          <p v-else class="mono" style="font-size:12px;color:var(--ink-muted);">
            No devlog entries yet — add entries inside /editor.
          </p>
        </div>
      </div>
    </div>

    <!-- Prev / Next Game Navigation -->
    <div v-if="prevGame && nextGame" class="container">
      <nav class="next-prev" aria-label="Adjacent games">
        <router-link :to="`/games/${prevGame.slug}`" class="np-card">
          <div class="np-label">← Previous Game</div>
          <div class="np-title">{{ prevGame.title }}</div>
        </router-link>
        <router-link :to="`/games/${nextGame.slug}`" class="np-card is-next">
          <div class="np-label">Next Game →</div>
          <div class="np-title">{{ nextGame.title }}</div>
        </router-link>
      </nav>
    </div>
  </main>

  <main id="main-content" v-else class="container" style="padding:100px 0;">
    <h1 class="section-title">Project not found</h1>
    <p style="margin:12px 0 24px;">That game slug doesn’t exist or isn’t published yet.</p>
    <router-link to="/" class="btn btn-primary">← Back to Portfolio</router-link>
  </main>
</template>
