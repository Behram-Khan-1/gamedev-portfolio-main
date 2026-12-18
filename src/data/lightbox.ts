import { reactive } from 'vue'

export const lightboxState = reactive({
  open: false,
  src: '',
  caption: ''
})

export function openLightbox(src: string | undefined, caption = '') {
  if (!src) return
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(src)) return
  lightboxState.src = src
  lightboxState.caption = caption
  lightboxState.open = true
}

export function closeLightbox() {
  lightboxState.open = false
  lightboxState.src = ''
  lightboxState.caption = ''
}
