<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import ImageLightbox from '@/components/ImageLightbox.vue'

const route = useRoute()
const isEditor = computed(() => route.path === '/editor')
</script>

<template>
  <SiteHeader />
  <router-view />
  <SiteFooter v-if="!isEditor" />
  <ImageLightbox />
</template>
