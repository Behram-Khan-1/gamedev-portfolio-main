<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  portfolioStore,
  saveTargetToRepo,
  uploadAssetToRepo,
  exportAllJson
} from '@/data/store'
import { BLOCK_PALETTE, createBlock, type BlockKindKey } from '@/data/blockFactory'
import type { ContentBlock, GameProject, JournalPost } from '@/data/types'
import BlockEditor from '@/components/BlockEditor.vue'

type MainTab = 'games' | 'journal' | 'site'
type GameSubTab = 'meta' | 'design' | 'systems' | 'devlog'
type SidebarMode = 'projects' | 'blocks'

const UI_STATE_KEY = 'portfolio-editor-ui-state'
function loadUiState(): Partial<{
  activeTab: MainTab
  sidebarMode: SidebarMode
  gameSubTab: GameSubTab
  selectedGameId: string
  selectedPostId: string
}> {
  try {
    return JSON.parse(sessionStorage.getItem(UI_STATE_KEY) || '{}')
  } catch {
    return {}
  }
}
const savedUi = loadUiState()

const activeTab = ref<MainTab>(savedUi.activeTab || 'games')
const sidebarMode = ref<SidebarMode>(savedUi.sidebarMode || 'projects')
const gameSubTab = ref<GameSubTab>(savedUi.gameSubTab || 'meta')
const selectedGameId = ref<string>(
  savedUi.selectedGameId && portfolioStore.games.some((g) => g.id === savedUi.selectedGameId)
    ? savedUi.selectedGameId
    : portfolioStore.games[0]?.id || ''
)
const selectedPostId = ref<string>(
  savedUi.selectedPostId && portfolioStore.journal.some((p) => p.id === savedUi.selectedPostId)
    ? savedUi.selectedPostId
    : portfolioStore.journal[0]?.id || ''
)
const toast = ref('')

watch(
  [activeTab, sidebarMode, gameSubTab, selectedGameId, selectedPostId],
  () => {
    try {
      sessionStorage.setItem(
        UI_STATE_KEY,
        JSON.stringify({
          activeTab: activeTab.value,
          sidebarMode: sidebarMode.value,
          gameSubTab: gameSubTab.value,
          selectedGameId: selectedGameId.value,
          selectedPostId: selectedPostId.value
        })
      )
    } catch {
      /* ignore storage errors */
    }
  }
)

const activeBlockContext = computed<'design' | 'systems' | 'journal'>(() => {
  if (activeTab.value === 'journal') return 'journal'
  return gameSubTab.value === 'systems' ? 'systems' : 'design'
})

const paletteItems = computed(() =>
  BLOCK_PALETTE.filter((item) => item.contexts.includes(activeBlockContext.value))
)

const activeBlocksArray = computed<ContentBlock[] | null>(() => {
  if (activeTab.value === 'journal' && selectedPost.value) return selectedPost.value.blocks
  if (activeTab.value === 'games' && selectedGame.value) {
    if (gameSubTab.value === 'systems') return selectedGame.value.systemsBlocks
    if (gameSubTab.value === 'design') return selectedGame.value.designBlocks
  }
  return null
})

function onPaletteDragStart(e: DragEvent, key: BlockKindKey) {
  if (!e.dataTransfer) return
  e.dataTransfer.effectAllowed = 'copy'
  e.dataTransfer.setData('application/x-portfolio-new', key)
  // Auto-switch to the relevant block tab so user sees the drop targets right away
  if (activeTab.value === 'games' && gameSubTab.value === 'meta') {
    gameSubTab.value = 'design'
  }
}

function quickInsertBlock(key: BlockKindKey) {
  if (activeTab.value === 'games' && (gameSubTab.value === 'meta' || gameSubTab.value === 'devlog')) {
    gameSubTab.value = 'design'
  }
  const target = activeBlocksArray.value
  if (!target) {
    notify('Select a game or journal post first')
    return
  }
  target.push(createBlock(key, activeBlockContext.value))
  notify(`Added "${key}" block`)
}

const swatches = ['#2b6b59', '#2f5c7a', '#b33f5a', '#b36b22', '#624f82', '#c84b31', '#7f2d26', '#148761', '#1d2b8a']

const selectedGame = computed<GameProject | null>(
  () => portfolioStore.games.find((g) => g.id === selectedGameId.value) || null
)

const selectedPost = computed<JournalPost | null>(
  () => portfolioStore.journal.find((p) => p.id === selectedPostId.value) || null
)

function notify(msg: string) {
  toast.value = msg
  setTimeout(() => {
    if (toast.value === msg) toast.value = ''
  }, 2600)
}

async function saveCurrent() {
  const target = activeTab.value === 'games' ? 'games' : activeTab.value === 'journal' ? 'journal' : 'site'
  const res = await saveTargetToRepo(target)
  notify(res.message)
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `item-${Date.now()}`
}

function addGame() {
  const id = `game-${Date.now()}`
  portfolioStore.games.unshift({
    id,
    slug: `new-game-${portfolioStore.games.length + 1}`,
    title: 'New Game Project',
    tagline: 'Short 1-line hook...',
    category: 'games',
    year: String(new Date().getFullYear()),
    status: 'Draft',
    company: '',
    featured: false,
    published: true,
    accentColor: '#2b6b59',
    coverMedia: '',
    mediaKind: 'image',
    coverOrientation: 'landscape',
    tags: ['Unity'],
    specs: { role: 'Designer & Dev', engine: 'Unity', teamSize: 'Solo', timeline: 'TBD', platform: 'PC' },
    links: [],
    pageMode: 'both',
    devlogEnabled: false,
    designBlocks: [],
    systemsBlocks: [],
    devlogEntries: []
  })
  selectedGameId.value = id
  gameSubTab.value = 'meta'
  notify('Added new game — remember to Save!')
}

function moveGame(idx: number, dir: -1 | 1) {
  const t = idx + dir
  if (t < 0 || t >= portfolioStore.games.length) return
  const [g] = portfolioStore.games.splice(idx, 1)
  portfolioStore.games.splice(t, 0, g)
}

const draggingGameIdx = ref<number | null>(null)
const dragOverGameIdx = ref<number | null>(null)

function onGameDragStart(idx: number, e: DragEvent) {
  draggingGameIdx.value = idx
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(idx))
  }
}

function onGameDragOver(idx: number, e: DragEvent) {
  if (draggingGameIdx.value === null) return
  e.preventDefault()
  dragOverGameIdx.value = idx
}

function onGameDrop(targetIdx: number, e: DragEvent) {
  e.preventDefault()
  const fromIdx = draggingGameIdx.value
  draggingGameIdx.value = null
  dragOverGameIdx.value = null
  if (fromIdx === null || fromIdx === targetIdx) return
  const [moved] = portfolioStore.games.splice(fromIdx, 1)
  portfolioStore.games.splice(targetIdx, 0, moved)
}

function onGameDragEnd() {
  draggingGameIdx.value = null
  dragOverGameIdx.value = null
}

function deleteSelectedGame() {
  if (!selectedGame.value) return
  if (!window.confirm(`Delete "${selectedGame.value.title}"? This removes it from the list (Save to persist).`)) return
  const idx = portfolioStore.games.findIndex((g) => g.id === selectedGame.value!.id)
  if (idx >= 0) portfolioStore.games.splice(idx, 1)
  selectedGameId.value = portfolioStore.games[0]?.id || ''
  notify('Removed game — Save to persist')
}

function addPost() {
  const id = `post-${Date.now()}`
  portfolioStore.journal.unshift({
    id,
    slug: `post-${portfolioStore.journal.length + 1}`,
    title: 'New Journal Post',
    category: 'startup',
    date: new Date().toISOString().slice(0, 10),
    readTime: '2 min read',
    excerpt: 'Short summary teaser...',
    cardStyle: 'overlay',
    coverImage: '',
    published: true,
    blocks: [{ id: `b-${Date.now()}`, type: 'prose', eyebrow: 'Update', title: 'Heading', paragraphs: ['Start writing here...'] }]
  })
  selectedPostId.value = id
  notify('Added journal post — remember to Save!')
}

function deleteSelectedPost() {
  if (!selectedPost.value) return
  if (!window.confirm(`Delete "${selectedPost.value.title}"? This removes it from the list (Save to persist).`)) return
  const idx = portfolioStore.journal.findIndex((p) => p.id === selectedPost.value!.id)
  if (idx >= 0) portfolioStore.journal.splice(idx, 1)
  selectedPostId.value = portfolioStore.journal[0]?.id || ''
  notify('Removed post — Save to persist')
}

async function uploadTo(e: Event, assign: (url: string) => void) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const res = await uploadAssetToRepo(file)
  if (res.ok && res.url) assign(res.url)
  notify(res.message)
  input.value = ''
}
</script>

<template>
  <div class="editor-shell" style="grid-template-columns:280px minmax(0, 1fr);">
    <!-- Sticky Left Sidebar with Projects / Blocks Tab Switcher -->
    <aside class="editor-sidebar" style="position:sticky;top:68px;height:calc(100vh - 68px);overflow-y:auto;">
      <div>
        <div class="editor-group-label">Portfolio Studio (Dev Only)</div>
        <button class="editor-nav-item" :class="{ 'is-active': activeTab === 'games' }" type="button" @click="activeTab = 'games'">
          Games ({{ portfolioStore.games.length }})
        </button>
        <button class="editor-nav-item" :class="{ 'is-active': activeTab === 'journal' }" type="button" @click="activeTab = 'journal'">
          Journal &amp; Startup ({{ portfolioStore.journal.length }})
        </button>
        <button class="editor-nav-item" :class="{ 'is-active': activeTab === 'site' }" type="button" @click="activeTab = 'site'">
          Site, Hero &amp; Startup
        </button>
      </div>

      <!-- Swap between Projects list and Draggable Blocks palette -->
      <div v-if="activeTab === 'games' || activeTab === 'journal'" style="display:flex;gap:4px;padding:4px;background:var(--paper-base);border:1.5px solid var(--line-strong);border-radius:8px;">
        <button
          type="button"
          class="editor-nav-item"
          :class="{ 'is-active': sidebarMode === 'projects' }"
          style="justify-content:center;padding:6px 8px;font-size:12px;font-family:var(--font-mono);"
          @click="sidebarMode = 'projects'"
        >
          {{ activeTab === 'journal' ? 'Posts' : 'Projects' }}
        </button>
        <button
          type="button"
          class="editor-nav-item"
          :class="{ 'is-active': sidebarMode === 'blocks' }"
          style="justify-content:center;padding:6px 8px;font-size:12px;font-family:var(--font-mono);"
          @click="sidebarMode = 'blocks'"
        >
          Blocks
        </button>
      </div>

      <!-- Projects list -->
      <div v-if="activeTab === 'games' && sidebarMode === 'projects'">
        <div class="editor-group-label" style="display:flex;justify-content:space-between;align-items:center;">
          <span>Projects</span>
          <button class="mini-btn" type="button" @click="addGame">+ New</button>
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);margin:0 0 8px;">
          Drag to reorder — home grid reads left → right, row by row.
        </div>
        <div style="max-height:46vh;overflow-y:auto;">
          <div
            v-for="(g, idx) in portfolioStore.games"
            :key="g.id"
            class="editor-game-row"
            :class="{ 'is-selected': g.id === selectedGameId }"
            :style="dragOverGameIdx === idx ? { outline: '2px dashed var(--accent)', outlineOffset: '-2px' } : undefined"
            draggable="true"
            @dragstart="onGameDragStart(idx, $event)"
            @dragover="onGameDragOver(idx, $event)"
            @drop="onGameDrop(idx, $event)"
            @dragend="onGameDragEnd"
            @click="selectedGameId = g.id"
          >
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <span style="opacity:0.45;cursor:grab;font-size:12px;">⋮⋮</span>
              <span class="mono" style="font-size:10.5px;opacity:0.65;min-width:18px;">#{{ idx + 1 }}</span>
              <span class="editor-dot" :style="{ background: g.accentColor }"></span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{{ g.title }}</span>
            </span>
            <span style="display:flex;align-items:center;gap:2px;" @click.stop>
              <span v-if="g.featured" class="mono" title="Featured (full width)" style="font-size:10px;padding:0 4px;border:1px solid var(--line-strong);border-radius:4px;">F</span>
              <span v-else-if="g.coverOrientation === 'portrait'" class="mono" title="Portrait card" style="font-size:10px;padding:0 4px;border:1px solid var(--line);border-radius:4px;opacity:0.7;">P</span>
              <button class="mini-btn" style="padding:1px 4px;" type="button" @click="moveGame(idx, -1)">↑</button>
              <button class="mini-btn" style="padding:1px 4px;" type="button" @click="moveGame(idx, 1)">↓</button>
            </span>
          </div>
        </div>
      </div>

      <!-- Journal list -->
      <div v-else-if="activeTab === 'journal' && sidebarMode === 'projects'">
        <div class="editor-group-label" style="display:flex;justify-content:space-between;align-items:center;">
          <span>Posts</span>
          <button class="mini-btn" type="button" @click="addPost">+ New</button>
        </div>
        <div
          v-for="p in portfolioStore.journal"
          :key="p.id"
          class="editor-game-row"
          :class="{ 'is-selected': p.id === selectedPostId }"
          @click="selectedPostId = p.id"
        >
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{{ p.title }}</span>
        </div>
      </div>

      <!-- Draggable Blocks Palette -->
      <div v-else-if="(activeTab === 'games' || activeTab === 'journal') && sidebarMode === 'blocks'">
        <div class="editor-group-label" style="margin-bottom:4px;">
          Drag or Click · {{ activeBlockContext }}
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);padding:0 10px 8px;">
          Drag any block between existing blocks, or click to add at the bottom.
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button
            v-for="item in paletteItems"
            :key="item.key"
            type="button"
            class="editor-game-row"
            style="width:100%;text-align:left;cursor:grab;margin-bottom:0;justify-content:flex-start;gap:9px;padding:9px 10px;"
            draggable="true"
            @dragstart="(e) => onPaletteDragStart(e, item.key)"
            @click="quickInsertBlock(item.key)"
          >
            <span style="color:var(--ink-muted);font-size:14px;line-height:1;">⋮⋮</span>
            <span style="display:flex;flex-direction:column;min-width:0;">
              <strong style="font-size:12.5px;color:var(--ink);">{{ item.label }}</strong>
              <small style="font-size:11px;color:var(--ink-muted);">{{ item.hint }}</small>
            </span>
          </button>
        </div>
      </div>

      <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px;">
        <button class="btn btn-primary btn-sm" type="button" @click="saveCurrent">Save to Repo JSON</button>
        <button class="btn btn-secondary btn-sm" type="button" @click="exportAllJson">Export Backup JSON</button>
        <small class="mono" style="font-size:10px;color:var(--ink-muted);">
          Hidden automatically on GitHub / live production builds.
        </small>
      </div>
    </aside>

    <!-- Main Editor Pane -->
    <main class="editor-main">
      <!-- GAMES TAB -->
      <template v-if="activeTab === 'games' && selectedGame">
        <div class="editor-topbar">
          <div>
            <div class="section-kicker" style="margin-bottom:4px;">Editing Project</div>
            <h1 style="font-size:24px;">{{ selectedGame.title }}</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <router-link :to="`/games/${selectedGame.slug}`" class="btn btn-secondary btn-sm">Preview Page ↗</router-link>
            <button class="btn btn-primary btn-sm" type="button" @click="saveCurrent">Save Games</button>
          </div>
        </div>

        <div class="filters" style="margin-bottom:18px;">
          <button class="filter-pill" :class="{ 'is-active': gameSubTab === 'meta' }" type="button" @click="gameSubTab = 'meta'">Metadata &amp; Specs</button>
          <button class="filter-pill" :class="{ 'is-active': gameSubTab === 'design' }" type="button" @click="gameSubTab = 'design'; sidebarMode = 'blocks'">Game Design ({{ selectedGame.designBlocks.length }})</button>
          <button class="filter-pill" :class="{ 'is-active': gameSubTab === 'systems' }" type="button" @click="gameSubTab = 'systems'; sidebarMode = 'blocks'">Systems &amp; Code ({{ selectedGame.systemsBlocks.length }})</button>
          <button class="filter-pill" :class="{ 'is-active': gameSubTab === 'devlog' }" type="button" @click="gameSubTab = 'devlog'">Devlog ({{ selectedGame.devlogEntries.length }})</button>
        </div>

        <div v-if="gameSubTab === 'meta'">
          <div class="editor-card">
            <div class="field-grid">
              <div class="field"><label>Title</label><input v-model="selectedGame.title" type="text" /></div>
              <div class="field">
                <label>URL Slug</label>
                <div style="display:flex;gap:6px;">
                  <input v-model="selectedGame.slug" type="text" />
                  <button class="mini-btn" type="button" @click="selectedGame.slug = slugify(selectedGame.title)">Auto</button>
                </div>
              </div>
            </div>
            <div class="field"><label>1-Line Tagline / Hook</label><textarea v-model="selectedGame.tagline" rows="2" /></div>
            <div class="field-grid">
              <div class="field">
                <label>Category</label>
                <select v-model="selectedGame.category">
                  <option value="games">Games</option>
                  <option value="systems">Systems &amp; Prototypes</option>
                  <option value="jams">Game Jams</option>
                  <option value="apps">Apps &amp; Sims</option>
                </select>
              </div>
              <div class="field">
                <label>Page Mode (Tabs)</label>
                <select v-model="selectedGame.pageMode">
                  <option value="both">Both — Game Design | Systems &amp; Code</option>
                  <option value="design">Design Only</option>
                  <option value="systems">Systems &amp; Code Only</option>
                </select>
              </div>
            </div>
            <div class="field-grid">
              <div class="field"><label>Year</label><input v-model="selectedGame.year" type="text" /></div>
              <div class="field"><label>Status</label><input v-model="selectedGame.status" type="text" /></div>
              <div class="field"><label>Company / Event</label><input v-model="selectedGame.company" type="text" /></div>
              <div class="field">
                <label>Tags (comma separated)</label>
                <input
                  type="text"
                  :value="selectedGame.tags.join(', ')"
                  @input="(e) => selectedGame!.tags.splice(0, selectedGame!.tags.length, ...(e.target as HTMLInputElement).value.split(',').map((s) => s.trim()).filter(Boolean))"
                />
              </div>
            </div>
            <div class="field">
              <label>Accent Color</label>
              <div class="swatch-row">
                <button
                  v-for="c in swatches"
                  :key="c"
                  type="button"
                  class="swatch"
                  :class="{ 'is-active': selectedGame.accentColor === c }"
                  :style="{ background: c }"
                  @click="selectedGame.accentColor = c"
                />
                <input v-model="selectedGame.accentColor" type="text" style="width:110px;" class="mono" />
              </div>
            </div>
            <div class="field-grid">
              <div class="field">
                <label>Cover Image / GIF / Video</label>
                <input v-model="selectedGame.coverMedia" type="text" placeholder="/img/... or /uploads/..." />
                <input type="file" @change="(e) => uploadTo(e, (u) => (selectedGame!.coverMedia = u))" />
              </div>
              <div class="field">
                <label>Media Kind</label>
                <select v-model="selectedGame.mediaKind">
                  <option value="image">Image</option>
                  <option value="gif">GIF</option>
                  <option value="video">Video</option>
                </select>
              </div>
            </div>
            <div class="field" style="max-width:280px;">
              <label>Cover Orientation</label>
              <select v-model="selectedGame.coverOrientation">
                <option value="landscape">Landscape (16:9)</option>
                <option value="portrait">Portrait (Phone / 9:16)</option>
              </select>
            </div>
            <div style="display:flex;gap:20px;flex-wrap:wrap;margin-top:8px;">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input v-model="selectedGame.published" type="checkbox" /> Published</label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input v-model="selectedGame.featured" type="checkbox" /> Featured Wide Card</label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input v-model="selectedGame.devlogEnabled" type="checkbox" /> Show Devlog Tab</label>
            </div>
          </div>

          <div class="editor-card">
            <div class="editor-card-head"><h4>Specs Strip</h4></div>
            <div class="field-grid">
              <div class="field"><label>Role</label><input v-model="selectedGame.specs.role" type="text" /></div>
              <div class="field"><label>Engine</label><input v-model="selectedGame.specs.engine" type="text" /></div>
              <div class="field"><label>Team Size</label><input v-model="selectedGame.specs.teamSize" type="text" /></div>
              <div class="field"><label>Timeline</label><input v-model="selectedGame.specs.timeline" type="text" /></div>
              <div class="field"><label>Platform</label><input v-model="selectedGame.specs.platform" type="text" /></div>
            </div>
          </div>

          <div class="editor-card">
            <div class="editor-card-head"><h4>External Links (itch.io, GitHub, Live)</h4></div>
            <div v-for="(lk, li) in selectedGame.links" :key="li" class="field-grid" style="margin-bottom:8px;">
              <input v-model="lk.label" type="text" placeholder="Button label" />
              <div style="display:flex;gap:6px;">
                <input v-model="lk.url" type="text" placeholder="https://..." />
                <button class="mini-btn" type="button" @click="selectedGame.links.splice(li, 1)">×</button>
              </div>
            </div>
            <button class="mini-btn" type="button" @click="selectedGame.links.push({ label: 'Play / Link', url: 'https://', style: 'secondary' })">+ Add Link</button>
          </div>
        </div>

        <BlockEditor v-else-if="gameSubTab === 'design'" :blocks="selectedGame.designBlocks" context="design" @notify="notify" />
        <BlockEditor v-else-if="gameSubTab === 'systems'" :blocks="selectedGame.systemsBlocks" context="systems" @notify="notify" />

        <div v-else-if="gameSubTab === 'devlog'">
          <label class="switch-row" style="margin-bottom:14px;cursor:pointer;">
            <span>
              <strong>Show Devlog Tab on this game</strong>
              <small>Only visible when enabled.</small>
            </span>
            <input v-model="selectedGame.devlogEnabled" type="checkbox" style="width:18px;height:18px;" />
          </label>
          <div v-for="(entry, ei) in selectedGame.devlogEntries" :key="entry.id" class="editor-card">
            <div class="editor-card-head">
              <h4>Entry {{ ei + 1 }}</h4>
              <button class="mini-btn" type="button" @click="selectedGame.devlogEntries.splice(ei, 1)">×</button>
            </div>
            <div class="field-grid">
              <div class="field"><label>Date</label><input v-model="entry.date" type="text" /></div>
              <div class="field"><label>Title</label><input v-model="entry.title" type="text" /></div>
            </div>
            <div class="field"><label>Body</label><textarea v-model="entry.body" rows="3" /></div>
            <div class="field">
              <label>Optional Media</label>
              <input v-model="entry.mediaUrl" type="text" />
              <input type="file" @change="(e) => uploadTo(e, (u) => (entry.mediaUrl = u))" />
            </div>
          </div>
          <button
            class="btn btn-secondary btn-sm"
            type="button"
            @click="selectedGame.devlogEntries.unshift({ id: `dl-${Date.now()}`, date: new Date().toISOString().slice(0, 10), title: 'New Devlog Entry', body: '' })"
          >
            + Add Devlog Entry
          </button>
        </div>

        <!-- Bottom Danger Zone -->
        <div style="margin-top:36px;padding-top:20px;border-top:1.5px dashed var(--line);display:flex;justify-content:flex-end;">
          <button
            type="button"
            class="btn btn-sm"
            style="background:#b91c1c;color:#ffffff;border-color:#7f1d1d;"
            @click="deleteSelectedGame"
          >
            Delete Game
          </button>
        </div>
      </template>

      <!-- JOURNAL TAB -->
      <template v-else-if="activeTab === 'journal' && selectedPost">
        <div class="editor-topbar">
          <div>
            <div class="section-kicker" style="margin-bottom:4px;">Editing Journal Post</div>
            <h1 style="font-size:24px;">{{ selectedPost.title }}</h1>
          </div>
          <div style="display:flex;gap:8px;">
            <router-link :to="`/journal/${selectedPost.slug}`" class="btn btn-secondary btn-sm">Preview Post ↗</router-link>
            <button class="btn btn-primary btn-sm" type="button" @click="saveCurrent">Save Journal</button>
          </div>
        </div>

        <div class="editor-card">
          <div class="field-grid">
            <div class="field"><label>Title</label><input v-model="selectedPost.title" type="text" /></div>
            <div class="field">
              <label>Slug</label>
              <div style="display:flex;gap:6px;">
                <input v-model="selectedPost.slug" type="text" />
                <button class="mini-btn" type="button" @click="selectedPost.slug = slugify(selectedPost.title)">Auto</button>
              </div>
            </div>
            <div class="field">
              <label>Category</label>
              <select v-model="selectedPost.category">
                <option value="startup">Startup</option>
                <option value="life">Life Update</option>
                <option value="blog">Blog</option>
              </select>
            </div>
            <div class="field">
              <label>Card Style</label>
              <select v-model="selectedPost.cardStyle">
                <option value="overlay">Image Overlay (dark scrim + bottom text)</option>
                <option value="paper">Clean Paper Card</option>
              </select>
            </div>
            <div class="field"><label>Date</label><input v-model="selectedPost.date" type="text" /></div>
            <div class="field"><label>Read Time</label><input v-model="selectedPost.readTime" type="text" /></div>
          </div>
          <div class="field"><label>Excerpt</label><textarea v-model="selectedPost.excerpt" rows="2" /></div>
          <div class="field">
            <label>Cover Image (for Image Overlay cards &amp; post header)</label>
            <input v-model="selectedPost.coverImage" type="text" />
            <input type="file" @change="(e) => uploadTo(e, (u) => (selectedPost!.coverImage = u))" />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input v-model="selectedPost.published" type="checkbox" /> Published</label>
        </div>

        <BlockEditor :blocks="selectedPost.blocks" context="journal" @notify="notify" />

        <!-- Bottom Danger Zone -->
        <div style="margin-top:36px;padding-top:20px;border-top:1.5px dashed var(--line);display:flex;justify-content:flex-end;">
          <button
            type="button"
            class="btn btn-sm"
            style="background:#b91c1c;color:#ffffff;border-color:#7f1d1d;"
            @click="deleteSelectedPost"
          >
            Delete Post
          </button>
        </div>
      </template>

      <!-- SITE / HERO / STARTUP TAB -->
      <template v-else-if="activeTab === 'site'">
        <div class="editor-topbar">
          <div>
            <div class="section-kicker" style="margin-bottom:4px;">Global Config</div>
            <h1 style="font-size:24px;">Site, Hero Mascot &amp; Startup</h1>
          </div>
          <button class="btn btn-primary btn-sm" type="button" @click="saveCurrent">Save Site Config</button>
        </div>

        <div class="editor-card">
          <div class="editor-card-head"><h4>Hero &amp; Mascot</h4></div>
          <div class="field-grid">
            <div class="field">
              <label>Hero Layout</label>
              <select v-model="portfolioStore.site.heroLayout">
                <option value="split">Split (Text left, Goose right)</option>
                <option value="poster">Centered Poster</option>
              </select>
            </div>
            <div class="field"><label>Status Eyebrow</label><input v-model="portfolioStore.site.eyebrowStatus" type="text" /></div>
            <div class="field"><label>Headline Line 1</label><input v-model="portfolioStore.site.heroHeadlineLine1" type="text" /></div>
            <div class="field"><label>Highlighted Phrase</label><input v-model="portfolioStore.site.heroHeadlineHighlight" type="text" /></div>
            <div class="field"><label>Headline Line 3</label><input v-model="portfolioStore.site.heroHeadlineLine3" type="text" /></div>
            <div class="field">
              <label>Custom Mascot Art (leave blank for animated Gandhara Goose SVG)</label>
              <input v-model="portfolioStore.site.mascotCustomImage" type="text" placeholder="Optional transparent PNG" />
              <input type="file" @change="(e) => uploadTo(e, (u) => (portfolioStore.site.mascotCustomImage = u))" />
            </div>
          </div>
          <div class="field"><label>Hero Subtitle</label><textarea v-model="portfolioStore.site.heroSub" rows="2" /></div>
          <div class="field">
            <label>Speech Bubble Lines (one per line)</label>
            <textarea
              rows="4"
              :value="portfolioStore.site.mascotSpeechLines.join('\n')"
              @input="(e) => portfolioStore.site.mascotSpeechLines.splice(0, portfolioStore.site.mascotSpeechLines.length, ...(e.target as HTMLTextAreaElement).value.split('\n').map((s) => s.trim()).filter(Boolean))"
            />
          </div>
        </div>

        <div class="editor-card">
          <div class="editor-card-head"><h4>Startup Banner (Home &amp; Journal)</h4></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:12px;">
            <input v-model="portfolioStore.site.startup.enabled" type="checkbox" /> Show Startup Banner
          </label>
          <div class="field-grid">
            <div class="field"><label>Startup Name</label><input v-model="portfolioStore.site.startup.name" type="text" /></div>
            <div class="field"><label>Website URL</label><input v-model="portfolioStore.site.startup.websiteUrl" type="text" placeholder="https://..." /></div>
          </div>
          <div class="field"><label>Summary</label><textarea v-model="portfolioStore.site.startup.summary" rows="2" /></div>
          <div class="field">
            <label>Logo Upload</label>
            <input v-model="portfolioStore.site.startup.logoUrl" type="text" />
            <input type="file" @change="(e) => uploadTo(e, (u) => (portfolioStore.site.startup.logoUrl = u))" />
          </div>
          <div class="editor-group-label" style="padding:0;margin:10px 0 6px;">Quick Sub-Links (e.g. Course, Startup Game)</div>
          <div v-for="(si, idx) in portfolioStore.site.startup.subItems" :key="idx" class="field-grid" style="margin-bottom:6px;">
            <input v-model="si.label" type="text" placeholder="Label" />
            <div style="display:flex;gap:6px;">
              <input v-model="si.url" type="text" placeholder="URL or /games/..." />
              <button class="mini-btn" type="button" @click="portfolioStore.site.startup.subItems.splice(idx, 1)">×</button>
            </div>
          </div>
          <button class="mini-btn" type="button" @click="portfolioStore.site.startup.subItems.push({ label: 'New Link', url: '', external: true })">+ Add Sub-Link</button>
        </div>

        <div class="editor-card">
          <div class="editor-card-head"><h4>Socials &amp; Contact</h4></div>
          <div class="field-grid">
            <div class="field"><label>Email</label><input v-model="portfolioStore.site.email" type="text" /></div>
            <div class="field"><label>GitHub URL</label><input v-model="portfolioStore.site.githubUrl" type="text" /></div>
            <div class="field"><label>LinkedIn URL</label><input v-model="portfolioStore.site.linkedinUrl" type="text" /></div>
            <div class="field"><label>itch.io URL</label><input v-model="portfolioStore.site.itchUrl" type="text" /></div>
          </div>
        </div>
      </template>
    </main>

    <div class="toast" :class="{ 'is-show': !!toast }">{{ toast }}</div>
  </div>
</template>
