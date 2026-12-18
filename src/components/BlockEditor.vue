<script setup lang="ts">
import type { ContentBlock } from '@/data/types'
import { uploadAssetToRepo } from '@/data/store'

const props = defineProps<{
  blocks: ContentBlock[]
  context?: 'design' | 'systems' | 'journal'
}>()

const emit = defineEmits<{
  (e: 'notify', msg: string): void
}>()

function uid() {
  return `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function addBlock(type: ContentBlock['type']) {
  const id = uid()
  let next: ContentBlock
  switch (type) {
    case 'prose':
      next = { id, type: 'prose', eyebrow: 'Section', title: 'New Heading', paragraphs: ['Write your paragraph here...'] }
      break
    case 'coreLoop':
      next = {
        id,
        type: 'coreLoop',
        eyebrow: 'Core Loop',
        title: 'Player Loop',
        steps: [
          { num: '01', title: 'Observe', detail: 'What the player reads.' },
          { num: '02', title: 'Act', detail: 'Core verb or input.' },
          { num: '03', title: 'Feedback', detail: 'Juice & reaction.' },
          { num: '04', title: 'Reward', detail: 'Progression or escalation.' }
        ]
      }
      break
    case 'pillars':
      next = {
        id,
        type: 'pillars',
        eyebrow: 'Design Pillars',
        title: 'Rules Every Decision Served',
        items: [
          { title: 'Pillar 1', detail: 'Short rule.' },
          { title: 'Pillar 2', detail: 'Short rule.' }
        ]
      }
      break
    case 'decision':
      next = {
        id,
        type: 'decision',
        eyebrow: props.context === 'systems' ? 'Engineering Decision' : 'Design Decision',
        title: 'Decision Headline',
        tag: props.context === 'systems' ? 'Architecture' : 'Gameplay',
        problem: '',
        options: '',
        decision: '',
        result: ''
      }
      break
    case 'features':
      next = { id, type: 'features', eyebrow: 'Features', title: 'Key Highlights', items: ['First highlight'] }
      break
    case 'metrics':
      next = {
        id,
        type: 'metrics',
        eyebrow: 'Metrics',
        title: 'By the Numbers',
        items: [{ value: '60 FPS', label: 'Target Frame Rate' }]
      }
      break
    case 'systemCard':
      next = {
        id,
        type: 'systemCard',
        eyebrow: 'System',
        badge: 'Core System',
        title: 'System Name',
        description: 'Explain what this system does and how it stays modular.',
        mediaUrl: '',
        tags: ['Unity', 'C#']
      }
      break
    case 'flow':
      next = {
        id,
        type: 'flow',
        eyebrow: 'State Machine',
        title: 'System Flow',
        description: '',
        nodes: [{ label: 'Idle' }, { label: 'Active', highlight: true }, { label: 'Complete' }]
      }
      break
    case 'code':
      next = {
        id,
        type: 'code',
        eyebrow: 'Code Walkthrough',
        title: 'Code Highlight',
        fileLabel: 'ExampleSystem.cs',
        code: '// Paste your snippet here\n',
        whyNote: '',
        openByDefault: false
      }
      break
    case 'gallery':
      next = { id, type: 'gallery', eyebrow: 'Gallery', title: 'Screenshots', layout: 'pair', items: [{ url: '' }] }
      break
    case 'embed':
      next = { id, type: 'embed', eyebrow: 'Video', title: 'Gameplay Video', url: '' }
      break
    case 'postmortem':
      next = { id, type: 'postmortem', eyebrow: 'Postmortem', title: 'Lessons Learned', wentWell: [''], doDifferently: [''] }
      break
    case 'quote':
      next = { id, type: 'quote', text: 'Key takeaway or quote...', attribution: '' }
      break
    case 'linkCta':
      next = { id, type: 'linkCta', label: 'Open Link', url: 'https://', note: '' }
      break
  }
  props.blocks.push(next)
}

function move(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= props.blocks.length) return
  const [item] = props.blocks.splice(idx, 1)
  props.blocks.splice(target, 0, item)
}

function remove(idx: number) {
  props.blocks.splice(idx, 1)
}

function setLines(arr: string[], value: string) {
  arr.splice(0, arr.length, ...value.split('\n').map((s) => s.trim()).filter(Boolean))
}

function setCommaTags(arr: string[], value: string) {
  arr.splice(0, arr.length, ...value.split(',').map((s) => s.trim()).filter(Boolean))
}

function setFlowNodes(nodes: { label: string; highlight?: boolean }[], value: string) {
  const next = value
    .split('->')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((raw) => {
      const highlight = raw.startsWith('*')
      return { label: highlight ? raw.slice(1).trim() : raw, highlight }
    })
  nodes.splice(0, nodes.length, ...next)
}

async function handleFileUpload(e: Event, assign: (url: string) => void) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const res = await uploadAssetToRepo(file)
  if (res.ok && res.url) {
    assign(res.url)
  }
  emit('notify', res.message)
  input.value = ''
}
</script>

<template>
  <div>
    <div v-for="(block, idx) in blocks" :key="block.id" class="editor-card" style="padding:14px 16px;">
      <div class="editor-card-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="block-kind">{{ block.type }}</span>
          <strong style="font-size:13px;">{{ ('title' in block && block.title) || ('fileLabel' in block && block.fileLabel) || block.type }}</strong>
        </div>
        <div class="block-actions">
          <button class="mini-btn" type="button" @click="move(idx, -1)">↑</button>
          <button class="mini-btn" type="button" @click="move(idx, 1)">↓</button>
          <button class="mini-btn" type="button" @click="remove(idx)">×</button>
        </div>
      </div>

      <!-- Common Eyebrow / Title -->
      <div v-if="'title' in block" class="field-grid">
        <div class="field">
          <label>Eyebrow</label>
          <input v-model="block.eyebrow" type="text" />
        </div>
        <div class="field">
          <label>Title</label>
          <input v-model="block.title" type="text" />
        </div>
      </div>

      <!-- Prose -->
      <div v-if="block.type === 'prose'" class="field">
        <label>Paragraphs (blank line or new line per paragraph)</label>
        <textarea
          rows="4"
          :value="block.paragraphs.join('\n\n')"
          @input="(e) => block.paragraphs.splice(0, block.paragraphs.length, ...(e.target as HTMLTextAreaElement).value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean))"
        />
      </div>

      <!-- Decision -->
      <template v-else-if="block.type === 'decision'">
        <div class="field"><label>Tag</label><input v-model="block.tag" type="text" /></div>
        <div class="field-grid">
          <div class="field"><label>Problem / Constraint</label><textarea v-model="block.problem" rows="3" /></div>
          <div class="field"><label>Options Considered</label><textarea v-model="block.options" rows="3" /></div>
          <div class="field"><label>Final Decision</label><textarea v-model="block.decision" rows="3" /></div>
          <div class="field"><label>Result / Impact</label><textarea v-model="block.result" rows="3" /></div>
        </div>
        <div class="field-grid">
          <div class="field">
            <label>Before Media URL</label>
            <input v-model="block.beforeMedia" type="text" placeholder="/uploads/..." />
            <input type="file" @change="(e) => handleFileUpload(e, (u) => (block.beforeMedia = u))" />
          </div>
          <div class="field">
            <label>After Media URL</label>
            <input v-model="block.afterMedia" type="text" placeholder="/uploads/..." />
            <input type="file" @change="(e) => handleFileUpload(e, (u) => (block.afterMedia = u))" />
          </div>
        </div>
      </template>

      <!-- Features -->
      <div v-else-if="block.type === 'features'" class="field">
        <label>Bullet Items (one per line)</label>
        <textarea rows="4" :value="block.items.join('\n')" @input="(e) => setLines(block.items, (e.target as HTMLTextAreaElement).value)" />
      </div>

      <!-- Metrics -->
      <div v-else-if="block.type === 'metrics'">
        <div v-for="(m, mi) in block.items" :key="mi" class="field-grid" style="margin-bottom:6px;">
          <input v-model="m.value" type="text" placeholder="Value (e.g. 60 FPS)" />
          <div style="display:flex;gap:6px;">
            <input v-model="m.label" type="text" placeholder="Label" />
            <button class="mini-btn" type="button" @click="block.items.splice(mi, 1)">×</button>
          </div>
        </div>
        <button class="mini-btn" type="button" @click="block.items.push({ value: '', label: '' })">+ Add Metric</button>
      </div>

      <!-- System Card -->
      <template v-else-if="block.type === 'systemCard'">
        <div class="field-grid">
          <div class="field"><label>Badge</label><input v-model="block.badge" type="text" /></div>
          <div class="field">
            <label>Tags (comma separated)</label>
            <input type="text" :value="block.tags.join(', ')" @input="(e) => setCommaTags(block.tags, (e.target as HTMLInputElement).value)" />
          </div>
        </div>
        <div class="field"><label>Description</label><textarea v-model="block.description" rows="3" /></div>
        <div class="field">
          <label>GIF / Media URL or Upload</label>
          <input v-model="block.mediaUrl" type="text" />
          <input type="file" @change="(e) => handleFileUpload(e, (u) => (block.mediaUrl = u))" />
        </div>
      </template>

      <!-- Flow / State Machine -->
      <template v-else-if="block.type === 'flow'">
        <div class="field"><label>Description</label><input v-model="block.description" type="text" /></div>
        <div class="field">
          <label>Flow Nodes (separate with ->, prefix with * to highlight)</label>
          <input
            type="text"
            :value="block.nodes.map((n) => (n.highlight ? `*${n.label}` : n.label)).join(' -> ')"
            @input="(e) => setFlowNodes(block.nodes, (e.target as HTMLInputElement).value)"
          />
        </div>
        <div class="field">
          <label>Optional Diagram Image</label>
          <input v-model="block.diagramUrl" type="text" />
          <input type="file" @change="(e) => handleFileUpload(e, (u) => (block.diagramUrl = u))" />
        </div>
      </template>

      <!-- Code Walkthrough -->
      <template v-else-if="block.type === 'code'">
        <div class="field"><label>File / Class Label</label><input v-model="block.fileLabel" type="text" /></div>
        <div class="field"><label>Code Snippet</label><textarea v-model="block.code" rows="6" class="mono" style="font-size:12px;" /></div>
        <div class="field"><label>Why it's written this way</label><textarea v-model="block.whyNote" rows="2" /></div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12px;">
          <input v-model="block.openByDefault" type="checkbox" /> Expanded by default
        </label>
      </template>

      <!-- Gallery -->
      <template v-else-if="block.type === 'gallery'">
        <div class="field">
          <label>Layout</label>
          <select v-model="block.layout">
            <option value="wide">Wide (16:9)</option>
            <option value="pair">Side-by-Side Pair (4:3)</option>
            <option value="phones">Portrait / Grid Strip</option>
          </select>
        </div>
        <div v-for="(item, gi) in block.items" :key="gi" class="field-grid" style="margin-bottom:8px;">
          <div style="display:flex;flex-direction:column;gap:4px;">
            <input v-model="item.url" type="text" placeholder="Image/GIF URL" />
            <input type="file" @change="(e) => handleFileUpload(e, (u) => (item.url = u))" />
          </div>
          <div style="display:flex;gap:6px;align-items:flex-start;">
            <input v-model="item.caption" type="text" placeholder="Optional caption" />
            <button class="mini-btn" type="button" @click="block.items.splice(gi, 1)">×</button>
          </div>
        </div>
        <button class="mini-btn" type="button" @click="block.items.push({ url: '', caption: '' })">+ Add Image</button>
      </template>

      <!-- Embed -->
      <template v-else-if="block.type === 'embed'">
        <div class="field"><label>YouTube / itch.io Embed URL</label><input v-model="block.url" type="text" /></div>
        <div class="field"><label>Caption</label><input v-model="block.caption" type="text" /></div>
      </template>

      <!-- Postmortem -->
      <template v-else-if="block.type === 'postmortem'">
        <div class="field-grid">
          <div class="field">
            <label>What Went Well (one per line)</label>
            <textarea rows="3" :value="block.wentWell.join('\n')" @input="(e) => setLines(block.wentWell, (e.target as HTMLTextAreaElement).value)" />
          </div>
          <div class="field">
            <label>What I’d Do Differently (one per line)</label>
            <textarea rows="3" :value="block.doDifferently.join('\n')" @input="(e) => setLines(block.doDifferently, (e.target as HTMLTextAreaElement).value)" />
          </div>
        </div>
      </template>

      <!-- Quote -->
      <template v-else-if="block.type === 'quote'">
        <div class="field"><label>Quote Text</label><textarea v-model="block.text" rows="2" /></div>
        <div class="field"><label>Attribution (optional)</label><input v-model="block.attribution" type="text" /></div>
      </template>

      <!-- Link CTA -->
      <template v-else-if="block.type === 'linkCta'">
        <div class="field-grid">
          <div class="field"><label>Button Label</label><input v-model="block.label" type="text" /></div>
          <div class="field"><label>URL</label><input v-model="block.url" type="text" /></div>
        </div>
        <div class="field"><label>Note</label><input v-model="block.note" type="text" /></div>
      </template>

      <!-- Core Loop -->
      <template v-else-if="block.type === 'coreLoop'">
        <div v-for="(s, si) in block.steps" :key="si" class="field-grid" style="margin-bottom:6px;">
          <input v-model="s.title" type="text" placeholder="Step Title" />
          <div style="display:flex;gap:6px;">
            <input v-model="s.detail" type="text" placeholder="Short description" />
            <button class="mini-btn" type="button" @click="block.steps.splice(si, 1)">×</button>
          </div>
        </div>
        <button class="mini-btn" type="button" @click="block.steps.push({ num: `0${block.steps.length + 1}`, title: 'Step', detail: '' })">+ Add Step</button>
      </template>

      <!-- Pillars -->
      <template v-else-if="block.type === 'pillars'">
        <div v-for="(p, pi) in block.items" :key="pi" class="field-grid" style="margin-bottom:6px;">
          <input v-model="p.title" type="text" placeholder="Pillar Title" />
          <div style="display:flex;gap:6px;">
            <input v-model="p.detail" type="text" placeholder="Rule / detail" />
            <button class="mini-btn" type="button" @click="block.items.splice(pi, 1)">×</button>
          </div>
        </div>
        <button class="mini-btn" type="button" @click="block.items.push({ title: 'Pillar', detail: '' })">+ Add Pillar</button>
      </template>
    </div>

    <div class="add-block-bar" style="margin-top:12px;">
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('prose')">+ Text</button>
      <button v-if="context === 'design'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('coreLoop')">+ Core Loop</button>
      <button v-if="context === 'design'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('pillars')">+ Pillars</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('decision')">+ Decision Card</button>
      <button v-if="context === 'systems'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('metrics')">+ Metrics</button>
      <button v-if="context === 'systems'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('systemCard')">+ System Card</button>
      <button v-if="context === 'systems'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('flow')">+ State Flow</button>
      <button v-if="context === 'systems'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('code')">+ Code Snippet</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('features')">+ Feature List</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('gallery')">+ Gallery</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('embed')">+ Video / Embed</button>
      <button v-if="context !== 'journal'" class="btn btn-secondary btn-sm" type="button" @click="addBlock('postmortem')">+ Postmortem</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('quote')">+ Quote</button>
      <button class="btn btn-secondary btn-sm" type="button" @click="addBlock('linkCta')">+ Link Button</button>
    </div>
  </div>
</template>
