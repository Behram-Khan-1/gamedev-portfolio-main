export type PlayerId = 'blue' | 'red' | 'green' | 'purple'
export type GameMode = '1v1-bot' | '1p'
export type EdgeMode = 'crash' | 'bounce'
export type RandomnessLevel = 'low' | 'classic' | 'wild'
export type GamePhase = 'aiming' | 'slipping' | 'gameover'
export type CrashReason = 'opponent-trail' | 'opponent-dot' | 'own-trail' | 'wall' | 'zone'

export const PLAYER_ORDER: PlayerId[] = ['blue', 'red', 'green', 'purple']

export interface Vec2 {
  x: number
  y: number
}

export interface StrokePoint {
  x: number
  y: number
  w: number
}

export interface Stroke {
  player: PlayerId
  turn: number
  points: StrokePoint[]
  aimAngle: number
  slipAngle: number
}

export interface PlayerState {
  id: PlayerId
  label: string
  color: string
  colorLight: string
  colorDark: string
  pos: Vec2
  facing: number
  strokes: Stroke[]
  score: number
  alive: boolean
  eliminatedAt: Vec2 | null
  eliminatedBy: PlayerId | null
}

export interface ZoneRect {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

export interface GameRules {
  mode: GameMode
  edgeMode: EdgeMode
  selfTrailLethal: boolean
  randomness: RandomnessLevel
  /** How many most-recent strokes per player stay fresh/lethal (0 = all trails lethal) */
  liveTrailCount: number
  /** Maximum degrees a plane can turn per move (0 = free 360° turning; 90 = 180° in 2 turns) */
  maxTurnDeg: number
  /** Whether the whiteboard safe zone shrinks over time */
  shrinkEnabled: boolean
}

export interface EliminationEvent {
  x: number
  y: number
  loser: PlayerId
  by: PlayerId | null
  reason: CrashReason
  hitPoint?: Vec2
}

export interface ActiveSlip {
  player: PlayerId
  stroke: Stroke
  vx: number
  vy: number
  curveRate: number
  wobbleFreq: number
  wobblePhase: number
  wobbleAmp: number
  elapsed: number
  maxSpeed: number
  distanceTravelled: number
  bounces: number
}

export interface RandomnessConfig {
  label: string
  angleSpreadDeg: number
  curveSpread: number
  speedVariance: number
  wobbleAmp: number
}

export const BOARD_W = 1000
export const BOARD_H = 620
export const BOARD_MARGIN = 12
export const DOT_RADIUS = 9
export const BASE_STROKE_W = 5.4
export const COLLISION_THRESHOLD = 5.8

const MIN_ZONE_W = 240
const MIN_ZONE_H = 160
const SHRINK_STEP_X = 48
const SHRINK_STEP_Y = 30

export const RANDOMNESS_PRESETS: Record<RandomnessLevel, RandomnessConfig> = {
  low: {
    label: 'Low',
    angleSpreadDeg: 14,
    curveSpread: 0.9,
    speedVariance: 0.14,
    wobbleAmp: 0.3
  },
  classic: {
    label: 'Classic',
    angleSpreadDeg: 28,
    curveSpread: 1.85,
    speedVariance: 0.2,
    wobbleAmp: 0.55
  },
  wild: {
    label: 'Wild',
    angleSpreadDeg: 44,
    curveSpread: 2.8,
    speedVariance: 0.26,
    wobbleAmp: 0.85
  }
}

export interface GameState {
  phase: GamePhase
  turn: number
  activePlayer: PlayerId
  rules: GameRules
  players: Record<PlayerId, PlayerState>
  activeSlip: ActiveSlip | null
  /** Winning player when phase === 'gameover' */
  winner: PlayerId | null
  /** All eliminations in the current round (oldest first) */
  eliminations: EliminationEvent[]
  /** Latest elimination or victory message for toast feedback */
  lastNotice: string | null
  /** Current animated safe zone */
  zone: ZoneRect
  /** Target zone currently shrinking toward */
  targetZone: ZoneRect
  /** Next zone preview after the upcoming shrink */
  nextZone: ZoneRect
  /** Counts completed turns inside the current shrink cycle */
  cycleMoves: number
  /** How many times the zone has shrunk this round */
  shrinkStage: number
  /** Subtle screen shake intensity (0..1) */
  shake: number
  /** Timer for gentle pulses */
  pulseTime: number
  round: number
}

export interface SlipEvents {
  bounced?: boolean
  eliminated?: EliminationEvent
  roundOver?: boolean
  stopped?: boolean
  shrunk?: boolean
}

export function getActivePlayerIds(state: GameState): PlayerId[] {
  if (state.rules.mode === '1v1-bot') {
    return ['blue', 'red']
  }
  return PLAYER_ORDER
}

export function isBotPlayer(_state: GameState, id: PlayerId): boolean {
  return id !== 'blue'
}

export function getPlayerName(state: GameState, id: PlayerId): string {
  const base = state.players[id].label
  return isBotPlayer(state, id) ? `${base} (Bot)` : base
}

export function getAlivePlayers(state: GameState): PlayerId[] {
  return getActivePlayerIds(state).filter((id) => state.players[id].alive)
}

function fullZone(): ZoneRect {
  return {
    minX: BOARD_MARGIN,
    maxX: BOARD_W - BOARD_MARGIN,
    minY: BOARD_MARGIN,
    maxY: BOARD_H - BOARD_MARGIN
  }
}

function computeShrunkZone(current: ZoneRect): ZoneRect {
  const curW = current.maxX - current.minX
  const curH = current.maxY - current.minY
  const dx = Math.min(SHRINK_STEP_X, Math.max(0, (curW - MIN_ZONE_W) / 2))
  const dy = Math.min(SHRINK_STEP_Y, Math.max(0, (curH - MIN_ZONE_H) / 2))
  return {
    minX: current.minX + dx,
    maxX: current.maxX - dx,
    minY: current.minY + dy,
    maxY: current.maxY - dy
  }
}

function makePlayer(id: PlayerId): PlayerState {
  const configs: Record<
    PlayerId,
    { label: string; color: string; colorLight: string; colorDark: string; pos: Vec2; facing: number }
  > = {
    blue: {
      label: 'Blue',
      color: '#1d4ed8',
      colorLight: '#60a5fa',
      colorDark: '#1e3a8a',
      pos: { x: 118, y: 112 },
      facing: Math.atan2(BOARD_H / 2 - 112, BOARD_W / 2 - 118)
    },
    red: {
      label: 'Red',
      color: '#dc2626',
      colorLight: '#f87171',
      colorDark: '#991b1b',
      pos: { x: BOARD_W - 118, y: 112 },
      facing: Math.atan2(BOARD_H / 2 - 112, BOARD_W / 2 - (BOARD_W - 118))
    },
    green: {
      label: 'Green',
      color: '#15803d',
      colorLight: '#4ade80',
      colorDark: '#14532d',
      pos: { x: BOARD_W - 118, y: BOARD_H - 112 },
      facing: Math.atan2(BOARD_H / 2 - (BOARD_H - 112), BOARD_W / 2 - (BOARD_W - 118))
    },
    purple: {
      label: 'Purple',
      color: '#7e22ce',
      colorLight: '#c084fc',
      colorDark: '#581c87',
      pos: { x: 118, y: BOARD_H - 112 },
      facing: Math.atan2(BOARD_H / 2 - (BOARD_H - 112), BOARD_W / 2 - 118)
    }
  }
  const c = configs[id]
  return {
    id,
    label: c.label,
    color: c.color,
    colorLight: c.colorLight,
    colorDark: c.colorDark,
    pos: { ...c.pos },
    facing: c.facing,
    strokes: [],
    score: 0,
    alive: true,
    eliminatedAt: null,
    eliminatedBy: null
  }
}

export function createGameState(rules?: Partial<GameRules>): GameState {
  const z = fullZone()
  return {
    phase: 'aiming',
    turn: 1,
    activePlayer: 'blue',
    rules: {
      mode: rules?.mode ?? '1v1-bot',
      edgeMode: 'bounce',
      selfTrailLethal: false,
      randomness: rules?.randomness ?? 'wild',
      liveTrailCount: rules?.liveTrailCount ?? 2,
      maxTurnDeg: 90,
      shrinkEnabled: rules?.shrinkEnabled ?? true
    },
    players: {
      blue: makePlayer('blue'),
      red: makePlayer('red'),
      green: makePlayer('green'),
      purple: makePlayer('purple')
    },
    activeSlip: null,
    winner: null,
    eliminations: [],
    lastNotice: null,
    zone: { ...z },
    targetZone: { ...z },
    nextZone: computeShrunkZone(z),
    cycleMoves: 0,
    shrinkStage: 0,
    shake: 0,
    pulseTime: 0,
    round: 1
  }
}

export function resetRound(state: GameState) {
  const savedScores: Record<PlayerId, number> = {
    blue: state.players.blue.score,
    red: state.players.red.score,
    green: state.players.green.score,
    purple: state.players.purple.score
  }
  const activeIds = getActivePlayerIds(state)
  const isDuel = activeIds.length === 2

  for (const id of PLAYER_ORDER) {
    state.players[id] = makePlayer(id)
    state.players[id].score = savedScores[id]
    state.players[id].alive = activeIds.includes(id)
  }

  // Classic opposing-sides spawn for 1v1 duels
  if (isDuel) {
    const jitter = (Math.random() - 0.5) * 40
    state.players.blue.pos = { x: 170, y: BOARD_H / 2 + jitter }
    state.players.blue.facing = 0
    state.players.red.pos = { x: BOARD_W - 170, y: BOARD_H / 2 - jitter }
    state.players.red.facing = Math.PI
  }

  const z = fullZone()
  state.zone = { ...z }
  state.targetZone = { ...z }
  state.nextZone = computeShrunkZone(z)
  state.cycleMoves = 0
  state.shrinkStage = 0
  state.phase = 'aiming'
  state.turn = 1
  state.activePlayer = activeIds[(state.round - 1) % activeIds.length]
  state.activeSlip = null
  state.winner = null
  state.eliminations = []
  state.lastNotice = null
  state.shake = 0
}

export function resetScores(state: GameState) {
  for (const id of PLAYER_ORDER) {
    state.players[id].score = 0
  }
  state.round = 1
  resetRound(state)
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180
}

export function angleDiff(target: number, base: number): number {
  let d = (target - base) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

export function clampAimAngle(facing: number, aimAngle: number, maxTurnDeg: number): number {
  if (maxTurnDeg <= 0 || maxTurnDeg >= 180) return aimAngle
  const maxRad = degToRad(maxTurnDeg)
  const delta = angleDiff(aimAngle, facing)
  const clamped = Math.max(-maxRad, Math.min(maxRad, delta))
  return facing + clamped
}

function randCentered(): number {
  return Math.random() + Math.random() - 1
}

export function launchSlip(state: GameState, aimAngle: number, rawPower: number): boolean {
  if (state.phase !== 'aiming') return false
  const player = state.players[state.activePlayer]
  if (!player.alive) return false

  const cfg = RANDOMNESS_PRESETS[state.rules.randomness]
  const power = Math.max(0.04, Math.min(1, rawPower))
  const clampedAim = clampAimAngle(player.facing, aimAngle, state.rules.maxTurnDeg)

  const verticalFactor = 1.4 - power * 0.4
  const angleError = randCentered() * degToRad(cfg.angleSpreadDeg) * verticalFactor
  const slipAngle = clampedAim + angleError

  // Soft power curve: short drags make short hops, full drags stay controlled
  const curvedPower = Math.pow(power, 1.15)
  const baseSpeed = 140 + curvedPower * 640
  const speedMult = 1 + randCentered() * cfg.speedVariance
  const speed = Math.max(120, baseSpeed * speedMult)

  const curveRate = randCentered() * cfg.curveSpread * (0.85 + power * 0.6)
  const wobbleAmp = cfg.wobbleAmp * (0.7 + Math.random() * 0.85)

  const startX = player.pos.x
  const startY = player.pos.y

  const stroke: Stroke = {
    player: player.id,
    turn: state.turn,
    points: [{ x: startX, y: startY, w: BASE_STROKE_W * 1.12 }],
    aimAngle: clampedAim,
    slipAngle
  }
  player.strokes.push(stroke)

  state.activeSlip = {
    player: player.id,
    stroke,
    vx: Math.cos(slipAngle) * speed,
    vy: Math.sin(slipAngle) * speed,
    curveRate,
    wobbleFreq: 9 + Math.random() * 7,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleAmp,
    elapsed: 0,
    maxSpeed: speed,
    distanceTravelled: 0,
    bounces: 0
  }

  state.phase = 'slipping'
  return true
}

function distPointToSegSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax
  const aby = by - ay
  const lenSq = abx * abx + aby * aby
  if (lenSq < 1e-6) {
    const dx = px - ax
    const dy = py - ay
    return dx * dx + dy * dy
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq))
  const cx = ax + t * abx
  const cy = ay + t * aby
  const dx = px - cx
  const dy = py - cy
  return dx * dx + dy * dy
}

function orient(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const o1 = orient(ax, ay, bx, by, cx, cy)
  const o2 = orient(ax, ay, bx, by, dx, dy)
  const o3 = orient(cx, cy, dx, dy, ax, ay)
  const o4 = orient(cx, cy, dx, dy, bx, by)
  return o1 * o2 < 0 && o3 * o4 < 0
}

function segToSegDist(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): number {
  if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0
  const d1 = distPointToSegSq(ax, ay, cx, cy, dx, dy)
  const d2 = distPointToSegSq(bx, by, cx, cy, dx, dy)
  const d3 = distPointToSegSq(cx, cy, ax, ay, bx, by)
  const d4 = distPointToSegSq(dx, dy, ax, ay, bx, by)
  return Math.sqrt(Math.min(d1, d2, d3, d4))
}

/**
 * Whether a given stroke index on a player's trail list is still "fresh" (lethal to cross).
 * When liveTrailCount === 0, all trails stay lethal.
 */
export function isStrokeFresh(
  state: GameState,
  playerId: PlayerId,
  strokeIndex: number
): boolean {
  if (!state.players[playerId].alive) return false
  const limit = state.rules.liveTrailCount
  if (limit <= 0) return true
  const total = state.players[playerId].strokes.length
  return strokeIndex >= total - limit
}

function checkSegmentCollision(
  state: GameState,
  moverId: PlayerId,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  travelledSoFar: number
): { reason: CrashReason; by: PlayerId | null; hitPoint: Vec2 } | null {
  // 1. Check all other active alive players' aeroplane dots & fresh trails
  for (const oppId of getActivePlayerIds(state)) {
    if (oppId === moverId) continue
    const opp = state.players[oppId]
    if (!opp.alive) continue
    const dotDist = Math.sqrt(distPointToSegSq(opp.pos.x, opp.pos.y, ax, ay, bx, by))
    if (dotDist <= DOT_RADIUS + BASE_STROKE_W * 0.52) {
      return { reason: 'opponent-dot', by: oppId, hitPoint: { x: bx, y: by } }
    }

    for (let s = 0; s < opp.strokes.length; s++) {
      if (!isStrokeFresh(state, oppId, s)) continue
      const pts = opp.strokes[s].points
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1]
        const p1 = pts[i]
        if (segToSegDist(ax, ay, bx, by, p0.x, p0.y, p1.x, p1.y) <= COLLISION_THRESHOLD) {
          return {
            reason: 'opponent-trail',
            by: oppId,
            hitPoint: { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
          }
        }
      }
    }
  }

  // 2. Check own fresh trails if rule enabled
  if (state.rules.selfTrailLethal) {
    const me = state.players[moverId]
    const totalStrokes = me.strokes.length
    for (let s = 0; s < totalStrokes; s++) {
      if (s === totalStrokes - 1) continue
      if (!isStrokeFresh(state, moverId, s)) continue
      const isPrevStroke = s === totalStrokes - 2
      const pts = me.strokes[s].points
      const lastIdx = isPrevStroke && travelledSoFar < 28 ? Math.max(1, pts.length - 5) : pts.length
      for (let i = 1; i < lastIdx; i++) {
        const p0 = pts[i - 1]
        const p1 = pts[i]
        if (segToSegDist(ax, ay, bx, by, p0.x, p0.y, p1.x, p1.y) <= COLLISION_THRESHOLD * 0.92) {
          return {
            reason: 'own-trail',
            by: moverId,
            hitPoint: { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
          }
        }
      }
    }
  }

  return null
}

function advanceTurn(state: GameState, events: SlipEvents) {
  const alive = getAlivePlayers(state)

  if (alive.length <= 1) {
    state.phase = 'gameover'
    state.activeSlip = null
    if (alive.length === 1) {
      const winId = alive[0]
      state.winner = winId
      state.players[winId].score += 1
      state.lastNotice = `${getPlayerName(state, winId)} is the last plane standing!`
    } else {
      state.winner = null
      state.lastNotice = 'Everyone crashed!'
    }
    state.round += 1
    events.roundOver = true
    return
  }

  // Trigger shrinking zone after every full round of alive-player moves
  state.cycleMoves += 1
  if (state.rules.shrinkEnabled && state.cycleMoves >= alive.length) {
    state.cycleMoves = 0
    const next = computeShrunkZone(state.targetZone)
    const didShrink =
      next.minX > state.targetZone.minX + 1 || next.minY > state.targetZone.minY + 1
    if (didShrink) {
      state.targetZone = next
      state.nextZone = computeShrunkZone(next)
      state.shrinkStage += 1
      events.shrunk = true
      state.lastNotice = `Zone shrinking! (${state.shrinkStage})`
    }
  }

  // Pick next alive player in turn order
  const activeIds = getActivePlayerIds(state)
  const startIdx = activeIds.indexOf(state.activePlayer)
  for (let offset = 1; offset <= activeIds.length; offset++) {
    const candidate = activeIds[(Math.max(0, startIdx) + offset) % activeIds.length]
    if (state.players[candidate].alive) {
      state.activePlayer = candidate
      break
    }
  }
  state.turn += 1
  state.activeSlip = null
  state.phase = 'aiming'
}

function eliminatePlayer(
  state: GameState,
  loser: PlayerId,
  reason: CrashReason,
  by: PlayerId | null,
  hitPoint?: Vec2
): EliminationEvent {
  const p = state.players[loser]
  p.alive = false
  p.strokes = []
  p.eliminatedAt = { x: p.pos.x, y: p.pos.y }
  p.eliminatedBy = by
  const ev: EliminationEvent = {
    x: p.pos.x,
    y: p.pos.y,
    loser,
    by,
    reason,
    hitPoint
  }
  state.eliminations.push(ev)
  state.shake = 0.85
  state.lastNotice = describeElimination(ev, state)
  return ev
}

export function stepGame(state: GameState, dt: number): SlipEvents {
  const events: SlipEvents = {}
  state.pulseTime += dt
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 2.6)
  }

  // Smoothly animate shrinking eraser zone toward targetZone
  const lerp = 1 - Math.exp(-3.8 * dt)
  state.zone.minX += (state.targetZone.minX - state.zone.minX) * lerp
  state.zone.maxX += (state.targetZone.maxX - state.zone.maxX) * lerp
  state.zone.minY += (state.targetZone.minY - state.zone.minY) * lerp
  state.zone.maxY += (state.targetZone.maxY - state.zone.maxY) * lerp

  if (state.phase !== 'slipping' || !state.activeSlip) return events

  const slip = state.activeSlip
  const player = state.players[slip.player]
  const substeps = 4
  const h = dt / substeps

  for (let step = 0; step < substeps; step++) {
    slip.elapsed += h
    const prevX = player.pos.x
    const prevY = player.pos.y

    const speed = Math.hypot(slip.vx, slip.vy)
    const dir = Math.atan2(slip.vy, slip.vx)
    const wobble = Math.sin(slip.elapsed * slip.wobbleFreq + slip.wobblePhase) * slip.wobbleAmp
    const newDir = dir + (slip.curveRate + wobble) * h

    const drag = Math.exp(-3.3 * h)
    const newSpeed = speed * drag

    slip.vx = Math.cos(newDir) * newSpeed
    slip.vy = Math.sin(newDir) * newSpeed

    let nextX = prevX + slip.vx * h
    let nextY = prevY + slip.vy * h

    const z = state.zone
    const hitLeft = nextX <= z.minX
    const hitRight = nextX >= z.maxX
    const hitTop = nextY <= z.minY
    const hitBottom = nextY >= z.maxY

    if (hitLeft || hitRight || hitTop || hitBottom) {
      if (state.rules.edgeMode === 'crash') {
        nextX = Math.max(z.minX, Math.min(z.maxX, nextX))
        nextY = Math.max(z.minY, Math.min(z.maxY, nextY))
        slip.stroke.points.push({ x: nextX, y: nextY, w: BASE_STROKE_W * 1.15 })
        player.pos = { x: nextX, y: nextY }
        player.facing = newDir
        const isShrunk = state.shrinkStage > 0
        events.eliminated = eliminatePlayer(
          state,
          player.id,
          isShrunk ? 'zone' : 'wall',
          null
        )
        advanceTurn(state, events)
        return events
      } else {
        if (hitLeft) {
          nextX = z.minX
          slip.vx = Math.abs(slip.vx) * 0.78
        } else if (hitRight) {
          nextX = z.maxX
          slip.vx = -Math.abs(slip.vx) * 0.78
        }
        if (hitTop) {
          nextY = z.minY
          slip.vy = Math.abs(slip.vy) * 0.78
        } else if (hitBottom) {
          nextY = z.maxY
          slip.vy = -Math.abs(slip.vy) * 0.78
        }
        slip.curveRate *= -0.6
        slip.bounces += 1
        state.shake = Math.max(state.shake, 0.28)
        events.bounced = true
      }
    }

    const segLen = Math.hypot(nextX - prevX, nextY - prevY)
    slip.distanceTravelled += segLen

    const hit = checkSegmentCollision(
      state,
      player.id,
      prevX,
      prevY,
      nextX,
      nextY,
      slip.distanceTravelled
    )
    if (hit) {
      slip.stroke.points.push({ x: nextX, y: nextY, w: BASE_STROKE_W * 1.15 })
      player.pos = { x: nextX, y: nextY }
      player.facing = Math.atan2(nextY - prevY, nextX - prevX)
      events.eliminated = eliminatePlayer(
        state,
        player.id,
        hit.reason,
        hit.by,
        hit.hitPoint
      )
      advanceTurn(state, events)
      return events
    }

    player.pos = { x: nextX, y: nextY }
    if (segLen > 0.25) {
      player.facing = Math.atan2(nextY - prevY, nextX - prevX)
    }

    const lastPt = slip.stroke.points[slip.stroke.points.length - 1]
    if (Math.hypot(nextX - lastPt.x, nextY - lastPt.y) >= 4.2) {
      const speedNorm = Math.min(1, newSpeed / Math.max(1, slip.maxSpeed))
      const width = BASE_STROKE_W * (1.08 - speedNorm * 0.24)
      slip.stroke.points.push({ x: nextX, y: nextY, w: width })
    }

    if (newSpeed < 26 || slip.elapsed > 1.4) {
      slip.stroke.points.push({ x: nextX, y: nextY, w: BASE_STROKE_W * 1.18 })
      events.stopped = true
      advanceTurn(state, events)
      return events
    }
  }

  return events
}

/** Stronger Bot AI: 5-sample drift-aware rollouts, trail clearance, next-zone safety, and offensive pressure */
export function computeBotShot(state: GameState): { aimAngle: number; power: number } {
  const botId = state.activePlayer
  const bot = state.players[botId]
  const cfg = RANDOMNESS_PRESETS[state.rules.randomness]
  const z = state.targetZone
  const nz = state.nextZone
  const centerX = (z.minX + z.maxX) / 2
  const centerY = (z.minY + z.maxY) / 2
  const activeOpps = getActivePlayerIds(state).filter((id) => id !== botId && state.players[id].alive)

  const maxTurnDeg = state.rules.maxTurnDeg
  const isLimitedTurn = maxTurnDeg > 0 && maxTurnDeg < 180
  const maxTurnRad = degToRad(maxTurnDeg)
  const angleCandidates = isLimitedTurn ? 19 : 24
  const powerCandidates = [0.22, 0.44, 0.68, 0.92]
  const rollouts = [
    { angleMult: 0, curveMult: 0 },
    { angleMult: -0.45, curveMult: -0.35 },
    { angleMult: 0.45, curveMult: 0.35 },
    { angleMult: -0.82, curveMult: 0.45 },
    { angleMult: 0.82, curveMult: -0.45 }
  ]

  let bestScore = -Infinity
  let bestAim = bot.facing
  let bestPower = 0.44

  for (let i = 0; i < angleCandidates; i++) {
    const baseAngle = isLimitedTurn
      ? bot.facing - maxTurnRad + (i / (angleCandidates - 1)) * (maxTurnRad * 2)
      : (i / angleCandidates) * Math.PI * 2

    for (const power of powerCandidates) {
      let score = 0
      const curvedPower = Math.pow(power, 1.15)
      const launchSpeed = 140 + curvedPower * 640

      for (const sample of rollouts) {
        const testAngle = baseAngle + sample.angleMult * degToRad(cfg.angleSpreadDeg)
        const curveRate = sample.curveMult * cfg.curveSpread
        const steps = 18
        let cx = bot.pos.x
        let cy = bot.pos.y
        let vx = Math.cos(testAngle) * launchSpeed
        let vy = Math.sin(testAngle) * launchSpeed
        let survived = true
        let minOppDist = Infinity

        for (let k = 0; k < steps; k++) {
          const dt = 0.055
          const speed = Math.hypot(vx, vy)
          const dir = Math.atan2(vy, vx) + curveRate * dt
          const newSpeed = speed * Math.exp(-3.3 * dt)
          vx = Math.cos(dir) * newSpeed
          vy = Math.sin(dir) * newSpeed

          let nx = cx + vx * dt
          let ny = cy + vy * dt

          // Walls always bounce
          if (nx <= z.minX + 4) {
            nx = z.minX + 4
            vx = Math.abs(vx) * 0.78
          } else if (nx >= z.maxX - 4) {
            nx = z.maxX - 4
            vx = -Math.abs(vx) * 0.78
          }
          if (ny <= z.minY + 4) {
            ny = z.minY + 4
            vy = Math.abs(vy) * 0.78
          } else if (ny >= z.maxY - 4) {
            ny = z.maxY - 4
            vy = -Math.abs(vy) * 0.78
          }

          const hit = checkSegmentCollision(state, botId, cx, cy, nx, ny, k * 18)
          if (hit) {
            score -= 1200
            survived = false
            break
          }

          for (const oppId of activeOpps) {
            const d = Math.hypot(nx - state.players[oppId].pos.x, ny - state.players[oppId].pos.y)
            if (d < minOppDist) minOppDist = d
          }

          cx = nx
          cy = ny
        }

        if (survived) {
          score += 220

          // Prefer staying inside the upcoming shrunk zone
          const insideNext =
            cx > nz.minX + 14 && cx < nz.maxX - 14 && cy > nz.minY + 14 && cy < nz.maxY - 14
          if (insideNext) score += 65

          const wallClearance = Math.min(cx - z.minX, z.maxX - cx, cy - z.minY, z.maxY - cy)
          score += Math.min(110, wallClearance) * 0.55

          const distCenter = Math.hypot(cx - centerX, cy - centerY)
          score += Math.max(0, 320 - distCenter) * 0.25

          // Avoid parking right on top of a rival dot, while staying close enough to threaten them
          if (minOppDist < 55) score -= 110
          else if (minOppDist >= 90 && minOppDist <= 230) score += 35

          // Reward having an open forward cone for the next turn
          const endDir = Math.atan2(vy, vx)
          const aheadX = Math.max(z.minX, Math.min(z.maxX, cx + Math.cos(endDir) * 70))
          const aheadY = Math.max(z.minY, Math.min(z.maxY, cy + Math.sin(endDir) * 70))
          if (checkSegmentCollision(state, botId, cx, cy, aheadX, aheadY, 200)) {
            score -= 180
          }
        }
      }

      score += Math.random() * 10

      if (score > bestScore) {
        bestScore = score
        bestAim = baseAngle
        bestPower = power
      }
    }
  }

  return { aimAngle: bestAim, power: bestPower }
}

export function describeElimination(ev: EliminationEvent, state: GameState): string {
  const loser = getPlayerName(state, ev.loser)
  switch (ev.reason) {
    case 'opponent-trail':
      return ev.by
        ? `${loser} clipped ${getPlayerName(state, ev.by)}'s trail!`
        : `${loser} hit a trail!`
    case 'opponent-dot':
      return ev.by
        ? `${loser} slammed into ${getPlayerName(state, ev.by)}!`
        : `${loser} collided!`
    case 'own-trail':
      return `${loser} crossed their own trail!`
    case 'zone':
      return `${loser} got erased by the zone!`
    case 'wall':
      return `${loser} slid off the whiteboard!`
  }
}
