<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { portfolioStore } from '@/data/store'

const route = useRoute()
const isDev = import.meta.env.DEV
const site = computed(() => portfolioStore.site)
const menuOpen = ref(false)

const isGamesActive = computed(
  () => route.path === '/' || route.path.startsWith('/games/')
)

function closeMenu() {
  menuOpen.value = false
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menuOpen.value) {
    closeMenu()
  }
}

watch(() => route.fullPath, closeMenu)

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <header class="site-header">
    <div class="container nav-inner">
      <router-link to="/" class="brand" @click="closeMenu">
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

      <button
        type="button"
        class="nav-menu-btn"
        :aria-expanded="menuOpen"
        aria-controls="mobile-nav"
        :aria-label="menuOpen ? 'Close navigation menu' : 'Open navigation menu'"
        @click="toggleMenu"
      >
        <svg v-if="!menuOpen" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
    </div>

    <nav
      v-if="menuOpen"
      id="mobile-nav"
      class="mobile-nav"
      aria-label="Mobile navigation"
    >
      <div class="container mobile-nav-inner">
        <router-link to="/#games" class="mobile-nav-link" :class="{ 'is-active': isGamesActive }" @click="closeMenu">Games</router-link>
        <router-link to="/journal" class="mobile-nav-link" :class="{ 'is-active': route.path.startsWith('/journal') }" @click="closeMenu">Journal</router-link>
        <router-link to="/#about" class="mobile-nav-link" @click="closeMenu">About</router-link>
        <router-link to="/resume" class="mobile-nav-link" :class="{ 'is-active': route.path === '/resume' }" @click="closeMenu">Resume</router-link>
        <router-link to="/#contact" class="mobile-nav-link" @click="closeMenu">Contact</router-link>
        <router-link v-if="isDev" to="/editor" class="mobile-nav-link is-editor" :class="{ 'is-active': route.path === '/editor' }" @click="closeMenu">
          Editor ↗
        </router-link>
      </div>
    </nav>
  </header>
</template>
