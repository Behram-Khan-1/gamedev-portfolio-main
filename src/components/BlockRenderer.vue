<script setup lang="ts">
import { reactive, ref, onMounted, onUnmounted } from 'vue'
import type { ContentBlock } from '@/data/types'
import { toYouTubeEmbedUrl } from '@/data/store'
import { openLightbox } from '@/data/lightbox'
import MediaSmart from './MediaSmart.vue'

defineProps<{
  blocks: ContentBlock[]
}>()

const slideIndices = reactive<Record<string, number>>({})
const fullscreenBlockId = ref<string | null>(null)

function toggleSlideFullscreen(blockId: string) {
  fullscreenBlockId.value = fullscreenBlockId.value === blockId ? null : blockId
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && fullscreenBlockId.value) {
    fullscreenBlockId.value = null
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))

function getSlideIndex(blockId: string, length: number): number {
  if (!length) return 0
  const cur = slideIndices[blockId] ?? 0
  return ((cur % length) + length) % length
}

function stepSlide(blockId: string, length: number, delta: number) {
  if (!length) return
  const cur = getSlideIndex(blockId, length)
  slideIndices[blockId] = (cur + delta + length) % length
}

function setSlide(blockId: string, idx: number) {
  slideIndices[blockId] = idx
}

function resolveEmbed(url: string): string {
  return toYouTubeEmbedUrl(url) || url
}

function formatBold(raw: string): string {
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\+\+([^+]+)\+\+/g, '<u>$1</u>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
}
</script>

<template>
  <div class="case-blocks">
    <section
      v-for="block in blocks"
      :id="`block-${block.id}`"
      :key="block.id"
      class="block-section"
    >
      <!-- Prose -->
      <template v-if="block.type === 'prose'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <p v-for="(p, idx) in block.paragraphs" :key="idx" class="block-prose" v-html="formatBold(p)" />
      </template>

      <!-- Core Loop -->
      <template v-else-if="block.type === 'coreLoop'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="loop-strip">
          <div v-for="(step, idx) in block.steps" :key="idx" class="loop-step">
            <div class="loop-num">{{ step.num }}</div>
            <h4>{{ step.title }}</h4>
            <p v-html="formatBold(step.detail)" />
          </div>
        </div>
      </template>

      <!-- Design Pillars -->
      <template v-else-if="block.type === 'pillars'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="pillars-grid">
          <div v-for="(item, idx) in block.items" :key="idx" class="pillar-card">
            <h4>{{ item.title }}</h4>
            <p v-html="formatBold(item.detail)" />
          </div>
        </div>
      </template>

      <!-- Design / Engineering Decision Card -->
      <template v-else-if="block.type === 'decision'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <div class="decision-card">
          <div class="decision-header">
            <h4>{{ block.title }}</h4>
            <span v-if="block.tag" class="tag is-accent">{{ block.tag }}</span>
          </div>
          <div class="decision-grid">
            <div class="decision-cell">
              <div class="decision-cell-label">Problem / Constraint</div>
              <p v-html="formatBold(block.problem)" />
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Options Considered</div>
              <p v-html="formatBold(block.options)" />
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Final Decision</div>
              <p v-html="formatBold(block.decision)" />
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Result / Impact</div>
              <p v-html="formatBold(block.result)" />
            </div>
          </div>
          <div v-if="block.beforeMedia || block.afterMedia" class="decision-compare">
            <div>
              <div
                class="ph zoomable-img"
                style="padding:0;overflow:hidden;"
                :role="block.beforeMedia ? 'button' : undefined"
                :tabindex="block.beforeMedia ? 0 : undefined"
                :aria-label="block.beforeMedia ? `Zoom ${block.beforeCaption || block.title + ' before image'}` : undefined"
                @click="openLightbox(block.beforeMedia, block.beforeCaption || `${block.title} — Before`)"
                @keydown.enter.prevent="block.beforeMedia && openLightbox(block.beforeMedia, block.beforeCaption || `${block.title} — Before`)"
                @keydown.space.prevent="block.beforeMedia && openLightbox(block.beforeMedia, block.beforeCaption || `${block.title} — Before`)"
              >
                <MediaSmart :src="block.beforeMedia" label="Before" :sub="block.beforeCaption" />
              </div>
              <small v-if="block.beforeCaption" class="mono" style="color:var(--ink-muted);">{{ block.beforeCaption }}</small>
            </div>
            <div>
              <div
                class="ph zoomable-img"
                style="padding:0;overflow:hidden;"
                :role="block.afterMedia ? 'button' : undefined"
                :tabindex="block.afterMedia ? 0 : undefined"
                :aria-label="block.afterMedia ? `Zoom ${block.afterCaption || block.title + ' after image'}` : undefined"
                @click="openLightbox(block.afterMedia, block.afterCaption || `${block.title} — After`)"
                @keydown.enter.prevent="block.afterMedia && openLightbox(block.afterMedia, block.afterCaption || `${block.title} — After`)"
                @keydown.space.prevent="block.afterMedia && openLightbox(block.afterMedia, block.afterCaption || `${block.title} — After`)"
              >
                <MediaSmart :src="block.afterMedia" label="After" :sub="block.afterCaption" />
              </div>
              <small v-if="block.afterCaption" class="mono" style="color:var(--ink-muted);">{{ block.afterCaption }}</small>
            </div>
          </div>
        </div>
      </template>

      <!-- Feature List -->
      <template v-else-if="block.type === 'features'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="pm-card">
          <ul>
            <li v-for="(item, idx) in block.items" :key="idx" v-html="formatBold(item)" />
          </ul>
        </div>
      </template>

      <!-- Metrics Strip -->
      <template v-else-if="block.type === 'metrics'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <p v-if="block.description" class="block-prose" v-html="formatBold(block.description)" />
        <div class="metrics-strip">
          <div v-for="(item, idx) in block.items" :key="idx" class="metric-card">
            <div class="metric-val">{{ item.value }}</div>
            <div class="metric-label">{{ item.label }}</div>
          </div>
        </div>
      </template>

      <!-- System Feature Card -->
      <template v-else-if="block.type === 'systemCard'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <div class="system-card">
          <div
            class="system-card-media"
            :class="{ 'zoomable-img': !!block.mediaUrl }"
            :role="block.mediaUrl ? 'button' : undefined"
            :tabindex="block.mediaUrl ? 0 : undefined"
            :aria-label="block.mediaUrl ? `Zoom ${block.title}` : undefined"
            @click="openLightbox(block.mediaUrl, block.title)"
            @keydown.enter.prevent="block.mediaUrl && openLightbox(block.mediaUrl, block.title)"
            @keydown.space.prevent="block.mediaUrl && openLightbox(block.mediaUrl, block.title)"
          >
            <MediaSmart :src="block.mediaUrl" label="System Demo GIF" sub="Upload mechanic preview in /editor" />
          </div>
          <div class="system-card-body">
            <span v-if="block.badge" class="tag is-accent" style="align-self:flex-start;">{{ block.badge }}</span>
            <h4>{{ block.title }}</h4>
            <p v-html="formatBold(block.description)" />
            <div v-if="block.tags.length" class="card-tags">
              <span v-for="(tag, idx) in block.tags" :key="idx" class="tag">{{ tag }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- Inline Flow / State Machine -->
      <template v-else-if="block.type === 'flow'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <p v-if="block.description" class="block-prose" v-html="formatBold(block.description)" />
        <div class="flow-chain">
          <template v-for="(node, idx) in block.nodes" :key="idx">
            <div class="flow-node" :class="{ 'is-highlight': node.highlight }">{{ node.label }}</div>
            <span v-if="idx < block.nodes.length - 1" class="flow-arrow">→</span>
          </template>
        </div>
        <div v-if="block.diagramUrl" class="gallery-wide" style="margin-top:14px;">
          <div
            class="zoomable-img"
            style="border:1.5px solid var(--line-strong);border-radius:var(--radius-sm);overflow:hidden;"
            role="button"
            tabindex="0"
            :aria-label="`Zoom ${block.diagramCaption || block.title || 'diagram'}`"
            @click="openLightbox(block.diagramUrl, block.diagramCaption || block.title || 'Diagram')"
            @keydown.enter.prevent="openLightbox(block.diagramUrl, block.diagramCaption || block.title || 'Diagram')"
            @keydown.space.prevent="openLightbox(block.diagramUrl, block.diagramCaption || block.title || 'Diagram')"
          >
            <MediaSmart :src="block.diagramUrl" fit="contain" :alt="block.diagramCaption || block.title" />
          </div>
          <p v-if="block.diagramCaption" class="mono" style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">
            {{ block.diagramCaption }}
          </p>
        </div>
      </template>

      <!-- Annotated Code Walkthrough -->
      <template v-else-if="block.type === 'code'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="tech-panel">
          <details class="code-details" :open="block.openByDefault">
            <summary>
              <span>{{ block.fileLabel }}</span>
              <span>Toggle ▾</span>
            </summary>
            <pre><code>{{ block.code }}</code></pre>
          </details>
          <div v-if="block.whyNote" class="code-why-note">
            <strong>Why it’s written this way:</strong> {{ block.whyNote }}
          </div>
        </div>
      </template>

      <!-- TL;DR / Crux Slides Carousel -->
      <template v-else-if="block.type === 'slides' && block.slides.length">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>

        <div class="slides-card" :class="{ 'is-fullscreen': fullscreenBlockId === block.id, 'is-text-only': block.showImages === false }">
          <div v-if="block.showImages !== false" class="slides-stage">
            <div
              class="slides-media"
              :class="{ 'zoomable-img': fullscreenBlockId !== block.id && !!block.slides[getSlideIndex(block.id, block.slides.length)].imageUrl }"
              @click="
                fullscreenBlockId !== block.id &&
                  openLightbox(
                    block.slides[getSlideIndex(block.id, block.slides.length)].imageUrl,
                    block.slides[getSlideIndex(block.id, block.slides.length)].title || block.title || 'Slide preview'
                  )
              "
            >
              <MediaSmart
                :src="block.slides[getSlideIndex(block.id, block.slides.length)].imageUrl"
                :alt="block.slides[getSlideIndex(block.id, block.slides.length)].title || `Slide ${getSlideIndex(block.id, block.slides.length) + 1}`"
                :fit="block.fit || 'contain'"
                :label="`Slide ${getSlideIndex(block.id, block.slides.length) + 1} / ${block.slides.length}`"
                sub="Upload slide image or diagram in /editor"
              />
            </div>

            <button
              v-if="block.slides.length > 1"
              type="button"
              class="slide-arrow is-left"
              aria-label="Previous slide"
              @click.stop="stepSlide(block.id, block.slides.length, -1)"
            >
              ‹
            </button>
            <button
              v-if="block.slides.length > 1"
              type="button"
              class="slide-arrow is-right"
              aria-label="Next slide"
              @click.stop="stepSlide(block.id, block.slides.length, 1)"
            >
              ›
            </button>

            <button
              type="button"
              class="slide-fs-btn"
              :aria-label="fullscreenBlockId === block.id ? 'Exit fullscreen (Esc)' : 'View slides fullscreen'"
              :title="fullscreenBlockId === block.id ? 'Exit fullscreen (Esc)' : 'Fullscreen'"
              @click.stop="toggleSlideFullscreen(block.id)"
            >
              <svg v-if="fullscreenBlockId !== block.id" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
              <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 3v4a2 2 0 0 1-2 2H3" />
                <path d="M15 3v4a2 2 0 0 0 2 2h4" />
                <path d="M9 21v-4a2 2 0 0 0-2-2H3" />
                <path d="M15 21v-4a2 2 0 0 1 2-2h4" />
              </svg>
            </button>
          </div>

          <!-- Dot indicators -->
          <div v-if="block.slides.length > 1" class="slides-dots" role="tablist" aria-label="Slide selector">
            <button
              v-for="(_, si) in block.slides"
              :key="si"
              type="button"
              role="tab"
              :aria-selected="getSlideIndex(block.id, block.slides.length) === si"
              class="slide-dot"
              :class="{ 'is-active': getSlideIndex(block.id, block.slides.length) === si }"
              :aria-label="`Go to slide ${si + 1}`"
              @click="setSlide(block.id, si)"
            />
          </div>

          <!-- Text-only arrows + changing text area -->
          <div class="slides-text-wrap">
            <button
              v-if="block.showImages === false && block.slides.length > 1"
              type="button"
              class="slide-arrow-inline is-left"
              aria-label="Previous slide"
              @click="stepSlide(block.id, block.slides.length, -1)"
            >
              ‹
            </button>

            <div class="slides-text-area">
              <h3 v-if="block.slides[getSlideIndex(block.id, block.slides.length)].title">
                {{ block.slides[getSlideIndex(block.id, block.slides.length)].title }}
              </h3>
              <p v-html="formatBold(block.slides[getSlideIndex(block.id, block.slides.length)].text)" />
            </div>

            <button
              v-if="block.showImages === false && block.slides.length > 1"
              type="button"
              class="slide-arrow-inline is-right"
              aria-label="Next slide"
              @click="stepSlide(block.id, block.slides.length, 1)"
            >
              ›
            </button>
          </div>
        </div>
      </template>

      <!-- Media Gallery / Image with Custom Heading -->
      <template v-else-if="block.type === 'gallery'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <p v-if="block.description" class="block-prose" style="margin-bottom:14px;">{{ block.description }}</p>
        <div
          :class="
            block.layout === 'wide'
              ? 'gallery-wide'
              : block.layout === 'pair'
              ? 'gallery-pair'
              : 'gallery-phones'
          "
        >
          <figure v-for="(item, idx) in block.items" :key="idx" style="margin:0;">
            <div
              class="gallery-frame"
              :class="{ 'zoomable-img': !!item.url, 'is-contain': block.fit === 'contain' }"
              :role="item.url ? 'button' : undefined"
              :tabindex="item.url ? 0 : undefined"
              :aria-label="item.url ? `Zoom ${item.caption || block.title || 'image preview'}` : undefined"
              :style="
                block.fit === 'contain' && block.layout === 'wide'
                  ? { maxHeight: '560px' }
                  : {
                      aspectRatio:
                        block.layout === 'wide' ? '16 / 9' : block.layout === 'pair' ? '4 / 3' : '9 / 14'
                    }
              "
              @click="openLightbox(item.url, item.caption || block.title || 'Image preview')"
              @keydown.enter.prevent="item.url && openLightbox(item.url, item.caption || block.title || 'Image preview')"
              @keydown.space.prevent="item.url && openLightbox(item.url, item.caption || block.title || 'Image preview')"
            >
              <MediaSmart
                :src="item.url"
                :alt="item.caption || block.title"
                :fit="block.fit || 'cover'"
                :label="block.title || 'Image Slot'"
                sub="Click to zoom once uploaded"
              />
            </div>
            <figcaption v-if="item.caption" class="mono" style="font-size:12px;color:var(--ink-muted);margin-top:6px;">
              {{ item.caption }}
            </figcaption>
          </figure>
        </div>
      </template>

      <!-- Video / Playable Embed -->
      <template v-else-if="block.type === 'embed'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="embed-frame">
          <iframe
            :src="resolveEmbed(block.url)"
            :title="block.title || 'Embedded media'"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          />
        </div>
        <p v-if="block.caption" class="mono" style="font-size:11.5px;color:var(--ink-muted);margin-top:8px;">
          {{ block.caption }}
        </p>
      </template>

      <!-- Postmortem -->
      <template v-else-if="block.type === 'postmortem'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="postmortem-grid">
          <div class="pm-card">
            <h4>What Went Well</h4>
            <ul>
              <li v-for="(item, idx) in block.wentWell" :key="idx" v-html="formatBold(item)" />
            </ul>
          </div>
          <div class="pm-card">
            <h4>What I’d Do Differently</h4>
            <ul>
              <li v-for="(item, idx) in block.doDifferently" :key="idx" v-html="formatBold(item)" />
            </ul>
          </div>
        </div>
      </template>

      <!-- Quote Callout -->
      <template v-else-if="block.type === 'quote'">
        <blockquote class="callout-quote">
          “{{ block.text }}”
          <footer v-if="block.attribution" class="mono" style="font-size:12px;color:var(--ink-muted);margin-top:8px;">
            — {{ block.attribution }}
          </footer>
        </blockquote>
      </template>

      <!-- Link CTA -->
      <template v-else-if="block.type === 'linkCta'">
        <div class="link-cta-bar">
          <span v-if="block.note" class="mono" style="font-size:12px;color:var(--ink-muted);">{{ block.note }}</span>
          <a :href="block.url" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
            {{ block.label }} ↗
          </a>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.slides-card {
  background: var(--paper-surface);
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
  margin-top: 10px;
}
.slides-stage {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #1b1a18;
  border-bottom: 1.5px solid var(--line-strong);
  overflow: hidden;
}
.slides-media {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.slide-arrow {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 58px;
  border: 0;
  color: #ffffff;
  font-size: 38px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.16s ease, background 0.16s ease;
  z-index: 3;
}
.slide-arrow.is-left {
  left: 0;
  background: linear-gradient(to right, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0));
}
.slide-arrow.is-right {
  right: 0;
  background: linear-gradient(to left, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0));
}
.slide-arrow.is-left:hover {
  background: linear-gradient(to right, rgba(0, 0, 0, 0.65), rgba(0, 0, 0, 0));
}
.slide-arrow.is-right:hover {
  background: linear-gradient(to left, rgba(0, 0, 0, 0.65), rgba(0, 0, 0, 0));
}
.slide-fs-btn {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 4;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(0, 0, 0, 0.48);
  color: #ffffff;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease;
}
.slide-fs-btn:hover {
  background: rgba(0, 0, 0, 0.78);
  transform: scale(1.05);
}
.slides-card.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 950;
  margin: 0;
  border-radius: 0;
  border: 0;
  background: #141312;
  color: #f7f3ea;
  display: flex;
  flex-direction: column;
}
.slides-card.is-fullscreen .slides-stage {
  flex: 1 1 0;
  aspect-ratio: auto;
  min-height: 55vh;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}
.slides-card.is-fullscreen .slides-dots {
  background: #141312;
  flex-shrink: 0;
}
.slides-card.is-fullscreen .slide-dot {
  border-color: rgba(255, 255, 255, 0.55);
}
.slides-card.is-fullscreen .slide-dot.is-active {
  background: #ffffff;
  border-color: #ffffff;
}
.slides-card.is-fullscreen .slides-text-area {
  background: #141312;
  flex: 0 0 auto;
  max-height: 28vh;
  max-height: 28dvh;
  overflow-y: auto;
  padding: 12px 48px 26px;
  text-align: left;
}
.slides-card.is-fullscreen .slides-text-area h3 {
  color: #ffffff;
  max-width: 1100px;
  margin: 0 auto 6px;
}
.slides-card.is-fullscreen .slides-text-area p {
  color: rgba(247, 243, 234, 0.88);
  max-width: 1100px;
  margin: 0 auto;
}
.slides-dots {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 14px 16px 4px;
}
.slide-dot {
  position: relative;
  width: 11px;
  height: 11px;
  padding: 0;
  border-radius: 50%;
  border: 1.5px solid var(--line-strong);
  background: transparent;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s ease;
}
.slide-dot::before {
  content: '';
  position: absolute;
  inset: -14px;
}
.slide-dot.is-active {
  background: var(--game-accent, var(--ink));
  border-color: var(--game-accent, var(--ink));
  transform: scale(1.18);
}
.slides-text-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.slides-text-area {
  flex: 1;
  padding: 12px 24px 22px;
  text-align: left;
}
.slides-card.is-text-only .slides-text-area {
  padding: 16px 12px 24px;
}
.slide-arrow-inline {
  flex-shrink: 0;
  width: 46px;
  align-self: stretch;
  border: 0;
  background: rgba(23, 22, 20, 0.04);
  color: var(--ink);
  font-size: 30px;
  line-height: 1;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: background 0.15s ease;
}
.slide-arrow-inline:hover {
  background: rgba(23, 22, 20, 0.1);
}
.slides-text-area h3 {
  font-size: 19px;
  margin-bottom: 6px;
}
.slides-text-area p {
  font-size: 15.5px;
  line-height: 1.64;
  color: var(--ink-soft);
  max-width: none;
  margin: 0;
}
.gallery-frame {
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--paper-surface);
}
.gallery-frame.is-contain {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
}
.zoomable-img {
  position: relative;
  cursor: zoom-in;
}
.zoomable-img::after {
  content: '⤢ Click to zoom';
  position: absolute;
  right: 10px;
  bottom: 10px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  color: #fff;
  background: rgba(20, 19, 17, 0.78);
  padding: 4px 8px;
  border-radius: 5px;
  opacity: 0;
  transition: opacity 0.16s ease;
  pointer-events: none;
}
.zoomable-img:hover::after,
.zoomable-img:focus-visible::after {
  opacity: 1;
}
@media (hover: none) {
  .zoomable-img::after {
    content: '⤢ Tap to zoom';
    opacity: 0.9;
  }
}
@media (max-width: 768px), (pointer: coarse) {
  .slide-fs-btn {
    width: 44px;
    height: 44px;
  }
  .slides-dots {
    gap: 18px;
    padding: 18px 16px 10px;
  }
}
.embed-frame {
  position: relative;
  aspect-ratio: 16 / 9;
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  background: #141312;
}
.embed-frame iframe {
  width: 100%;
  height: 100%;
  display: block;
}
.link-cta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border: 1.5px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--paper-surface);
}
</style>
