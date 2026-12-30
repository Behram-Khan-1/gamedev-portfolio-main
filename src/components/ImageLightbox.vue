<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { lightboxState, closeLightbox } from '@/data/lightbox'

const isVideo = computed(() => /\.(mp4|webm|ogg)(\?.*)?$/i.test(lightboxState.src || ''))

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && lightboxState.open) {
    closeLightbox()
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="lightboxState.open"
      class="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="lightboxState.caption || 'Fullscreen image preview'"
      @click.self="closeLightbox"
    >
      <button
        type="button"
        class="lightbox-close"
        aria-label="Close fullscreen image"
        @click="closeLightbox"
      >
        × Close (Esc)
      </button>

      <div class="lightbox-inner" @click.self="closeLightbox">
        <video
          v-if="isVideo"
          :src="lightboxState.src"
          autoplay
          loop
          controls
          playsinline
          class="lightbox-img"
        />
        <img v-else :src="lightboxState.src" :alt="lightboxState.caption" class="lightbox-img" />
        <p v-if="lightboxState.caption" class="lightbox-caption">{{ lightboxState.caption }}</p>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 999;
  background: rgba(14, 13, 12, 0.9);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.lightbox-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: 95vw;
  max-height: 92vh;
}

.lightbox-img {
  max-width: 94vw;
  max-height: 82vh;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 8px;
  border: 1.5px solid rgba(255, 255, 255, 0.18);
  background: #1b1a18;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.lightbox-caption {
  color: rgba(247, 243, 234, 0.92);
  font-family: var(--font-mono);
  font-size: 13px;
  text-align: center;
  max-width: 72ch;
}

.lightbox-close {
  position: fixed;
  top: 20px;
  right: 22px;
  appearance: none;
  background: rgba(251, 248, 243, 0.14);
  color: #fff;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  border-radius: 999px;
  padding: 8px 16px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.lightbox-close:hover {
  background: rgba(251, 248, 243, 0.28);
}
</style>
