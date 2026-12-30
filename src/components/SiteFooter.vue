<script setup lang="ts">
import { ref, computed } from 'vue'
import { portfolioStore } from '@/data/store'

const site = computed(() => portfolioStore.site)
const copied = ref(false)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(site.value.email)
  } catch {
    /* ignore clipboard restrictions */
  }
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1800)
}
</script>

<template>
  <footer id="contact" class="site-footer">
    <div class="container">
      <div class="footer-inner">
        <div>
          <div class="section-kicker">Contact</div>
          <h2 class="footer-title">{{ site.footerHeadline }}</h2>
          <p>{{ site.footerSub }}</p>
        </div>

        <div class="footer-links">
          <button type="button" class="btn btn-primary" @click="copyEmail">
            {{ copied ? 'Copied Email!' : 'Copy Email' }}
          </button>
          <span class="sr-only" aria-live="polite">{{ copied ? 'Email address copied to clipboard' : '' }}</span>
          <a v-if="site.itchUrl" :href="site.itchUrl" target="_blank" rel="noopener" class="btn btn-secondary">itch.io ↗</a>
          <a v-if="site.githubUrl" :href="site.githubUrl" target="_blank" rel="noopener" class="btn btn-secondary">GitHub ↗</a>
          <a v-if="site.linkedinUrl" :href="site.linkedinUrl" target="_blank" rel="noopener" class="btn btn-secondary">LinkedIn ↗</a>
        </div>
      </div>

      <div class="footer-note">
        <span>© {{ new Date().getFullYear() }} {{ site.brandName }} · {{ site.email }}</span>
        <span>
          <router-link to="/#games">Games</router-link> ·
          <router-link to="/journal">Journal</router-link> ·
          <router-link to="/resume">Resume</router-link>
        </span>
      </div>
    </div>
  </footer>
</template>
