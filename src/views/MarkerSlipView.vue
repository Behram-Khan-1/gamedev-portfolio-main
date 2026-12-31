<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, reactive } from 'vue'

const props = withDefaults(defineProps<{ embedded?: boolean }>(), {
  embedded: false
})
import {
  BOARD_W,
  BOARD_H,
  BOARD_MARGIN,
  DOT_RADIUS,
  BASE_STROKE_W,
  RANDOMNESS_PRESETS,
  createGameState,
  resetRound,
  resetScores,
  launchSlip,
  stepGame,
  computeBotShot,
  getActivePlayerIds,
  isBotPlayer,
  getPlayerName,
  getAlivePlayers,
  isStrokeFresh,
  clampAimAngle,
  angleDiff,
  type PlayerId,
  type GameMode,
  type RandomnessLevel,
  type Vec2,
  type Stroke,
  type EliminationEvent
} from '@/games/marker-slip/engine'
import {
  playSlipSound,
  playBounceSound,
  playCrashSound,
  playEraseSound
} from '@/games/marker-slip/audio'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const playStageRef = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)
const soundEnabled = ref(true)
const state = reactive(createGameState())

// Pointer drag state for tilt-and-press aiming
const drag = reactive({
  active: false,
  pointerId: -1,
  startBoard: { x: 0, y: 0 } as Vec2,
  currentBoard: { x: 0, y: 0 } as Vec2,
  aimAngle: 0,
  power: 0,
  valid: false
})

// Subtle eraser wipe animation (0..1, -1 = inactive)
const wipeProgress = ref(-1)
let botTimer: number | null = null
let rafId: number | null = null
let lastTs = 0

// Faint residual dry-erase smudge spots generated once for whiteboard authenticity
const smudges = [
  { x: 240, y: 150, rx: 95, ry: 34, rot: -0.18, a: 0.032 },
  { x: 740, y: 460, rx: 110, ry: 40, rot: 0.14, a: 0.028 },
  { x: 520, y: 270, rx: 78, ry: 26, rot: 0.06, a: 0.024 },
  { x: 160, y: 490, rx: 64, ry: 28, rot: -0.25, a: 0.022 },
  { x: 830, y: 140, rx: 70, ry: 25, rot: 0.22, a: 0.022 }
]

const isBotTurn = computed(
  () => state.phase === 'aiming' && isBotPlayer(state, state.activePlayer)
)

const activePlayerIds = computed(() => getActivePlayerIds(state))

const aliveCount = computed(() => getAlivePlayers(state).length)

const statusText = computed(() => {
  if (state.phase === 'gameover') {
    return state.winner ? `${getPlayerName(state, state.winner)} wins!` : 'Draw!'
  }
  if (state.phase === 'slipping') {
    return `${getPlayerName(state, state.activePlayer)} slipping...`
  }
  if (isBotTurn.value) {
    return `${getPlayerName(state, state.activePlayer)} aiming...`
  }
  return `${getPlayerName(state, state.activePlayer)}'s turn`
})

const turnReadout = computed(() => {
  if (!drag.active || !drag.valid) return null
  const active = state.players[state.activePlayer]
  const deltaDeg = Math.round((angleDiff(drag.aimAngle, active.facing) * 180) / Math.PI)
  const sign = deltaDeg > 0 ? '+' : ''
  const capped = state.rules.maxTurnDeg > 0 && Math.abs(deltaDeg) >= state.rules.maxTurnDeg - 1
  return `Turn ${sign}${deltaDeg}°${capped ? ' (max)' : ''}`
})

function setMode(mode: GameMode) {
  if (state.rules.mode === mode) return
  state.rules.mode = mode
  triggerWipeReset(true)
}

function setLiveTrailCount(count: number) {
  state.rules.liveTrailCount = count
}

function setShrinkEnabled(enabled: boolean) {
  state.rules.shrinkEnabled = enabled
  if (!enabled) {
    triggerWipeReset(false)
  }
}

function setRandomness(level: RandomnessLevel) {
  state.rules.randomness = level
}

async function toggleFullscreenPlay() {
  const el = playStageRef.value
  if (!el) return

  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen()
    } catch {
      // ignore
    }
    try {
      if (screen.orientation && 'unlock' in screen.orientation) {
        screen.orientation.unlock()
      }
    } catch {
      // ignore
    }
    return
  }

  try {
    await el.requestFullscreen()
    try {
      const ori = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>
      }
      if (ori && typeof ori.lock === 'function') {
        await ori.lock('landscape')
      }
    } catch {
      // Orientation lock isn't supported on all mobile browsers (e.g. iOS Safari)
    }
  } catch {
    // Fallback: toggle CSS fullscreen-like stage even when browser blocks requestFullscreen
    isFullscreen.value = !isFullscreen.value
  }
}

function onFullscreenChange() {
  isFullscreen.value = document.fullscreenElement === playStageRef.value
}

function clearBotTimer() {
  if (botTimer !== null) {
    window.clearTimeout(botTimer)
    botTimer = null
  }
}

function triggerWipeReset(fullReset = false) {
  clearBotTimer()
  drag.active = false
  drag.valid = false
  if (soundEnabled.value) playEraseSound()
  wipeProgress.value = 0

  const startTime = performance.now()
  let swapped = false
  const dur = 420

  const stepWipe = (now: number) => {
    const t = Math.min(1, (now - startTime) / dur)
    wipeProgress.value = t
    if (!swapped && t >= 0.48) {
      swapped = true
      if (fullReset) {
        resetScores(state)
      } else {
        resetRound(state)
      }
    }
    if (t < 1) {
      requestAnimationFrame(stepWipe)
    } else {
      wipeProgress.value = -1
      maybeScheduleBot()
    }
  }
  requestAnimationFrame(stepWipe)
}

function maybeScheduleBot() {
  clearBotTimer()
  if (state.phase === 'aiming' && isBotPlayer(state, state.activePlayer)) {
    botTimer = window.setTimeout(() => {
      if (state.phase !== 'aiming' || !isBotPlayer(state, state.activePlayer)) return
      const shot = computeBotShot(state)
      const ok = launchSlip(state, shot.aimAngle, shot.power)
      if (ok && soundEnabled.value) playSlipSound(shot.power)
    }, 360)
  }
}

function clientToBoard(clientX: number, clientY: number): Vec2 {
  const canvas = canvasRef.value
  if (!canvas) return { x: 0, y: 0 }
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((clientX - rect.left) / rect.width) * BOARD_W,
    y: ((clientY - rect.top) / rect.height) * BOARD_H
  }
}

function updateDragAim(pt: Vec2) {
  drag.currentBoard = pt
  const dx = drag.startBoard.x - pt.x
  const dy = drag.startBoard.y - pt.y
  const pullDist = Math.hypot(dx, dy)
  if (pullDist < 12) {
    drag.valid = false
    drag.power = 0
    return
  }
  const active = state.players[state.activePlayer]
  const rawAngle = Math.atan2(dy, dx)
  drag.valid = true
  drag.aimAngle = clampAimAngle(active.facing, rawAngle, state.rules.maxTurnDeg)
  drag.power = Math.min(1, (pullDist - 12) / 185)
}

function onPointerDown(e: PointerEvent) {
  if (wipeProgress.value >= 0) return
  if (state.phase !== 'aiming' || isBotTurn.value) return
  const canvas = canvasRef.value
  if (!canvas) return
  canvas.setPointerCapture(e.pointerId)
  const pt = clientToBoard(e.clientX, e.clientY)
  drag.active = true
  drag.pointerId = e.pointerId
  drag.startBoard = pt
  drag.currentBoard = pt
  drag.valid = false
  drag.power = 0
}

function onPointerMove(e: PointerEvent) {
  if (!drag.active || e.pointerId !== drag.pointerId) return
  updateDragAim(clientToBoard(e.clientX, e.clientY))
}

function onPointerUp(e: PointerEvent) {
  if (!drag.active || e.pointerId !== drag.pointerId) return
  updateDragAim(clientToBoard(e.clientX, e.clientY))
  const shouldShoot = drag.valid && state.phase === 'aiming' && !isBotTurn.value
  const angle = drag.aimAngle
  const power = drag.power
  drag.active = false
  drag.valid = false
  if (shouldShoot) {
    const ok = launchSlip(state, angle, power)
    if (ok && soundEnabled.value) playSlipSound(power)
  }
}

function onPointerCancel(e: PointerEvent) {
  if (e.pointerId === drag.pointerId) {
    drag.active = false
    drag.valid = false
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  if (e.key === 'r' || e.key === 'R') {
    if (wipeProgress.value < 0) triggerWipeReset(false)
  } else if ((e.key === ' ' || e.key === 'Enter') && state.phase === 'gameover') {
    e.preventDefault()
    if (wipeProgress.value < 0) triggerWipeReset(false)
  }
}

/* ============================================================
   Canvas Rendering — Glossy Whiteboard + 4 Markers + Zone
   ============================================================ */

function playerRgb(id: PlayerId): string {
  switch (id) {
    case 'blue':
      return '29, 78, 216'
    case 'red':
      return '220, 38, 38'
    case 'green':
      return '21, 128, 61'
    case 'purple':
      return '126, 34, 206'
  }
}

function drawWhiteboardBackground(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(0, 0, BOARD_W, BOARD_H)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.45, '#fcfcfa')
  grad.addColorStop(1, '#f4f4f0')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, BOARD_W, BOARD_H)

  // Very subtle dot grid
  ctx.fillStyle = 'rgba(20, 20, 18, 0.045)'
  for (let x = 50; x < BOARD_W; x += 50) {
    for (let y = 50; y < BOARD_H; y += 50) {
      ctx.beginPath()
      ctx.arc(x, y, 1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Faint quadrant guides for 4 corners
  ctx.save()
  ctx.strokeStyle = 'rgba(20, 20, 18, 0.05)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([7, 9])
  ctx.beginPath()
  ctx.moveTo(BOARD_W / 2, BOARD_MARGIN + 8)
  ctx.lineTo(BOARD_W / 2, BOARD_H - BOARD_MARGIN - 8)
  ctx.moveTo(BOARD_MARGIN + 8, BOARD_H / 2)
  ctx.lineTo(BOARD_W - BOARD_MARGIN - 8, BOARD_H / 2)
  ctx.stroke()
  ctx.restore()

  // Faint dry-erase smudge ghosts
  for (const s of smudges) {
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.rot)
    const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, s.rx)
    sg.addColorStop(0, `rgba(110, 118, 130, ${s.a})`)
    sg.addColorStop(1, 'rgba(110, 118, 130, 0)')
    ctx.scale(1, s.ry / s.rx)
    ctx.fillStyle = sg
    ctx.beginPath()
    ctx.arc(0, 0, s.rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Subtle glossy window-light sheen
  const sheen = ctx.createLinearGradient(0, 0, BOARD_W * 0.72, BOARD_H * 0.9)
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.52)')
  sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.08)')
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0)')
  sheen.addColorStop(0.75, 'rgba(255, 255, 255, 0.14)')
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, BOARD_W, BOARD_H)
}

function drawShrinkingZone(ctx: CanvasRenderingContext2D) {
  const z = state.zone
  const n = state.nextZone
  const safeW = Math.max(0, z.maxX - z.minX)
  const safeH = Math.max(0, z.maxY - z.minY)

  // Erased danger band outside current safe zone
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, BOARD_W, BOARD_H)
  ctx.rect(z.minX, z.minY, safeW, safeH)
  ctx.fillStyle = state.rules.edgeMode === 'crash'
    ? 'rgba(200, 75, 49, 0.14)'
    : 'rgba(29, 78, 216, 0.10)'
  ctx.fill('evenodd')

  // Subtle diagonal hatch stripes inside danger band
  if (state.shrinkStage > 0) {
    ctx.save()
    ctx.clip('evenodd')
    ctx.strokeStyle = state.rules.edgeMode === 'crash'
      ? 'rgba(200, 75, 49, 0.16)'
      : 'rgba(29, 78, 216, 0.14)'
    ctx.lineWidth = 2
    for (let x = -BOARD_H; x < BOARD_W + BOARD_H; x += 22) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + BOARD_H, BOARD_H)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Current active boundary border
  ctx.strokeStyle = state.rules.edgeMode === 'crash'
    ? 'rgba(200, 75, 49, 0.72)'
    : 'rgba(29, 78, 216, 0.55)'
  ctx.lineWidth = state.shrinkStage > 0 ? 3 : 2
  ctx.setLineDash(state.rules.edgeMode === 'crash' ? [8, 5] : [])
  ctx.strokeRect(z.minX, z.minY, safeW, safeH)

  // Preview dashed outline for upcoming shrink
  if (
    state.rules.shrinkEnabled &&
    (n.minX > state.targetZone.minX + 1 || n.minY > state.targetZone.minY + 1)
  ) {
    ctx.strokeStyle = 'rgba(20, 19, 17, 0.22)'
    ctx.lineWidth = 1.4
    ctx.setLineDash([4, 6])
    ctx.strokeRect(n.minX, n.minY, n.maxX - n.minX, n.maxY - n.minY)
  }

  ctx.restore()
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  color: string,
  colorLight: string,
  isFresh: boolean
) {
  const pts = stroke.points
  if (pts.length === 0) return

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (pts.length === 1) {
    ctx.globalAlpha = isFresh ? 0.92 : 0.18
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(pts[0].x, pts[0].y, pts[0].w * 0.55, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  }

  ctx.globalAlpha = isFresh ? 0.92 : 0.18
  ctx.strokeStyle = color
  ctx.lineWidth = isFresh ? BASE_STROKE_W : BASE_STROKE_W * 0.76
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2
    const my = (pts[i].y + pts[i + 1].y) / 2
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
  }
  const last = pts[pts.length - 1]
  ctx.lineTo(last.x, last.y)
  ctx.stroke()

  if (isFresh) {
    ctx.globalAlpha = 0.26
    ctx.strokeStyle = colorLight
    ctx.lineWidth = BASE_STROKE_W * 0.34
    ctx.stroke()
  }

  ctx.globalAlpha = isFresh ? 0.94 : 0.2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(pts[0].x, pts[0].y, BASE_STROKE_W * (isFresh ? 0.62 : 0.44), 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(last.x, last.y, BASE_STROKE_W * (isFresh ? 0.58 : 0.42), 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawAeroplaneDot(
  ctx: CanvasRenderingContext2D,
  player: (typeof state.players)['blue'],
  isActive: boolean
) {
  if (!player.alive) return
  const { x, y } = player.pos

  if (isActive && state.phase === 'aiming') {
    const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 4.5)
    ctx.save()
    ctx.strokeStyle = player.color
    ctx.globalAlpha = 0.22 + pulse * 0.28
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(x, y, DOT_RADIUS + 6 + pulse * 6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(x, y, DOT_RADIUS + 2.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = player.color
  ctx.beginPath()
  ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(x, y)
  ctx.rotate(player.facing)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(5.8, 0)
  ctx.lineTo(-4.2, -3.6)
  ctx.lineTo(-2.1, 0)
  ctx.lineTo(-4.2, 3.6)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawEliminationMark(ctx: CanvasRenderingContext2D, ev: EliminationEvent) {
  const color = state.players[ev.loser].color
  ctx.save()
  ctx.translate(ev.x, ev.y)
  ctx.globalAlpha = 0.85

  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-5.5, -5.5)
  ctx.lineTo(5.5, 5.5)
  ctx.moveTo(5.5, -5.5)
  ctx.lineTo(-5.5, 5.5)
  ctx.stroke()
  ctx.restore()
}

function drawLeaningMarker(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  leanAngle: number,
  power: number,
  color: string,
  colorDark: string,
  isSlipping: boolean
) {
  const tiltFactor = isSlipping ? 0.55 : 0.22 + power * 0.78
  const barrelLen = 36 + tiltFactor * 64
  const endX = tipX + Math.cos(leanAngle) * barrelLen
  const endY = tipY + Math.sin(leanAngle) * barrelLen

  ctx.save()
  ctx.strokeStyle = 'rgba(20, 19, 17, 0.14)'
  ctx.lineCap = 'round'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.moveTo(tipX + 4, tipY + 6)
  ctx.lineTo(endX + 10 + tiltFactor * 12, endY + 14 + tiltFactor * 12)
  ctx.stroke()

  ctx.strokeStyle = color
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(tipX, tipY)
  ctx.lineTo(tipX + Math.cos(leanAngle) * 14, tipY + Math.sin(leanAngle) * 14)
  ctx.stroke()

  ctx.strokeStyle = colorDark
  ctx.lineWidth = 12
  ctx.beginPath()
  ctx.moveTo(tipX + Math.cos(leanAngle) * 12, tipY + Math.sin(leanAngle) * 12)
  ctx.lineTo(tipX + Math.cos(leanAngle) * 24, tipY + Math.sin(leanAngle) * 24)
  ctx.stroke()

  ctx.strokeStyle = '#f8f7f3'
  ctx.lineWidth = 15
  ctx.beginPath()
  ctx.moveTo(tipX + Math.cos(leanAngle) * 24, tipY + Math.sin(leanAngle) * 24)
  ctx.lineTo(endX, endY)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(endX, endY, 7.5, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = '#141311'
  ctx.lineWidth = 1.2
  ctx.stroke()

  const s1x = tipX + Math.cos(leanAngle) * (24 + (barrelLen - 24) * 0.28)
  const s1y = tipY + Math.sin(leanAngle) * (24 + (barrelLen - 24) * 0.28)
  const s2x = tipX + Math.cos(leanAngle) * (24 + (barrelLen - 24) * 0.56)
  const s2y = tipY + Math.sin(leanAngle) * (24 + (barrelLen - 24) * 0.56)
  ctx.strokeStyle = color
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(s1x, s1y)
  ctx.lineTo(s2x, s2y)
  ctx.stroke()

  ctx.restore()
}

function drawAllowedTurnArc(ctx: CanvasRenderingContext2D) {
  if (state.phase !== 'aiming' || isBotTurn.value) return
  const maxTurn = state.rules.maxTurnDeg
  if (maxTurn <= 0 || maxTurn >= 180) return

  const p = state.players[state.activePlayer]
  if (!p.alive) return
  const rad = (maxTurn * Math.PI) / 180
  const r = drag.active && drag.valid ? 48 : 36
  const rgb = playerRgb(p.id)

  ctx.save()
  ctx.fillStyle = `rgba(${rgb}, 0.055)`
  ctx.strokeStyle = `rgba(${rgb}, 0.28)`
  ctx.lineWidth = 1.4
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(p.pos.x, p.pos.y)
  ctx.arc(p.pos.x, p.pos.y, r, p.facing - rad, p.facing + rad)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawAimGuide(ctx: CanvasRenderingContext2D) {
  if (!drag.active || !drag.valid || state.phase !== 'aiming') return
  const player = state.players[state.activePlayer]
  const cfg = RANDOMNESS_PRESETS[state.rules.randomness]
  const verticalFactor = 1.4 - drag.power * 0.4
  const halfSpreadRad = ((cfg.angleSpreadDeg * Math.PI) / 180) * verticalFactor

  // Only show a short fading initial direction — never full slip distance
  const stubLen = 58 + drag.power * 28
  const endX = player.pos.x + Math.cos(drag.aimAngle) * stubLen
  const endY = player.pos.y + Math.sin(drag.aimAngle) * stubLen
  const rgb = playerRgb(state.activePlayer)

  ctx.save()
  const fanGrad = ctx.createRadialGradient(
    player.pos.x,
    player.pos.y,
    DOT_RADIUS,
    player.pos.x,
    player.pos.y,
    stubLen
  )
  fanGrad.addColorStop(0, `rgba(${rgb}, 0.16)`)
  fanGrad.addColorStop(0.65, `rgba(${rgb}, 0.08)`)
  fanGrad.addColorStop(1, `rgba(${rgb}, 0)`)

  ctx.fillStyle = fanGrad
  ctx.beginPath()
  ctx.moveTo(player.pos.x, player.pos.y)
  ctx.arc(
    player.pos.x,
    player.pos.y,
    stubLen,
    drag.aimAngle - halfSpreadRad,
    drag.aimAngle + halfSpreadRad
  )
  ctx.closePath()
  ctx.fill()

  const edgeLen = stubLen * 0.78
  const edgeGrad = ctx.createLinearGradient(
    player.pos.x,
    player.pos.y,
    player.pos.x + Math.cos(drag.aimAngle) * edgeLen,
    player.pos.y + Math.sin(drag.aimAngle) * edgeLen
  )
  edgeGrad.addColorStop(0, `rgba(${rgb}, 0.36)`)
  edgeGrad.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.strokeStyle = edgeGrad
  ctx.lineWidth = 1.4
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(player.pos.x, player.pos.y)
  ctx.lineTo(
    player.pos.x + Math.cos(drag.aimAngle - halfSpreadRad) * edgeLen,
    player.pos.y + Math.sin(drag.aimAngle - halfSpreadRad) * edgeLen
  )
  ctx.moveTo(player.pos.x, player.pos.y)
  ctx.lineTo(
    player.pos.x + Math.cos(drag.aimAngle + halfSpreadRad) * edgeLen,
    player.pos.y + Math.sin(drag.aimAngle + halfSpreadRad) * edgeLen
  )
  ctx.stroke()

  const lineGrad = ctx.createLinearGradient(player.pos.x, player.pos.y, endX, endY)
  lineGrad.addColorStop(0, `rgba(${rgb}, 0.78)`)
  lineGrad.addColorStop(0.65, `rgba(${rgb}, 0.35)`)
  lineGrad.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.strokeStyle = lineGrad
  ctx.lineWidth = 2.4
  ctx.setLineDash([6, 5])
  ctx.beginPath()
  ctx.moveTo(player.pos.x, player.pos.y)
  ctx.lineTo(endX, endY)
  ctx.stroke()
  ctx.restore()

  drawLeaningMarker(
    ctx,
    player.pos.x,
    player.pos.y,
    drag.aimAngle + Math.PI,
    drag.power,
    player.color,
    player.colorDark,
    false
  )
}

function drawEraserWipe(ctx: CanvasRenderingContext2D) {
  const t = wipeProgress.value
  if (t < 0) return

  const x = -140 + t * (BOARD_W + 280)
  ctx.save()

  const bandGrad = ctx.createLinearGradient(x - 160, 0, x, 0)
  bandGrad.addColorStop(0, 'rgba(252, 252, 250, 0)')
  bandGrad.addColorStop(0.5, 'rgba(252, 252, 250, 0.88)')
  bandGrad.addColorStop(1, 'rgba(252, 252, 250, 0.98)')
  ctx.fillStyle = bandGrad
  ctx.fillRect(x - 160, 0, 160, BOARD_H)

  ctx.translate(x, BOARD_H / 2)
  ctx.rotate(-0.08)
  ctx.fillStyle = 'rgba(20, 19, 17, 0.16)'
  ctx.fillRect(-34, -140, 82, 292)
  ctx.fillStyle = '#3b3732'
  ctx.fillRect(-40, -150, 74, 292)
  ctx.fillStyle = '#c84b31'
  ctx.fillRect(-40, -150, 26, 292)

  ctx.restore()
}

function render() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const targetW = Math.round(BOARD_W * dpr)
  const targetH = Math.round(BOARD_H * dpr)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }

  ctx.save()
  ctx.scale(dpr, dpr)

  if (state.shake > 0.01) {
    const mag = state.shake * 7
    ctx.translate((Math.random() - 0.5) * 2 * mag, (Math.random() - 0.5) * 2 * mag)
  }

  drawWhiteboardBackground(ctx)
  drawShrinkingZone(ctx)

  // Older (faded/safe) trails first, fresh (bold/lethal) trails on top (skip eliminated markers)
  const activeIds = getActivePlayerIds(state)
  for (const pid of activeIds) {
    const p = state.players[pid]
    if (!p.alive) continue
    p.strokes.forEach((stroke, idx) => {
      if (!isStrokeFresh(state, pid, idx)) {
        drawStroke(ctx, stroke, p.color, p.colorLight, false)
      }
    })
  }
  for (const pid of activeIds) {
    const p = state.players[pid]
    if (!p.alive) continue
    p.strokes.forEach((stroke, idx) => {
      if (isStrokeFresh(state, pid, idx)) {
        drawStroke(ctx, stroke, p.color, p.colorLight, true)
      }
    })
  }

  // Elimination markers
  for (const ev of state.eliminations) {
    drawEliminationMark(ctx, ev)
  }

  // Alive aeroplane dots
  for (const pid of activeIds) {
    drawAeroplaneDot(ctx, state.players[pid], state.activePlayer === pid)
  }

  drawAllowedTurnArc(ctx)

  if (state.phase === 'aiming' && !isBotTurn.value) {
    if (drag.active && drag.valid) {
      drawAimGuide(ctx)
    } else {
      const p = state.players[state.activePlayer]
      if (p.alive) {
        drawLeaningMarker(ctx, p.pos.x, p.pos.y, p.facing + Math.PI, 0.08, p.color, p.colorDark, false)
      }
    }
  } else if (state.phase === 'slipping' && state.activeSlip) {
    const p = state.players[state.activeSlip.player]
    const moveAngle = Math.atan2(state.activeSlip.vy, state.activeSlip.vx)
    drawLeaningMarker(ctx, p.pos.x, p.pos.y, moveAngle + Math.PI, 0.72, p.color, p.colorDark, true)
  }

  drawEraserWipe(ctx)
  ctx.restore()
}

function loop(ts: number) {
  if (!lastTs) lastTs = ts
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000))
  lastTs = ts

  const events = stepGame(state, dt)
  if (events.bounced && soundEnabled.value) playBounceSound()
  if (events.eliminated && soundEnabled.value) playCrashSound()
  if (events.shrunk && soundEnabled.value) playEraseSound()
  if (events.stopped || events.eliminated) maybeScheduleBot()

  render()
  rafId = requestAnimationFrame(loop)
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  rafId = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  clearBotTimer()
  window.removeEventListener('keydown', onKeyDown)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <component :is="props.embedded ? 'div' : 'main'" :id="props.embedded ? undefined : 'main-content'" class="ms-page" :class="{ 'is-embedded': props.embedded }">
    <div :class="props.embedded ? 'ms-embedded-wrap' : 'container ms-container'">
      <!-- Compact Header & Scoreboard (hidden when embedded in GameView hero) -->
      <header v-if="!props.embedded" class="ms-header">
        <div class="ms-title-block">
          <div class="ms-kicker">
            <router-link to="/" class="ms-back">← Portfolio</router-link>
            <span class="ms-badge">Prototype</span>
          </div>
          <h1 class="ms-title">Marker Slip</h1>
          <p class="ms-lead">
            {{ activePlayerIds.length }} planes, shrinking whiteboard, fresh trails only. Last marker standing wins.
          </p>
        </div>

        <div class="ms-scoreboard" aria-live="polite">
          <div
            v-for="pid in activePlayerIds"
            :key="pid"
            class="ms-score-side"
            :class="{
              active: state.activePlayer === pid && state.phase !== 'gameover',
              eliminated: !state.players[pid].alive
            }"
          >
            <span class="ms-dot" :style="{ background: state.players[pid].color }"></span>
            <span class="ms-score-label">{{ state.players[pid].label }}</span>
            <strong class="ms-score-num">{{ state.players[pid].score }}</strong>
          </div>
        </div>
      </header>

      <!-- Compact inline scoreboard shown when embedded in GameView hero -->
      <div v-else class="ms-embedded-scores" aria-live="polite">
        <div
          v-for="pid in activePlayerIds"
          :key="pid"
          class="ms-score-side"
          :class="{
            active: state.activePlayer === pid && state.phase !== 'gameover',
            eliminated: !state.players[pid].alive
          }"
        >
          <span class="ms-dot" :style="{ background: state.players[pid].color }"></span>
          <span class="ms-score-label">{{ state.players[pid].label }}</span>
          <strong class="ms-score-num">{{ state.players[pid].score }}</strong>
        </div>
      </div>

      <!-- Status Bar -->
      <div class="ms-status-bar">
        <div class="ms-turn-pill" :class="{ 'is-over': state.phase === 'gameover' }">
          <span
            class="ms-turn-dot"
            :style="{
              background:
                state.phase === 'gameover' && state.winner
                  ? state.players[state.winner].color
                  : state.players[state.activePlayer].color
            }"
          ></span>
          <span>{{ statusText }}</span>
          <span v-if="turnReadout !== null" class="ms-tilt-readout">{{ turnReadout }}</span>
          <span v-else class="ms-turn-meta">
            {{ aliveCount }}/{{ activePlayerIds.length }} alive · Zone {{ state.shrinkStage }}
          </span>
        </div>

        <span v-if="state.lastNotice && state.phase !== 'gameover'" class="ms-notice">
          {{ state.lastNotice }}
        </span>

        <div class="ms-quick-actions">
          <div class="ms-segmented" role="group" aria-label="Game mode">
            <button type="button" :class="{ active: state.rules.mode === '1v1-bot' }" @click="setMode('1v1-bot')">
              1v1 Bot
            </button>
            <button type="button" :class="{ active: state.rules.mode === '1p' }" @click="setMode('1p')">
              1v3 Bots
            </button>
          </div>
          <button
            type="button"
            class="ms-btn-sm"
            :aria-pressed="soundEnabled"
            @click="soundEnabled = !soundEnabled"
          >
            {{ soundEnabled ? 'Sound On' : 'Muted' }}
          </button>
          <button
            type="button"
            class="ms-btn-sm ms-fullscreen-btn"
            @click="toggleFullscreenPlay"
          >
            {{ isFullscreen ? 'Exit Full' : 'Play Landscape' }}
          </button>
        </div>
      </div>

      <!-- The Art-Class Whiteboard -->
      <section
        ref="playStageRef"
        class="ms-board-wrap"
        :class="{ 'is-fullscreen': isFullscreen }"
        aria-label="Whiteboard game area"
      >
        <div v-if="isFullscreen" class="ms-fs-bar">
          <div class="ms-fs-scores">
            <span
              v-for="pid in activePlayerIds"
              :key="pid"
              class="ms-fs-score"
              :class="{ active: state.activePlayer === pid, out: !state.players[pid].alive }"
            >
              <span class="ms-dot" :style="{ background: state.players[pid].color }"></span>
              {{ state.players[pid].score }}
            </span>
          </div>
          <span class="ms-fs-turn">{{ statusText }}</span>
          <div class="ms-fs-actions">
            <button type="button" class="ms-btn-sm" @click="triggerWipeReset(false)">Erase</button>
            <button type="button" class="ms-btn-sm" @click="toggleFullscreenPlay">Exit</button>
          </div>
        </div>
        <p class="ms-rotate-hint" aria-live="polite">
          Rotate your phone sideways for the best board view.
        </p>
        <div class="ms-frame">
          <span class="ms-corner ms-corner-tl" aria-hidden="true"></span>
          <span class="ms-corner ms-corner-tr" aria-hidden="true"></span>
          <span class="ms-corner ms-corner-bl" aria-hidden="true"></span>
          <span class="ms-corner ms-corner-br" aria-hidden="true"></span>

          <div class="ms-canvas-shell">
            <canvas
              ref="canvasRef"
              class="ms-canvas"
              :class="{
                'is-aiming': state.phase === 'aiming' && !isBotTurn,
                'is-dragging': drag.active
              }"
              @pointerdown="onPointerDown"
              @pointermove="onPointerMove"
              @pointerup="onPointerUp"
              @pointercancel="onPointerCancel"
            ></canvas>

            <!-- Round Over Overlay -->
            <transition name="ms-pop">
              <div v-if="state.phase === 'gameover'" class="ms-overlay">
                <div class="ms-overlay-card">
                  <div
                    class="ms-overlay-winner"
                    :style="{
                      color: state.winner ? state.players[state.winner].color : 'var(--ink)'
                    }"
                  >
                    {{ state.winner ? `${getPlayerName(state, state.winner)} Wins!` : 'Round Draw!' }}
                  </div>
                  <p class="ms-overlay-reason">{{ state.lastNotice }}</p>
                  <div class="ms-overlay-actions">
                    <button type="button" class="ms-btn-primary" @click="triggerWipeReset(false)">
                      Erase &amp; Play Again
                    </button>
                    <button type="button" class="ms-btn-sm" @click="triggerWipeReset(true)">
                      Reset Scores
                    </button>
                  </div>
                </div>
              </div>
            </transition>
          </div>

          <!-- Aluminum Marker Tray (4 colors + clickable eraser) -->
          <div class="ms-tray" aria-hidden="true">
            <div class="ms-tray-markers">
              <div
                v-for="pid in activePlayerIds"
                :key="pid"
                class="ms-tray-marker"
                :class="{
                  lifted: state.activePlayer === pid && state.phase !== 'gameover',
                  out: !state.players[pid].alive
                }"
              >
                <span class="ms-tm-cap" :style="{ background: state.players[pid].color }"></span>
                <span class="ms-tm-body"></span>
                <span class="ms-tm-plug" :style="{ background: state.players[pid].color }"></span>
              </div>
            </div>
            <button
              type="button"
              class="ms-eraser"
              title="Erase board (R)"
              @click="triggerWipeReset(false)"
            >
              <span class="ms-eraser-top"></span>
              <span class="ms-eraser-felt"></span>
            </button>
          </div>
        </div>
      </section>

      <!-- Rule Tuning Strip -->
      <section class="ms-rules" aria-label="Rule toggles">
        <p class="ms-hint">
          Drag back anywhere on the board to tilt and slip. Walls bounce, turns are capped at 90° forward, and only bright fresh trails eliminate you. Press <code>R</code> to erase.
        </p>
        <div class="ms-rule-controls">
          <div class="ms-rule-group">
            <span class="ms-rule-label">Zone</span>
            <div class="ms-segmented">
              <button
                type="button"
                :class="{ active: state.rules.shrinkEnabled }"
                @click="setShrinkEnabled(true)"
              >
                Shrinking
              </button>
              <button
                type="button"
                :class="{ active: !state.rules.shrinkEnabled }"
                @click="setShrinkEnabled(false)"
              >
                Static
              </button>
            </div>
          </div>

          <div class="ms-rule-group">
            <span class="ms-rule-label">Slip</span>
            <div class="ms-segmented">
              <button
                v-for="lvl in (['low', 'classic', 'wild'] as RandomnessLevel[])"
                :key="lvl"
                type="button"
                :class="{ active: state.rules.randomness === lvl }"
                @click="setRandomness(lvl)"
              >
                {{ RANDOMNESS_PRESETS[lvl].label }}
              </button>
            </div>
          </div>

          <div class="ms-rule-group">
            <span class="ms-rule-label">Live trails</span>
            <div class="ms-segmented">
              <button
                v-for="opt in ([1, 2, 3, 0] as number[])"
                :key="opt"
                type="button"
                :class="{ active: state.rules.liveTrailCount === opt }"
                @click="setLiveTrailCount(opt)"
              >
                {{ opt === 0 ? 'All' : opt }}
              </button>
            </div>
          </div>

          <button type="button" class="ms-btn-sm" @click="triggerWipeReset(false)">
            Erase Board
          </button>
        </div>
      </section>
    </div>
  </component>
</template>

<style scoped>
.ms-page {
  padding: 2.2rem 0 4rem;
}

.ms-page.is-embedded {
  padding: 0;
  margin-bottom: 1.5rem;
}

.ms-embedded-wrap {
  width: 100%;
}

.ms-embedded-scores {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
  background: var(--paper-surface);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 0.4rem 0.9rem;
  margin-bottom: 0.75rem;
  font-family: var(--font-display);
}

.ms-container {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 1.25rem;
}

.ms-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.25rem;
  margin-bottom: 1.15rem;
}

.ms-kicker {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
}

.ms-back {
  color: var(--ink-muted);
  text-decoration: none;
}

.ms-back:hover {
  color: var(--ink);
}

.ms-badge {
  background: var(--accent-soft);
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
  padding: 0.1rem 0.55rem;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ms-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.6vw, 2.55rem);
  line-height: 1.08;
  letter-spacing: -0.02em;
}

.ms-lead {
  margin: 0.35rem 0 0;
  font-size: 0.96rem;
  color: var(--ink-muted);
  max-width: 560px;
}

.ms-scoreboard {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
  background: var(--paper-surface);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 0.45rem 0.95rem;
  font-family: var(--font-display);
}

.ms-score-side {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  opacity: 0.62;
  transition: opacity 0.18s ease;
}

.ms-score-side.active {
  opacity: 1;
}

.ms-score-side.eliminated {
  opacity: 0.32;
  text-decoration: line-through;
}

.ms-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.ms-score-label {
  font-size: 0.82rem;
  font-weight: 600;
}

.ms-score-num {
  font-size: 1.18rem;
  line-height: 1;
}

/* Status & Mode bar */
.ms-status-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  margin-bottom: 0.85rem;
}

.ms-turn-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  background: var(--paper-surface);
  border: 1.5px solid var(--line-strong);
  font-size: 0.88rem;
  font-weight: 600;
}

.ms-turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.ms-turn-meta,
.ms-tilt-readout {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--ink-muted);
  padding-left: 0.45rem;
  border-left: 1px solid var(--line);
}

.ms-tilt-readout {
  color: var(--ink);
  font-weight: 600;
}

.ms-notice {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--accent);
  font-weight: 600;
}

.ms-quick-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.ms-segmented {
  display: inline-flex;
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--paper-surface);
}

.ms-segmented button {
  appearance: none;
  border: 0;
  border-right: 1px solid var(--line);
  background: transparent;
  color: var(--ink-soft);
  padding: 0.32rem 0.62rem;
  font-family: var(--font-body);
  font-size: 0.79rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.ms-segmented button:last-child {
  border-right: 0;
}

.ms-segmented button:hover {
  background: var(--paper-surface-2);
}

.ms-segmented button.active {
  background: var(--ink);
  color: var(--paper-surface);
}

.ms-btn-sm,
.ms-btn-primary {
  appearance: none;
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-sm);
  padding: 0.34rem 0.78rem;
  font-family: var(--font-body);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.ms-btn-sm {
  background: var(--paper-surface);
  color: var(--ink);
}

.ms-btn-sm:hover {
  background: var(--paper-surface-2);
}

.ms-btn-primary {
  background: var(--accent);
  color: var(--accent-ink);
  box-shadow: var(--shadow-sm);
}

.ms-btn-primary:hover {
  transform: translate(-1px, -1px);
  box-shadow: var(--shadow-md);
}

/* Realistic Aluminum Whiteboard Frame */
.ms-board-wrap {
  margin-bottom: 1rem;
}

.ms-board-wrap.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 999;
  margin: 0;
  padding: 0.55rem 0.75rem 0.75rem;
  background: var(--paper-base);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
}

.ms-board-wrap.is-fullscreen .ms-frame {
  width: min(100%, calc((100dvh - 108px) * 1000 / 620));
  max-height: calc(100dvh - 64px);
}

.ms-fs-bar {
  width: 100%;
  max-width: 1120px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  font-size: 0.82rem;
}

.ms-fs-scores {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  font-family: var(--font-display);
  font-weight: 700;
}

.ms-fs-score {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  opacity: 0.55;
}

.ms-fs-score.active {
  opacity: 1;
}

.ms-fs-score.out {
  opacity: 0.25;
  text-decoration: line-through;
}

.ms-fs-turn {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.ms-fs-actions {
  display: inline-flex;
  gap: 0.4rem;
}

.ms-rotate-hint {
  display: none;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--accent);
}

@media (max-width: 720px) and (orientation: portrait) {
  .ms-rotate-hint {
    display: block;
  }
}

.ms-fullscreen-btn {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}

.ms-frame {
  position: relative;
  padding: 16px 16px 0;
  border-radius: 14px;
  background: linear-gradient(155deg, #e7e8e4 0%, #c8cbc7 48%, #dfe1dc 100%);
  border: 2px solid #2b2c2a;
  box-shadow:
    0 12px 26px rgba(20, 19, 17, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.85),
    6px 6px 0 rgba(23, 22, 20, 0.9);
}

.ms-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  background: #353633;
  border-radius: 6px;
  z-index: 2;
  pointer-events: none;
}

.ms-corner-tl { top: -2px; left: -2px; border-bottom-right-radius: 10px; }
.ms-corner-tr { top: -2px; right: -2px; border-bottom-left-radius: 10px; }
.ms-corner-bl { bottom: -2px; left: -2px; border-top-right-radius: 10px; }
.ms-corner-br { bottom: -2px; right: -2px; border-top-left-radius: 10px; }

.ms-canvas-shell {
  position: relative;
  border-radius: 4px;
  overflow: hidden;
  border: 1.5px solid #8a8d88;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.14);
  background: #fcfcfa;
  aspect-ratio: 1000 / 620;
}

.ms-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
}

.ms-canvas.is-aiming {
  cursor: crosshair;
}

.ms-canvas.is-dragging {
  cursor: grabbing;
}

/* Marker Tray */
.ms-tray {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 24px 11px;
  margin-top: 2px;
  background: linear-gradient(180deg, #b8bbb6 0%, #d4d7d2 42%, #9da19c 100%);
  border-bottom-left-radius: 12px;
  border-bottom-right-radius: 12px;
}

.ms-tray-markers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.ms-tray-marker {
  display: inline-flex;
  align-items: center;
  transition: transform 0.25s var(--ease-spring), opacity 0.25s ease;
  filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.24));
}

.ms-tray-marker.lifted {
  opacity: 0.35;
  transform: translateY(-2px);
}

.ms-tray-marker.out {
  opacity: 0.18;
  filter: grayscale(0.8);
}

.ms-tm-cap {
  width: 20px;
  height: 12px;
  border-radius: 3px 1px 1px 3px;
}

.ms-tm-body {
  width: 52px;
  height: 11px;
  background: linear-gradient(180deg, #fff 0%, #e5e5e0 100%);
  border-top: 1px solid rgba(0, 0, 0, 0.14);
  border-bottom: 1px solid rgba(0, 0, 0, 0.2);
}

.ms-tm-plug {
  width: 8px;
  height: 11px;
  border-radius: 0 3px 3px 0;
}

.ms-eraser {
  appearance: none;
  border: 1.5px solid #232220;
  background: transparent;
  padding: 0;
  width: 72px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.25);
  transition: transform 0.14s ease;
}

.ms-eraser:hover {
  transform: translateY(-2px);
}

.ms-eraser-top {
  display: block;
  height: 10px;
  background: #c84b31;
}

.ms-eraser-felt {
  display: block;
  height: 7px;
  background: #2f2c28;
}

/* Game Over Overlay */
.ms-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(252, 252, 250, 0.38);
  backdrop-filter: blur(2px);
  pointer-events: auto;
}

.ms-overlay-card {
  text-align: center;
  background: var(--paper-surface);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: 1.25rem 1.75rem;
  min-width: 260px;
}

.ms-overlay-winner {
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 700;
  line-height: 1.15;
}

.ms-overlay-reason {
  margin: 0.35rem 0 1rem;
  font-size: 0.92rem;
  color: var(--ink-muted);
}

.ms-overlay-actions {
  display: flex;
  justify-content: center;
  gap: 0.55rem;
}

.ms-pop-enter-active,
.ms-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.22s var(--ease-spring);
}

.ms-pop-enter-from,
.ms-pop-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* Rule Tuning Strip */
.ms-rules {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding-top: 0.35rem;
}

.ms-hint {
  margin: 0;
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.ms-hint code {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  background: var(--paper-surface-2);
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 0.05rem 0.32rem;
  color: var(--ink);
}

.ms-rule-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.85rem;
}

.ms-rule-group {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.ms-rule-label {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
}

@media (max-width: 680px) {
  .ms-page {
    padding-top: 1.4rem;
  }

  .ms-frame {
    padding: 10px 10px 0;
  }

  .ms-tray {
    padding: 8px 14px 9px;
  }

  .ms-tm-body {
    width: 30px;
  }
}
</style>
