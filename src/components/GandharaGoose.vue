<script setup lang="ts">
import { ref, computed } from 'vue'
import { portfolioStore } from '@/data/store'

const props = withDefaults(
  defineProps<{
    customImage?: string
    speechLines?: string[]
  }>(),
  {
    customImage: '',
    speechLines: () => []
  }
)

const lines = computed(() =>
  props.speechLines.length ? props.speechLines : portfolioStore.site.mascotSpeechLines
)
const activeImage = computed(() => props.customImage || portfolioStore.site.mascotCustomImage)

const stageRef = ref<HTMLElement | null>(null)
const isBoop = ref(false)
const bubblePop = ref(false)
const lineIdx = ref(0)
const sfxOn = ref(false)
const rigTransform = ref('')
const pupilTransform = ref('')
let audioCtx: AudioContext | null = null

const currentLine = computed(() => lines.value[lineIdx.value % Math.max(lines.value.length, 1)] || 'honk!')

function playHonk() {
  if (!sfxOn.value) return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx = audioCtx || new AudioCtx()
    const now = audioCtx.currentTime
    const osc1 = audioCtx.createOscillator()
    const osc2 = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    const filter = audioCtx.createBiquadFilter()
    osc1.type = 'sawtooth'
    osc2.type = 'triangle'
    osc1.frequency.setValueAtTime(290, now)
    osc1.frequency.exponentialRampToValueAtTime(420, now + 0.06)
    osc1.frequency.exponentialRampToValueAtTime(240, now + 0.22)
    osc2.frequency.setValueAtTime(580, now)
    osc2.frequency.exponentialRampToValueAtTime(340, now + 0.22)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(750, now)
    osc1.connect(filter)
    osc2.connect(filter)
    filter.connect(gain)
    gain.connect(audioCtx.destination)
    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + 0.25)
    osc2.stop(now + 0.25)
  } catch {
    /* ignore audio errors */
  }
}

function onMove(e: MouseEvent) {
  if (!stageRef.value) return
  const rect = stageRef.value.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2)))
  const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2)))
  if (!isBoop.value) {
    rigTransform.value = `translate(${dx * 6}px, ${dy * 4}px) rotate(${dx * 3.5}deg)`
  }
  pupilTransform.value = `translate(${dx * 4}px, ${dy * 3}px)`
}

function onLeave() {
  rigTransform.value = ''
  pupilTransform.value = ''
}

function onHonk() {
  isBoop.value = false
  requestAnimationFrame(() => {
    isBoop.value = true
    playHonk()
    lineIdx.value = (lineIdx.value + 1) % Math.max(lines.value.length, 1)
    bubblePop.value = true
    setTimeout(() => (bubblePop.value = false), 260)
    setTimeout(() => (isBoop.value = false), 520)
  })
}

function toggleSfx(e: MouseEvent) {
  e.stopPropagation()
  sfxOn.value = !sfxOn.value
}
</script>

<template>
  <div
    ref="stageRef"
    class="mascot-stage"
    role="button"
    tabindex="0"
    aria-label="Animated Gandhara Goose mascot. Click to honk."
    @mousemove="onMove"
    @mouseleave="onLeave"
    @click="onHonk"
    @keydown.enter.prevent="onHonk"
    @keydown.space.prevent="onHonk"
  >
    <button class="sfx-toggle" :class="{ 'is-on': sfxOn }" type="button" @click="toggleSfx">
      {{ sfxOn ? 'SFX: ON' : 'SFX: OFF' }}
    </button>

    <div class="speech-bubble" :class="{ 'is-pop': bubblePop }">
      {{ currentLine }}
    </div>

    <span class="doodle-slot d1" aria-hidden="true">✦</span>
    <span class="doodle-slot d2" aria-hidden="true">✧</span>
    <span class="doodle-slot d3" aria-hidden="true">•</span>

    <div
      class="mascot-rig gandhara-rig"
      :class="{ 'is-boop': isBoop }"
      :style="{ width: 'auto', height: 'auto', transform: rigTransform }"
    >
      <img
        v-if="activeImage"
        :src="activeImage"
        alt="Portfolio mascot"
        class="mascot-art-img"
      />

      <!-- Live Articulated Gandhara Goose SVG Rig -->
      <svg
        v-else
        class="gandhara-svg"
        viewBox="0 0 360 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Animated Gandhara-stylized goose mascot"
      >
        <defs>
          <linearGradient id="gStone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f2ece0" />
            <stop offset="65%" stop-color="#d8d0c0" />
            <stop offset="100%" stop-color="#b8afa0" />
          </linearGradient>
          <linearGradient id="gStoneDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#cbc3b4" />
            <stop offset="100%" stop-color="#9e9586" />
          </linearGradient>
          <linearGradient id="gRobe" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#efe3c9" />
            <stop offset="55%" stop-color="#d7c299" />
            <stop offset="100%" stop-color="#bda272" />
          </linearGradient>
          <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e3be68" />
            <stop offset="100%" stop-color="#b88935" />
          </linearGradient>
        </defs>

        <!-- Layer 1: Slowly Rotating Ornate Gandhara Lotus Halo -->
        <g class="g-halo-wrap">
          <g class="g-halo-spin">
            <circle cx="176" cy="92" r="62" fill="#fbf7ee" fill-opacity="0.72" stroke="#171614" stroke-width="2.4" />
            <circle cx="176" cy="92" r="56" stroke="url(#gGold)" stroke-width="5" />
            <circle cx="176" cy="92" r="52" stroke="#171614" stroke-width="1.6" />
            <circle cx="176" cy="92" r="38" fill="#fdfaf2" stroke="#171614" stroke-width="1.8" />
            <g stroke="#171614" stroke-width="1.2" opacity="0.65">
              <line x1="176" y1="54" x2="176" y2="130" />
              <line x1="138" y1="92" x2="214" y2="92" />
              <line x1="149" y1="65" x2="203" y2="119" />
              <line x1="203" y1="65" x2="149" y2="119" />
              <line x1="157" y1="59" x2="195" y2="125" />
              <line x1="195" y1="59" x2="157" y2="125" />
              <line x1="143" y1="73" x2="209" y2="111" />
              <line x1="209" y1="73" x2="143" y2="111" />
            </g>
            <g fill="url(#gGold)" stroke="#171614" stroke-width="1.4">
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(30 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(60 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(90 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(120 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(150 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(180 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(210 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(240 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(270 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(300 176 92)" />
              <ellipse cx="176" cy="47" rx="5.5" ry="7.5" transform="rotate(330 176 92)" />
            </g>
            <circle cx="176" cy="92" r="14" fill="#c84b31" fill-opacity="0.16" stroke="#c84b31" stroke-width="1.4" stroke-dasharray="3 2" />
          </g>
        </g>

        <!-- Layer 2: Ground Shadow + Carved Lotus Pedestal -->
        <ellipse cx="178" cy="318" rx="92" ry="12" fill="rgba(23,22,20,0.12)" />
        <g class="g-pedestal">
          <path d="M214 313C214 300 220 292 228 290H278C286 292 292 300 292 313C292 318 214 318 214 313Z" fill="url(#gStoneDark)" stroke="#171614" stroke-width="2.2" />
          <path d="M220 311C222 298 232 296 235 311M235 311C238 296 248 296 251 311M251 311C254 296 264 296 267 311M267 311C270 296 280 298 284 311" fill="url(#gStone)" stroke="#171614" stroke-width="1.6" />
          <ellipse cx="253" cy="289" rx="29" ry="7" fill="url(#gStone)" stroke="#171614" stroke-width="2" />
          <ellipse cx="253" cy="288" rx="21" ry="4" fill="#e6dfd1" stroke="#171614" stroke-width="1.1" />
        </g>

        <!-- Layer 3: Back Standing Leg -->
        <g class="g-leg-back">
          <path d="M162 266L158 308" stroke="#171614" stroke-width="7.5" stroke-linecap="round" />
          <path d="M162 266L158 308" stroke="#c7b28f" stroke-width="3.6" stroke-linecap="round" />
          <path d="M158 307L140 313C146 317 156 316 164 313L184 315C180 309 170 307 158 307Z" fill="#c7b28f" stroke="#171614" stroke-width="2" stroke-linejoin="round" />
        </g>

        <!-- Layer 4: Front Tapping Leg -->
        <g class="g-leg-front">
          <path d="M204 264C212 276 226 280 241 284" stroke="#171614" stroke-width="7.5" stroke-linecap="round" />
          <path d="M204 264C212 276 226 280 241 284" stroke="#d4be96" stroke-width="3.6" stroke-linecap="round" />
          <path d="M238 283L254 281C263 282 268 286 266 290C256 291 245 290 236 287Z" fill="#d4be96" stroke="#171614" stroke-width="2" stroke-linejoin="round" />
        </g>

        <!-- Layer 5: Articulated Breathing Body + Tail + Drapery + Neck/Head -->
        <g class="g-body-breathe">
          <g class="g-tail">
            <path d="M108 214L72 184C72 198 78 212 90 222L74 224C84 236 98 242 114 242Z" fill="url(#gStone)" stroke="#171614" stroke-width="2.3" stroke-linejoin="round" />
            <path d="M100 218L81 200M104 228L85 225" stroke="#171614" stroke-width="1.3" stroke-linecap="round" opacity="0.65" />
          </g>

          <path d="M102 222C102 186 134 166 178 164C214 162 246 184 248 220C250 256 220 278 176 278C130 278 102 256 102 222Z" fill="url(#gStone)" stroke="#171614" stroke-width="2.6" />

          <g class="g-neck-head">
            <path d="M196 178C186 156 168 134 168 106C168 82 186 68 206 72C222 76 226 92 218 106C208 122 214 148 232 182Z" fill="url(#gStone)" stroke="#171614" stroke-width="2.5" stroke-linejoin="round" />
            <path d="M180 118C182 138 194 156 206 172" stroke="#8a8172" stroke-width="1.8" stroke-linecap="round" opacity="0.45" />

            <g class="g-beak-bottom">
              <path d="M214 96L247 100C246 106 234 108 214 103Z" fill="#b77b39" stroke="#171614" stroke-width="2.1" stroke-linejoin="round" />
            </g>
            <g class="g-beak-top">
              <path d="M213 84C224 83 242 88 252 94C251 99 235 99 213 96Z" fill="#d99a52" stroke="#171614" stroke-width="2.2" stroke-linejoin="round" />
              <ellipse cx="229" cy="90" rx="2.6" ry="1.3" fill="#171614" />
            </g>

            <path d="M170 96C169 72 190 58 208 66C222 72 224 90 216 104C204 114 176 112 170 96Z" fill="url(#gStone)" />
            <path d="M170 96C169 72 190 58 208 66C218 70 222 80 221 89" stroke="#171614" stroke-width="2.4" stroke-linecap="round" />

            <g class="g-curls" fill="url(#gStoneDark)" stroke="#171614" stroke-width="1.9">
              <path d="M196 63C196 47 212 42 214 55C216 62 208 68 196 63Z" />
              <path d="M188 64C181 56 171 62 174 71C165 73 163 85 170 90C163 95 167 107 177 106C180 96 184 82 198 76C207 72 212 68 206 62C199 60 192 61 188 64Z" />
              <path d="M177 73C182 70 186 75 182 80M172 88C178 85 182 91 177 96" fill="none" stroke-width="1.4" stroke-linecap="round" />
            </g>
            <circle cx="204" cy="62" r="3.8" fill="#c84b31" stroke="#171614" stroke-width="1.4" />

            <g>
              <ellipse cx="204" cy="87" rx="7.6" ry="7.2" fill="#fffdf8" stroke="#171614" stroke-width="2" />
              <circle
                class="mascot-pupil"
                cx="205.5"
                cy="87.2"
                r="3.4"
                fill="#171614"
                :style="{ transform: pupilTransform, transition: 'transform 0.08s ease-out' }"
              />
              <circle cx="207" cy="85.5" r="1.1" fill="#fff" />
              <ellipse class="g-eyelid" cx="204" cy="87" rx="8.2" ry="7.8" fill="#d8d0c0" stroke="#171614" stroke-width="1.8" />
            </g>
          </g>

          <g class="g-robe">
            <path d="M140 198C166 218 212 204 240 184C254 206 250 248 228 266C198 282 146 276 122 252C120 232 128 212 140 198Z" fill="url(#gRobe)" stroke="#171614" stroke-width="2.4" stroke-linejoin="round" />
            <path d="M124 248C152 272 206 274 236 254" fill="none" stroke="#c84b31" stroke-width="5.5" stroke-linecap="round" />
            <path d="M124 248C152 272 206 274 236 254" fill="none" stroke="#171614" stroke-width="1.5" stroke-linecap="round" />
            <path d="M148 206C168 230 208 222 242 198M138 222C164 246 208 242 244 216M134 236C162 258 206 256 242 234" fill="none" stroke="#171614" stroke-width="1.7" stroke-linecap="round" opacity="0.72" />
            <g class="g-tassel">
              <path d="M236 218C244 232 248 250 246 268L234 265C236 250 234 234 228 220Z" fill="url(#gRobe)" stroke="#171614" stroke-width="2" stroke-linejoin="round" />
              <line x1="234" y1="260" x2="246" y2="262" stroke="#c84b31" stroke-width="4" />
            </g>
          </g>

          <g class="g-wing">
            <path d="M110 212C122 182 162 178 186 204C198 218 192 244 168 250C140 256 106 238 110 212Z" fill="url(#gStone)" stroke="#171614" stroke-width="2.4" stroke-linejoin="round" />
            <path d="M124 206C136 196 154 198 164 210M118 220C134 212 156 214 174 224M122 234C138 228 158 230 176 238" fill="none" stroke="#171614" stroke-width="1.8" stroke-linecap="round" />
            <circle cx="172" cy="206" r="4.8" fill="url(#gGold)" stroke="#171614" stroke-width="1.6" />
          </g>
        </g>

        <g class="g-honk-waves" stroke="#c84b31" stroke-width="2.5" stroke-linecap="round">
          <line x1="258" y1="84" x2="278" y2="74" />
          <line x1="262" y1="96" x2="286" y2="96" />
          <line x1="256" y1="108" x2="276" y2="118" />
        </g>
      </svg>
    </div>
  </div>
</template>
