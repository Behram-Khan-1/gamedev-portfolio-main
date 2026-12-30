<script setup lang="ts">
import { ref, computed } from 'vue'
import { portfolioStore } from '@/data/store'
import type { GameCategory } from '@/data/types'
import GandharaGoose from '@/components/GandharaGoose.vue'
import MediaSmart from '@/components/MediaSmart.vue'
import ToolIcon from '@/components/ToolIcon.vue'

const site = computed(() => portfolioStore.site)
const activeFilter = ref<'all' | GameCategory>('all')
const copied = ref(false)

const publishedGames = computed(() => portfolioStore.games.filter((g) => g.published))

const filteredGames = computed(() => {
  if (activeFilter.value === 'all') return publishedGames.value
  return publishedGames.value.filter((g) => g.category === activeFilter.value)
})

const categoryLabels: Record<GameCategory, string> = {
  games: 'Games',
  systems: 'Systems & Prototypes',
  jams: 'Game Jams',
  apps: 'Apps & Sims'
}

const filters = computed<{ id: 'all' | GameCategory; label: string }[]>(() => {
  const counts: Record<GameCategory, number> = { games: 0, systems: 0, jams: 0, apps: 0 }
  publishedGames.value.forEach((g) => {
    counts[g.category] = (counts[g.category] || 0) + 1
  })
  return [
    { id: 'all', label: `All (${publishedGames.value.length})` },
    { id: 'games', label: `Games (${counts.games})` },
    { id: 'systems', label: `Systems & Prototypes (${counts.systems})` },
    { id: 'jams', label: `Game Jams (${counts.jams})` },
    { id: 'apps', label: `Apps (${counts.apps})` }
  ]
})

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(site.value.email)
  } catch {
    /* ignore */
  }
  copied.value = true
  setTimeout(() => (copied.value = false), 1800)
}
</script>

<template>
  <main id="main-content">
    <!-- Hero Section -->
    <section id="hero" class="hero" :class="{ 'is-poster': site.heroLayout === 'poster' }">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">
            <span class="dot"></span>
            {{ site.eyebrowStatus }}
          </span>
          <h1 class="hero-title">
            {{ site.heroHeadlineLine1 }}<br />
            <span class="underline-ink">{{ site.heroHeadlineHighlight }}</span><br />
            {{ site.heroHeadlineLine3 }}
          </h1>
          <p class="hero-sub">{{ site.heroSub }}</p>
          <div class="hero-actions">
            <a href="#games" class="btn btn-primary">Explore Games ↓</a>
            <router-link to="/resume" class="btn btn-secondary">Resume</router-link>
          </div>
          <div class="hero-meta-links">
            <a v-if="site.itchUrl" :href="site.itchUrl" target="_blank" rel="noopener">itch.io</a>
            <a v-if="site.githubUrl" :href="site.githubUrl" target="_blank" rel="noopener">GitHub</a>
            <a v-if="site.linkedinUrl" :href="site.linkedinUrl" target="_blank" rel="noopener">LinkedIn</a>
            <button type="button" class="inline-link-btn" @click="copyEmail">
              {{ copied ? 'Copied!' : site.email }}
            </button>
            <span class="sr-only" aria-live="polite">{{ copied ? 'Email address copied to clipboard' : '' }}</span>
          </div>
        </div>

        <GandharaGoose />
      </div>
    </section>

    <!-- Games & Systems Showcase -->
    <section id="games" class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="section-kicker">01 / Selected Work</div>
            <h2 class="section-title">Games &amp; Systems</h2>
            <p class="section-desc">
              Click any project to read its dedicated design &amp; engineering breakdown.
            </p>
          </div>

          <div class="filters" role="tablist" aria-label="Filter projects">
            <button
              v-for="f in filters"
              :key="f.id"
              class="filter-pill"
              :class="{ 'is-active': activeFilter === f.id }"
              type="button"
              role="tab"
              :aria-selected="activeFilter === f.id"
              @click="activeFilter = f.id"
            >
              {{ f.label }}
            </button>
          </div>
        </div>

        <div class="games-grid">
          <article
            v-for="game in filteredGames"
            :key="game.id"
            class="game-card"
            :class="{
              'is-featured': game.featured && activeFilter === 'all',
              'is-portrait': game.coverOrientation === 'portrait' && !(game.featured && activeFilter === 'all')
            }"
            :style="{ '--game-accent': game.accentColor }"
          >
            <div class="card-accent-strip"></div>

            <div class="card-media-wrap">
              <router-link :to="`/games/${game.slug}`" class="card-media">
                <span v-if="game.mediaKind === 'gif'" class="gif-badge">GIF</span>
                <MediaSmart
                  :src="game.coverMedia"
                  :alt="game.title"
                  fit="cover"
                  :label="game.coverOrientation === 'portrait' ? 'Portrait · 3:4' : 'Cover / GIF Slot · 16:9'"
                  :sub="game.status"
                />
              </router-link>
              <div v-if="game.links.length" class="card-quick-links">
                <a
                  v-for="link in game.links.slice(0, 2)"
                  :key="link.url"
                  :href="link.url"
                  target="_blank"
                  rel="noopener"
                  class="icon-chip"
                >
                  {{ link.label }} ↗
                </a>
              </div>
            </div>

            <div class="card-body">
              <div class="card-meta-row">
                <span>{{ categoryLabels[game.category] }} · {{ game.year }}</span>
                <span>{{ game.company || game.specs.teamSize }}</span>
              </div>
              <h3 class="card-title">
                <router-link :to="`/games/${game.slug}`">{{ game.title }}</router-link>
              </h3>
              <p class="card-hook">{{ game.tagline }}</p>
              <div class="card-tags">
                <span
                  v-for="(tag, idx) in game.tags.slice(0, 4)"
                  :key="tag"
                  class="tag"
                  :class="{ 'is-accent': idx === 0 }"
                >
                  {{ tag }}
                </span>
              </div>
              <router-link :to="`/games/${game.slug}`" class="card-footer-link">
                {{ game.pageMode === 'systems' ? 'Read Systems Breakdown' : 'Read Case Study' }}
                <span>→</span>
              </router-link>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Startup & Venture Spotlight -->
    <section v-if="site.startup.enabled" id="startup" class="section">
      <div class="container">
        <div class="startup-banner">
          <div class="ph startup-logo-slot" style="padding:0;overflow:hidden;">
            <MediaSmart :src="site.startup.logoUrl" label="Logo" sub="" fit="contain" />
          </div>
          <div class="startup-copy">
            <span class="tag is-accent">{{ site.startup.badge }}</span>
            <h3>{{ site.startup.name }}</h3>
            <p>{{ site.startup.summary }}</p>
            <div v-if="site.startup.subItems.length" class="startup-subitems">
              <template v-for="item in site.startup.subItems" :key="item.label">
                <a
                  v-if="item.external && item.url"
                  :href="item.url"
                  target="_blank"
                  rel="noopener"
                  class="startup-pill"
                >
                  {{ item.label }} ↗
                </a>
                <router-link
                  v-else-if="item.url"
                  :to="item.url"
                  class="startup-pill"
                >
                  {{ item.label }}
                </router-link>
                <span v-else class="startup-pill">{{ item.label }}</span>
              </template>
            </div>
          </div>
          <div class="startup-actions">
            <a
              v-if="site.startup.websiteUrl"
              :href="site.startup.websiteUrl"
              target="_blank"
              rel="noopener"
              class="btn btn-primary btn-sm"
            >
              Visit Startup ↗
            </a>
            <router-link to="/journal?cat=startup" class="btn btn-secondary btn-sm">
              Startup Updates →
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- About & Craft Section -->
    <section id="about" class="section">
      <div class="container about-grid">
        <div class="about-portrait">
          <div class="ph" style="padding:0;overflow:hidden;">
            <MediaSmart :src="site.aboutPhotoUrl" :alt="site.brandName" label="Portrait · 4:5" sub="" />
          </div>
        </div>

        <div class="about-content">
          <div>
            <div class="section-kicker">02 / About &amp; Craft</div>
            <h2 class="section-title">A bit about how I work</h2>
          </div>

          <p v-for="(para, idx) in site.aboutParagraphs" :key="idx">{{ para }}</p>

          <div class="craft-cards is-two">
            <div v-for="card in site.craftCards" :key="card.title" class="craft-card">
              <h4>{{ card.title }}</h4>
              <p>{{ card.description }}</p>
            </div>
          </div>

          <div v-if="site.tools.length" class="tools-icon-section">
            <div class="tools-icon-label">Tools &amp; Engines</div>
            <div class="tools-icon-grid">
              <span v-for="tool in site.tools" :key="tool.name" class="tool-chip">
                <ToolIcon :icon="tool.icon" />
                {{ tool.name }}
              </span>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;">
            <router-link to="/resume" class="btn btn-primary btn-sm">View Full Resume →</router-link>
            <a v-if="site.resumePdfUrl" :href="site.resumePdfUrl" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
              Download PDF ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
