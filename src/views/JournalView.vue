<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { portfolioStore } from '@/data/store'
import type { JournalCategory } from '@/data/types'
import MediaSmart from '@/components/MediaSmart.vue'

const route = useRoute()
const site = computed(() => portfolioStore.site)
const activeFilter = ref<'all' | JournalCategory>('all')

watch(
  () => route.query.cat,
  (cat) => {
    if (cat === 'startup' || cat === 'life' || cat === 'blog') activeFilter.value = cat
    else activeFilter.value = 'all'
  },
  { immediate: true }
)

const publishedPosts = computed(() => portfolioStore.journal.filter((p) => p.published))
const filteredPosts = computed(() => {
  if (activeFilter.value === 'all') return publishedPosts.value
  return publishedPosts.value.filter((p) => p.category === activeFilter.value)
})

const catLabels: Record<JournalCategory, string> = {
  startup: 'Startup',
  life: 'Life Update',
  blog: 'Blog'
}
</script>

<template>
  <main id="main-content">
    <section class="journal-hero">
      <div class="container">
        <div class="section-head" style="margin-bottom:24px;">
          <div>
            <div class="section-kicker">Personal Space · Block-Based Writing</div>
            <h1 class="section-title" style="font-size:clamp(2.1rem,4vw,3.1rem);">Journal &amp; Updates</h1>
            <p class="section-desc" style="margin-top:8px;">
              Separate from the games grid so studios stay focused — home for startup updates, life
              notes, and longer essays.
            </p>
          </div>
          <div class="filters" role="tablist" aria-label="Filter journal entries">
            <button class="filter-pill" :class="{ 'is-active': activeFilter === 'all' }" type="button" role="tab" :aria-selected="activeFilter === 'all'" @click="activeFilter = 'all'">All</button>
            <button class="filter-pill" :class="{ 'is-active': activeFilter === 'startup' }" type="button" role="tab" :aria-selected="activeFilter === 'startup'" @click="activeFilter = 'startup'">Startup</button>
            <button class="filter-pill" :class="{ 'is-active': activeFilter === 'life' }" type="button" role="tab" :aria-selected="activeFilter === 'life'" @click="activeFilter = 'life'">Life Updates</button>
            <button class="filter-pill" :class="{ 'is-active': activeFilter === 'blog' }" type="button" role="tab" :aria-selected="activeFilter === 'blog'" @click="activeFilter = 'blog'">Blogs</button>
          </div>
        </div>

        <div v-if="site.startup.enabled" class="startup-banner" style="margin-bottom:28px;">
          <div class="ph startup-logo-slot" style="padding:0;overflow:hidden;">
            <MediaSmart :src="site.startup.logoUrl" label="Logo" sub="" fit="contain" />
          </div>
          <div class="startup-copy">
            <span class="tag is-accent">My Startup</span>
            <h3>{{ site.startup.name }}</h3>
            <p>{{ site.startup.summary }}</p>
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
          </div>
        </div>

        <div v-if="filteredPosts.length" class="journal-grid">
          <router-link
            v-for="post in filteredPosts"
            :key="post.id"
            :to="`/journal/${post.slug}`"
            class="journal-card"
            :class="{ 'is-image-card': post.cardStyle === 'overlay' }"
          >
            <template v-if="post.cardStyle === 'overlay'">
              <div class="journal-card-bg" :class="{ 'is-alt-2': post.category === 'blog' }">
                <img
                  v-if="post.coverImage"
                  :src="post.coverImage"
                  :alt="post.title"
                  style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;"
                />
                <span v-else class="ph-label" style="color:rgba(255,255,255,0.52);">Cover Image Slot</span>
              </div>
              <div class="journal-card-scrim">
                <div class="journal-card-meta">
                  <span class="tag" :class="{ 'is-accent': post.category === 'startup' }">{{ catLabels[post.category] }}</span>
                  <span>{{ post.date }} · {{ post.readTime }}</span>
                </div>
                <h3>{{ post.title }}</h3>
                <p>{{ post.excerpt }}</p>
                <span class="card-footer-link">Read Post <span>→</span></span>
              </div>
            </template>

            <template v-else>
              <div class="journal-card-meta">
                <span class="tag" :class="{ 'is-accent': post.category === 'startup' }">{{ catLabels[post.category] }}</span>
                <span>{{ post.date }} · {{ post.readTime }}</span>
              </div>
              <h3>{{ post.title }}</h3>
              <p>{{ post.excerpt }}</p>
              <span class="card-footer-link">Read Post <span>→</span></span>
            </template>
          </router-link>
        </div>

        <p v-else class="mono" style="color:var(--ink-muted);padding:30px 0;">
          No posts in this category yet.
        </p>
      </div>
    </section>
  </main>
</template>
