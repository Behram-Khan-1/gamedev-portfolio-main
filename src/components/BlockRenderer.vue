<script setup lang="ts">
import type { ContentBlock } from '@/data/types'
import { toYouTubeEmbedUrl } from '@/data/store'
import MediaSmart from './MediaSmart.vue'

defineProps<{
  blocks: ContentBlock[]
}>()

function resolveEmbed(url: string): string {
  return toYouTubeEmbedUrl(url) || url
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
        <p v-for="(p, idx) in block.paragraphs" :key="idx" class="block-prose">{{ p }}</p>
      </template>

      <!-- Core Loop -->
      <template v-else-if="block.type === 'coreLoop'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <div class="loop-strip">
          <div v-for="(step, idx) in block.steps" :key="idx" class="loop-step">
            <div class="loop-num">{{ step.num }}</div>
            <h4>{{ step.title }}</h4>
            <p>{{ step.detail }}</p>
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
            <p>{{ item.detail }}</p>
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
              <p>{{ block.problem }}</p>
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Options Considered</div>
              <p>{{ block.options }}</p>
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Final Decision</div>
              <p>{{ block.decision }}</p>
            </div>
            <div class="decision-cell">
              <div class="decision-cell-label">Result / Impact</div>
              <p>{{ block.result }}</p>
            </div>
          </div>
          <div v-if="block.beforeMedia || block.afterMedia" class="decision-compare">
            <div>
              <div class="ph" style="padding:0;overflow:hidden;">
                <MediaSmart :src="block.beforeMedia" label="Before" :sub="block.beforeCaption" />
              </div>
              <small v-if="block.beforeCaption" class="mono" style="color:var(--ink-muted);">{{ block.beforeCaption }}</small>
            </div>
            <div>
              <div class="ph" style="padding:0;overflow:hidden;">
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
            <li v-for="(item, idx) in block.items" :key="idx">{{ item }}</li>
          </ul>
        </div>
      </template>

      <!-- Metrics Strip -->
      <template v-else-if="block.type === 'metrics'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
        <p v-if="block.description" class="block-prose">{{ block.description }}</p>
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
          <div class="system-card-media">
            <MediaSmart :src="block.mediaUrl" label="System Demo GIF" sub="Upload mechanic preview in /editor" />
          </div>
          <div class="system-card-body">
            <span v-if="block.badge" class="tag is-accent" style="align-self:flex-start;">{{ block.badge }}</span>
            <h4>{{ block.title }}</h4>
            <p>{{ block.description }}</p>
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
        <p v-if="block.description" class="block-prose">{{ block.description }}</p>
        <div class="flow-chain">
          <template v-for="(node, idx) in block.nodes" :key="idx">
            <div class="flow-node" :class="{ 'is-highlight': node.highlight }">{{ node.label }}</div>
            <span v-if="idx < block.nodes.length - 1" class="flow-arrow">→</span>
          </template>
        </div>
        <div v-if="block.diagramUrl" class="gallery-wide" style="margin-top:14px;">
          <div style="border:1.5px solid var(--line-strong);border-radius:var(--radius-sm);overflow:hidden;">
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

      <!-- Media Gallery -->
      <template v-else-if="block.type === 'gallery'">
        <div v-if="block.eyebrow" class="block-eyebrow">{{ block.eyebrow }}</div>
        <h2 v-if="block.title" class="block-title">{{ block.title }}</h2>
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
              :style="{
                aspectRatio:
                  block.layout === 'wide' ? '16 / 9' : block.layout === 'pair' ? '4 / 3' : '9 / 14'
              }"
            >
              <MediaSmart :src="item.url" :alt="item.caption || block.title" />
            </div>
            <figcaption v-if="item.caption" class="mono" style="font-size:11px;color:var(--ink-muted);margin-top:6px;">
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
              <li v-for="(item, idx) in block.wentWell" :key="idx">{{ item }}</li>
            </ul>
          </div>
          <div class="pm-card">
            <h4>What I’d Do Differently</h4>
            <ul>
              <li v-for="(item, idx) in block.doDifferently" :key="idx">{{ item }}</li>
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
.gallery-frame {
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--paper-surface);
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
