<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string
    alt?: string
    label?: string
    sub?: string
    fit?: 'cover' | 'contain'
    eager?: boolean
  }>(),
  {
    src: '',
    alt: '',
    label: 'Media Slot',
    sub: 'Add image, GIF, or video in /editor',
    fit: 'cover',
    eager: false
  }
)

const isVideo = computed(() => /\.(mp4|webm|ogg)(\?.*)?$/i.test(props.src || ''))
</script>

<template>
  <video
    v-if="src && isVideo"
    :src="src"
    autoplay
    loop
    muted
    playsinline
    class="smart-media"
    :style="{ objectFit: fit }"
  />
  <img
    v-else-if="src"
    :src="src"
    :alt="alt"
    :loading="eager ? 'eager' : 'lazy'"
    :decoding="eager ? 'sync' : 'async'"
    class="smart-media"
    :style="{ objectFit: fit }"
  />
  <div v-else class="ph">
    <div>
      <span class="ph-label">{{ label }}</span>
      <span v-if="sub" class="ph-sub">{{ sub }}</span>
    </div>
  </div>
</template>

<style scoped>
.smart-media {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
