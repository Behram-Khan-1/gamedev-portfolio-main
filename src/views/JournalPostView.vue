<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { portfolioStore } from '@/data/store'
import { openLightbox } from '@/data/lightbox'
import BlockRenderer from '@/components/BlockRenderer.vue'

const route = useRoute()
const post = computed(() =>
  portfolioStore.journal.find((p) => p.slug === route.params.slug && p.published)
)
</script>

<template>
  <main id="main-content" v-if="post" class="container" style="padding:48px 0 88px;">
    <router-link to="/journal" class="back-link">← Back to Journal</router-link>

    <article class="journal-reader" style="margin-top:14px;">
      <div class="journal-reader-head">
        <div>
          <div class="block-eyebrow">{{ post.category }} · {{ post.date }} · {{ post.readTime }}</div>
          <h1 style="font-size:clamp(1.8rem,3.4vw,2.6rem);">{{ post.title }}</h1>
        </div>
      </div>

      <div
        v-if="post.coverImage"
        role="button"
        tabindex="0"
        :aria-label="`Open ${post.title} cover fullscreen`"
        style="max-height:420px;overflow:hidden;border-bottom:1.5px solid var(--line-strong);cursor:zoom-in;"
        @click="openLightbox(post.coverImage, post.title)"
        @keydown.enter.prevent="openLightbox(post.coverImage, post.title)"
        @keydown.space.prevent="openLightbox(post.coverImage, post.title)"
      >
        <img :src="post.coverImage" :alt="post.title" style="width:100%;height:100%;object-fit:cover;display:block;" />
      </div>

      <div class="journal-reader-body">
        <BlockRenderer :blocks="post.blocks" />
      </div>
    </article>
  </main>

  <main id="main-content" v-else class="container" style="padding:100px 0;">
    <h1 class="section-title">Post not found</h1>
    <router-link to="/journal" class="btn btn-primary" style="margin-top:20px;">← Back to Journal</router-link>
  </main>
</template>
