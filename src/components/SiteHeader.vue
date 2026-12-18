<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { portfolioStore } from '@/data/store'

const route = useRoute()
const isDev = import.meta.env.DEV
const site = computed(() => portfolioStore.site)

const isGamesActive = computed(
  () => route.path === '/' || route.path.startsWith('/games/')
)
</script>

<template>
  <header class="site-header">
    <div class="container nav-inner">
      <router-link to="/" class="brand">
        <span class="brand-mark">{{ site.brandInitials }}</span>
        <span>{{ site.brandName }}</span>
      </router-link>

      <nav class="nav-links" aria-label="Primary">
        <router-link to="/#games" class="nav-link" :class="{ 'is-active': isGamesActive }">Games</router-link>
        <router-link to="/journal" class="nav-link" :class="{ 'is-active': route.path.startsWith('/journal') }">Journal</router-link>
        <router-link to="/#about" class="nav-link">About</router-link>
        <router-link to="/resume" class="nav-link" :class="{ 'is-active': route.path === '/resume' }">Resume</router-link>
        <router-link to="/#contact" class="nav-link">Contact</router-link>
        <router-link v-if="isDev" to="/editor" class="nav-link is-editor" :class="{ 'is-active': route.path === '/editor' }">
          Editor ↗
        </router-link>
      </nav>
    </div>
  </header>
</template>
