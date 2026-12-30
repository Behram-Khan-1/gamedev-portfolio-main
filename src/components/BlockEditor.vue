<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { ContentBlock } from '@/data/types'
import { createBlock, type BlockKindKey } from '@/data/blockFactory'
import { uploadAssetToRepo } from '@/data/store'

const props = defineProps<{
  blocks: ContentBlock[]
  context?: 'design' | 'systems' | 'journal'
}>()

const emit = defineEmits<{
  (e: 'notify', msg: string): void
}>()

const COLLAPSE_KEY = 'portfolio-editor-collapsed-blocks'
function loadCollapsed(): Record<string, boolean> {
  try {
    return JSON.parse(sessionStorage.getItem(COLLAPSE_KEY) || '{}')
  } catch {
    return {}
  }
}
function saveCollapsed(map: Record<string, boolean>) {
  try {
    sessionStorage.setItem(COLLAPSE_KEY, JSON.stringify(map))
  } catch {
    /* ignore storage errors */
  }
}

const draggingIdx = ref<number | null>(null)
const dropSlotIdx = ref<number | null>(null)
const collapsedMap = reactive<Record<string, boolean>>(loadCollapsed())

function isCollapsed(id: string): boolean {
  return !!collapsedMap[id]
}

function toggleCollapse(id: string) {
  collapsedMap[id] = !collapsedMap[id]
  saveCollapsed(collapsedMap)
}

function expandAll() {
  props.blocks.forEach((b) => {
    collapsedMap[b.id] = false
  })
  saveCollapsed(collapsedMap)
}

function collapseAll() {
  props.blocks.forEach((b) => {
    collapsedMap[b.id] = true
  })
  saveCollapsed(collapsedMap)
}

function applyFormat(wrapper: '**' | '*' | '++' | '~~') {
  const el = document.activeElement
  if (!(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) {
    emit('notify', 'Highlight text inside a field first')
    return
  }
  const start = el.selectionStart ?? 0
  const end = el.selectionEnd ?? 0
  if (start === end) {
    emit('notify', 'Select some text first')
    return
  }
  const val = el.value
  const selected = val.slice(start, end)
  const next = val.slice(0, start) + wrapper + selected + wrapper + val.slice(end)
  el.value = next
  el.setSelectionRange(start + wrapper.length, end + wrapper.length)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function onDragStartExisting(e: DragEvent, idx: number) {
  draggingIdx.value = idx
  if (!e.dataTransfer) return
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('application/x-portfolio-move', String(idx))
}

function onDragEnd() {
  draggingIdx.value = null
  dropSlotIdx.value = null
}

function onDragOverSlot(e: DragEvent, slotIdx: number) {
  e.preventDefault()
  dropSlotIdx.value = slotIdx
  if (e.dataTransfer) {
    const isMove = e.dataTransfer.types.includes('application/x-portfolio-move')
    e.dataTransfer.dropEffect = isMove ? 'move' : 'copy'
  }
}

function onDropAtSlot(e: DragEvent, slotIdx: number) {
  e.preventDefault()
  const dt = e.dataTransfer
  dropSlotIdx.value = null
  draggingIdx.value = null
  if (!dt) return

  const newKey = dt.getData('application/x-portfolio-new') as BlockKindKey | ''
  if (newKey) {
    const block = createBlock(newKey, props.context || 'design')
    props.blocks.splice(slotIdx, 0, block)
    emit('notify', `Inserted "${newKey}" block`)
    return
  }

  const moveRaw = dt.getData('application/x-portfolio-move')
  if (moveRaw !== '') {
    const fromIdx = Number(moveRaw)
    if (Number.isNaN(fromIdx) || fromIdx < 0 || fromIdx >= props.blocks.length) return
    let targetIdx = slotIdx
    if (fromIdx === targetIdx || fromIdx + 1 === targetIdx) return
    const [item] = props.blocks.splice(fromIdx, 1)
    if (fromIdx < targetIdx) targetIdx -= 1
    props.blocks.splice(targetIdx, 0, item)
    emit('notify', 'Reordered block')
  }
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
  <div class="block-drop-list" @dragleave.self="dropSlotIdx = null">
    <div v-if="blocks.length > 0" class="sticky-format-bar">
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="mono" style="font-size:11px;color:var(--ink-muted);margin-right:4px;">Format:</span>
        <button class="mini-btn fmt-btn" type="button" title="Bold (**text**)" @mousedown.prevent="applyFormat('**')"><strong>B</strong></button>
        <button class="mini-btn fmt-btn" type="button" title="Italic (*text*)" @mousedown.prevent="applyFormat('*')"><em>I</em></button>
        <button class="mini-btn fmt-btn" type="button" title="Underline (++text++)" @mousedown.prevent="applyFormat('++')"><u>U</u></button>
        <button class="mini-btn fmt-btn" type="button" title="Strikethrough (~~text~~)" @mousedown.prevent="applyFormat('~~')"><s>S</s></button>
      </div>
      <div style="display:flex;gap:6px;">
        <button class="mini-btn" type="button" @click="expandAll">Expand All</button>
        <button class="mini-btn" type="button" @click="collapseAll">Collapse All</button>
      </div>
    </div>

    <!-- Top drop slot (empty or insert at start) -->
    <div
      class="drop-slot"
      :class="{ 'is-active': dropSlotIdx === 0, 'is-empty': blocks.length === 0 }"
      @dragover="(e) => onDragOverSlot(e, 0)"
      @drop="(e) => onDropAtSlot(e, 0)"
    >
      <span v-if="blocks.length === 0 || dropSlotIdx === 0">
        {{ blocks.length === 0 ? 'Drag a block from the left “Blocks” tab and drop here (or click one to add)' : 'Drop block here' }}
      </span>
    </div>

    <template v-for="(block, idx) in blocks" :key="block.id">
      <div
        class="editor-card block-draggable-card"
        :class="{ 'is-dragging': draggingIdx === idx }"
        style="padding:14px 16px;margin-bottom:0;"
        draggable="true"
        @dragstart="(e) => onDragStartExisting(e, idx)"
        @dragend="onDragEnd"
      >
        <div class="editor-card-head" :style="{ marginBottom: isCollapsed(block.id) ? '0' : '12px' }">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span class="drag-handle" title="Drag to reorder">⋮⋮</span>
            <span class="block-kind">{{ block.type }}</span>
            <strong
              style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;"
              @click="toggleCollapse(block.id)"
            >
              {{ ('title' in block && block.title) || ('fileLabel' in block && block.fileLabel) || block.type }}
            </strong>
          </div>
          <div class="block-actions">
            <button
              class="mini-btn"
              type="button"
              :title="isCollapsed(block.id) ? 'Expand block' : 'Collapse block'"
              @click="toggleCollapse(block.id)"
            >
              {{ isCollapsed(block.id) ? '▸' : '▾' }}
            </button>
            <button class="mini-btn" type="button" title="Move up" @click="move(idx, -1)">↑</button>
            <button class="mini-btn" type="button" title="Move down" @click="move(idx, 1)">↓</button>
            <button class="mini-btn is-danger" type="button" title="Remove" @click="remove(idx)">×</button>
          </div>
        </div>

        <div v-show="!isCollapsed(block.id)">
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
          <label>Paragraphs (blank line between paragraphs)</label>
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

        <!-- TL;DR Slides Carousel -->
      <template v-else-if="block.type === 'slides'">
        <div class="field-grid" style="align-items:center;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input
              type="checkbox"
              :checked="block.showImages !== false"
              @change="(e) => (block.showImages = (e.target as HTMLInputElement).checked)"
            />
            Show Slide Images (uncheck for text-only slides)
          </label>
          <div v-if="block.showImages !== false" class="field">
            <label>Image Fit</label>
            <select v-model="block.fit">
              <option value="contain">Full Uncropped (Diagrams / Screenshots)</option>
              <option value="cover">Fill Frame (Photos / Art)</option>
            </select>
          </div>
        </div>
        <div v-for="(s, si) in block.slides" :key="si" style="padding:12px;border:1px dashed var(--line-strong);border-radius:8px;margin-bottom:10px;background:var(--paper-base);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong class="mono" style="font-size:11.5px;">Slide {{ si + 1 }}</strong>
            <button class="mini-btn" type="button" @click="block.slides.splice(si, 1)">Remove ×</button>
          </div>
          <div v-if="block.showImages !== false" class="field">
            <label>Slide Image URL or Upload</label>
            <input v-model="s.imageUrl" type="text" placeholder="/uploads/..." />
            <input type="file" @change="(e) => handleFileUpload(e, (u) => (s.imageUrl = u))" />
          </div>
          <div class="field"><label>Slide Title (optional)</label><input v-model="s.title" type="text" /></div>
          <div class="field"><label>Slide Text</label><textarea v-model="s.text" rows="2" /></div>
        </div>
        <button class="mini-btn" type="button" @click="block.slides.push({ imageUrl: '', title: `Slide ${block.slides.length + 1}`, text: '' })">+ Add Slide</button>
      </template>

      <!-- Gallery / Single Image with Custom Heading -->
        <template v-else-if="block.type === 'gallery'">
          <div class="field">
            <label>Optional Description Under Heading</label>
            <textarea v-model="block.description" rows="2" placeholder="Explain what this screenshot, spreadsheet, or diagram shows..." />
          </div>
          <div class="field-grid">
            <div class="field">
              <label>Layout</label>
              <select v-model="block.layout">
                <option value="wide">Wide / Single Image</option>
                <option value="pair">Side-by-Side Pair (4:3)</option>
                <option value="phones">Portrait / Grid Strip</option>
              </select>
            </div>
            <div class="field">
              <label>Image Fit</label>
              <select v-model="block.fit">
                <option value="contain">Full Uncropped (Best for Excel / Diagrams)</option>
                <option value="cover">Fill Frame (Best for Photos / Gameplay)</option>
              </select>
            </div>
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
      </div>

      <!-- Drop slot after each block -->
      <div
        class="drop-slot"
        :class="{ 'is-active': dropSlotIdx === idx + 1 }"
        @dragover="(e) => onDragOverSlot(e, idx + 1)"
        @drop="(e) => onDropAtSlot(e, idx + 1)"
      >
        <span v-if="dropSlotIdx === idx + 1">Drop block here</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.block-drop-list {
  display: flex;
  flex-direction: column;
}
.sticky-format-bar {
  position: sticky;
  top: 72px;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 10px;
  background: var(--paper-surface);
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
}
.fmt-btn {
  min-width: 28px;
  text-align: center;
  font-size: 12.5px;
}
.mini-btn.is-danger {
  margin-left: 10px;
  background: #b91c1c;
  border-color: #7f1d1d;
  color: #ffffff;
}
.mini-btn.is-danger:hover {
  background: #991b1b;
  color: #ffffff;
}
.block-draggable-card {
  transition: opacity 0.15s ease, box-shadow 0.15s ease;
}
.block-draggable-card.is-dragging {
  opacity: 0.42;
}
.drag-handle {
  cursor: grab;
  font-size: 16px;
  line-height: 1;
  color: var(--ink-muted);
  user-select: none;
  padding: 2px 4px;
  border-radius: 4px;
}
.drag-handle:hover {
  background: var(--paper-surface-2);
  color: var(--ink);
}
.drag-handle:active {
  cursor: grabbing;
}
.drop-slot {
  height: 16px;
  margin: 2px 0;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--accent);
  font-weight: 600;
  transition: all 0.14s ease;
}
.drop-slot.is-empty {
  height: 92px;
  border: 2px dashed var(--line-strong);
  background: var(--paper-surface);
  color: var(--ink-muted);
  text-align: center;
  padding: 16px;
}
.drop-slot.is-active {
  height: 44px;
  border: 2px dashed var(--accent);
  background: var(--accent-soft);
}
</style>
