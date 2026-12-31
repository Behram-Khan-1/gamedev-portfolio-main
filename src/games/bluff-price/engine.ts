export type Role = 'shopkeeper' | 'customer'
export type PriceTag = 100 | 150 | 200 | 250
export type CustomerMove = 'bid' | 'inspect' | 'pass'

export type LogKind =
  | 'system'
  | 'header'
  | 'info'
  | 'good'
  | 'warn'
  | 'bad'
  | 'roll'
  | 'divider'
  | 'player'

export interface LogLine {
  id: number
  text: string
  kind: LogKind
}

export type ShopkeeperCardId =
  | 'wax_seal'
  | 'penalty_stamp'
  | 'hidden_fee'
  | 'auction_freeze'
  | 'double_or_nothing'

export type CustomerCardId =
  | 'negotiator'
  | 'side_hustle'
  | 'market_research'
  | 'sabotage'
  | 'heist'

export type CardId = ShopkeeperCardId | CustomerCardId

export interface CardDef {
  id: CardId
  name: string
  short: string
  owner: Role
  needsTarget?: 'customer' | 'other_customer'
  isSteal?: boolean
  isDiscount?: boolean
}

export const SHOPKEEPER_TARGET = 650
export const ITEM_VALUES = [50, 100, 150, 200, 250] as const
export const PRICE_TAGS: readonly PriceTag[] = [100, 150, 200, 250]
export const TOTAL_ROUNDS = 5
export const STARTING_CUSTOMER_CASH = 400
export const STARTING_INSPECT_TOKENS = 2
export const MIN_BID = 50
export const INSPECT_BOUNTY = 45
export const INSPECT_FINE = 45
export const INSPECT_BOUNTY_CAP = 90

export const SHOPKEEPER_CARDS: Record<ShopkeeperCardId, CardDef> = {
  wax_seal: {
    id: 'wax_seal',
    name: 'Wax Seal',
    short: "Blocks the first Inspector's check this round (no bounty or fine).",
    owner: 'shopkeeper'
  },
  penalty_stamp: {
    id: 'penalty_stamp',
    name: 'Penalty Stamp',
    short: 'Anyone who wrongly inspects a Fair item pays +Rs. 30 extra fine.',
    owner: 'shopkeeper'
  },
  hidden_fee: {
    id: 'hidden_fee',
    name: 'Hidden Fee',
    short: 'Winner pays +Rs. 35 extra to the Shopkeeper.',
    owner: 'shopkeeper'
  },
  auction_freeze: {
    id: 'auction_freeze',
    name: 'Auction Freeze',
    short: "Cancel 1 targeted customer's card this round.",
    owner: 'shopkeeper',
    needsTarget: 'customer'
  },
  double_or_nothing: {
    id: 'double_or_nothing',
    name: 'Double or Nothing',
    short: 'Winner pays +Rs. 40 extra & rolls d6: 4-6 = item True Value +Rs. 80.',
    owner: 'shopkeeper'
  }
}

export const CUSTOMER_CARDS: Record<CustomerCardId, CardDef> = {
  negotiator: {
    id: 'negotiator',
    name: 'Negotiator',
    short: 'If you win the auction, pay Rs. 50 less to Shopkeeper.',
    owner: 'customer',
    isDiscount: true
  },
  side_hustle: {
    id: 'side_hustle',
    name: 'Side Hustle',
    short: 'If you PASS this round, gain Rs. 80 from the Bank.',
    owner: 'customer'
  },
  market_research: {
    id: 'market_research',
    name: 'Market Research',
    short: "Gain Rs. 40 & peek at next round's True Value (R5: gain Rs. 60).",
    owner: 'customer'
  },
  sabotage: {
    id: 'sabotage',
    name: 'Sabotage',
    short: "Cancel 1 other customer's card this round.",
    owner: 'customer',
    needsTarget: 'other_customer'
  },
  heist: {
    id: 'heist',
    name: 'Heist',
    short: 'Target 1 customer. Roll d6: 4-6 steal Rs. 55; 1-3 pay them Rs. 25.',
    owner: 'customer',
    needsTarget: 'other_customer',
    isSteal: true
  }
}

export function getCard(id: CardId): CardDef {
  return (SHOPKEEPER_CARDS as Record<string, CardDef>)[id] ?? (CUSTOMER_CARDS as Record<string, CardDef>)[id]
}

export interface OwnedItem {
  round: number
  name: string
  trueValue: number
  paid: number
  doubled?: boolean
}

export interface CustomerState {
  id: number
  name: string
  isHuman: boolean
  cash: number
  inspectTokens: number
  items: OwnedItem[]
  hand: CustomerCardId[] // Starts with all 5 cards; play 1 per round (once each)
  peekedNextValue: number | null
}

export interface ShopkeeperState {
  isHuman: boolean
  cash: number
  hand: ShopkeeperCardId[] // Starts with all 5 cards; play 1 per round (once each)
}

export type Phase =
  | 'choose_role'
  | 'shop_tag'
  | 'player_card'
  | 'player_target'
  | 'player_move'
  | 'round_done'
  | 'game_over'

export interface RoundPlan {
  itemValue: number
  itemName: string
  isFake: boolean
  priceTag: PriceTag
  overpriced: boolean
  shopCard: ShopkeeperCardId
  shopTarget: number | null
  customerCards: Record<number, CustomerCardId>
  customerTargets: Record<number, number | null>
  customerMoves: Record<number, CustomerMove>
  customerBids: Record<number, number>
}

export interface ResolutionStep {
  phase: 'COUNTER' | 'INSPECT' | 'AUCTION' | 'EFFECT'
  badge: string
  tone: 'good' | 'bad' | 'warn' | 'info' | 'roll'
  detail: string
}

export interface RoundResolution {
  canceledBy: Record<number, string>
  sealedInspectors: number[]
  steps: ResolutionStep[]
  shopDelta: number
  customerDeltas: Record<number, number>
}

export interface RoundSummary {
  round: number
  itemName: string
  trueValue: number
  origValue: number
  isFake: boolean
  priceTag: PriceTag
  overpriced: boolean
  exposed: boolean
  winnerId: number | null
  finalPaid: number
  resolution: RoundResolution
}

export interface GameState {
  humanRole: Role
  round: number
  itemOrder: { name: string; value: number }[]
  shopkeeper: ShopkeeperState
  customers: CustomerState[]
  phase: Phase
  plan: RoundPlan
  pendingCard: CardId | null
  log: LogLine[]
  nextLogId: number
  lastSummary: RoundSummary | null
  history: RoundSummary[]
  finalResult: {
    winner: 'shopkeeper' | 'customer'
    winningCustomerId: number | null
    reason: string
  } | null
}

const ITEM_NAMES = [
  'Brass Astrolabe',
  'Velvet Cloak',
  'Gilded Compass',
  'Amber Lantern',
  'Ivory Chess Set'
]

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1
}

function clampCash(n: number): number {
  return Math.max(0, Math.round(n))
}

function pushLog(state: GameState, text: string, kind: LogKind = 'info') {
  state.log.push({ id: state.nextLogId++, text, kind })
}

export function customerNetWorth(c: CustomerState): number {
  return c.cash + c.items.reduce((sum, item) => sum + item.trueValue, 0)
}

export function customerProfit(c: CustomerState): number {
  return customerNetWorth(c) - STARTING_CUSTOMER_CASH
}

export function getRemainingValues(state: GameState): number[] {
  const pool: number[] = [...ITEM_VALUES]
  for (const h of state.history) {
    const idx = pool.indexOf(h.origValue)
    if (idx !== -1) pool.splice(idx, 1)
  }
  return pool
}

export function isOverpriced(tag: PriceTag, trueValue: number): boolean {
  return tag > trueValue
}

export function createInitialState(): GameState {
  return {
    humanRole: 'customer',
    round: 0,
    itemOrder: [],
    shopkeeper: { isHuman: false, cash: 0, hand: [] },
    customers: [],
    phase: 'choose_role',
    plan: {
      itemValue: 150,
      itemName: '',
      isFake: false,
      priceTag: 150,
      overpriced: false,
      shopCard: 'hidden_fee',
      shopTarget: null,
      customerCards: {},
      customerTargets: {},
      customerMoves: {},
      customerBids: {}
    },
    pendingCard: null,
    log: [],
    nextLogId: 1,
    lastSummary: null,
    history: [],
    finalResult: null
  }
}

export function startGame(state: GameState, role: Role): GameState {
  const names = shuffle([...ITEM_NAMES])
  const values = shuffle([...ITEM_VALUES])
  const itemOrder = values.map((value, idx) => ({ name: names[idx], value }))

  const allShop = Object.keys(SHOPKEEPER_CARDS) as ShopkeeperCardId[]
  const allCust = Object.keys(CUSTOMER_CARDS) as CustomerCardId[]
  const custNames = role === 'customer' ? ['YOU (C1)', 'Amina (AI)', 'Zain (AI)'] : ['Amina (AI)', 'Bilal (AI)', 'Zain (AI)']

  state.humanRole = role
  state.round = 0
  state.itemOrder = itemOrder
  state.shopkeeper = {
    isHuman: role === 'shopkeeper',
    cash: 0,
    hand: [...allShop]
  }
  state.customers = custNames.map((name, i) => ({
    id: i,
    name,
    isHuman: role === 'customer' && i === 0,
    cash: STARTING_CUSTOMER_CASH,
    inspectTokens: STARTING_INSPECT_TOKENS,
    items: [],
    hand: [...allCust],
    peekedNextValue: null
  }))
  state.log = []
  state.nextLogId = 1
  state.history = []
  state.lastSummary = null
  state.finalResult = null
  state.pendingCard = null

  pushLog(state, `NEW GAME — Fake vs. Treasure (5-Card Hands · ${role === 'shopkeeper' ? 'SHOPKEEPER' : 'CUSTOMER'})`, 'header')
  pushLog(state, 'Deck: 2 Fakes (Rs. 50, 100) + 3 Treasures (Rs. 150, 200, 250) = Rs. 750 total.', 'system')
  beginNextRound(state)
  return state
}

function consumeCard<T extends CardId>(hand: T[], card: T) {
  const idx = hand.indexOf(card)
  if (idx !== -1) hand.splice(idx, 1)
}

function pickLeaderCustomer(customers: CustomerState[], excludeId?: number): number {
  const pool = customers.filter((c) => c.id !== excludeId)
  pool.sort((a, b) => customerNetWorth(b) - customerNetWorth(a) || b.cash - a.cash)
  return pool[0]?.id ?? 0
}

function pickRichestCustomer(customers: CustomerState[], excludeId?: number): number {
  const pool = customers.filter((c) => c.id !== excludeId)
  pool.sort((a, b) => b.cash - a.cash || customerNetWorth(b) - customerNetWorth(a))
  return pool[0]?.id ?? 0
}

function aiPickPriceTag(stateOrValue: GameState | number, maybeValue?: number): PriceTag {
  // Support both internal calls with full GameState and simple numeric fallback
  if (typeof stateOrValue === 'number') {
    const v = stateOrValue
    if (v <= 100) return 150
    if (v === 150) return 150
    if (v === 200) return 200
    return 250
  }
  const state = stateOrValue
  const trueValue = maybeValue ?? state.plan.itemValue
  const maxCustomerCash = Math.max(...state.customers.map((c) => c.cash))
  const totalInspectTokens = state.customers.reduce((sum, c) => sum + c.inspectTokens, 0)
  const affordableTags = PRICE_TAGS.filter((t) => t <= maxCustomerCash)
  const fallbackTag: PriceTag = affordableTags.length > 0 ? affordableTags[affordableTags.length - 1] : 100

  // If nobody can inspect anymore, safely overprice up to what customers can afford!
  if (totalInspectTokens === 0) {
    if (trueValue <= 100) return (affordableTags.includes(200) ? 200 : affordableTags.includes(150) ? 150 : fallbackTag)
    const fairOrHigh = affordableTags.filter((t) => t >= trueValue)
    return fairOrHigh.length > 0 ? fairOrHigh[fairOrHigh.length - 1] : fallbackTag
  }

  // Late-game closeout: if a fair affordable tag locks in > Rs. 650, take the safe win!
  const cashNeeded = SHOPKEEPER_TARGET - state.shopkeeper.cash + 1
  if (state.round >= 4 && trueValue >= cashNeeded && affordableTags.includes(trueValue as PriceTag)) {
    return trueValue as PriceTag
  }

  // If Wax Seal is still in hand, we can be a little bolder on a Fake bluff
  const hasWaxSeal = state.shopkeeper.hand.includes('wax_seal')
  const r = Math.random()

  let chosen: PriceTag
  if (trueValue === 50) {
    chosen = hasWaxSeal && r < 0.65 ? 200 : r < 0.55 ? 150 : r < 0.82 ? 200 : 100
  } else if (trueValue === 100) {
    chosen = hasWaxSeal && r < 0.5 ? 200 : r < 0.45 ? 100 : r < 0.82 ? 150 : 200
  } else if (trueValue === 150) {
    chosen = r < 0.6 ? 150 : r < 0.88 ? 200 : 250
  } else if (trueValue === 200) {
    chosen = r < 0.68 ? 200 : r < 0.9 ? 250 : 150
  } else {
    chosen = r < 0.78 ? 250 : 200
  }

  // Never stamp a price nobody at the table can actually pay!
  if (chosen > maxCustomerCash) {
    chosen = fallbackTag
  }
  return chosen
}

function aiPickShopCard(state: GameState): { card: ShopkeeperCardId; target: number | null } {
  const hand = state.shopkeeper.hand
  const totalInspects = state.customers.reduce((sum, c) => sum + c.inspectTokens, 0)
  const buyersWhoCanAfford = state.customers.filter((c) => c.cash >= state.plan.priceTag)
  const likelySale = buyersWhoCanAfford.length > 0

  const scores = hand.map((card) => {
    let s = 1.0
    if (card === 'wax_seal') {
      // Save Wax Seal for overpriced bluffs while inspectors still have tokens!
      s = state.plan.overpriced && totalInspects > 0 ? 4.4 : 0.6
    } else if (card === 'penalty_stamp') {
      // Bait inspectors on high-priced Fair Treasures!
      s = !state.plan.overpriced && totalInspects > 0 && state.plan.priceTag >= 150 ? 4.2 : 0.9
    } else if (card === 'hidden_fee') {
      // Only play when someone can actually buy the item
      s = likelySale && !state.plan.overpriced ? 3.2 : likelySale ? 2.1 : 0.4
    } else if (card === 'double_or_nothing') {
      s = likelySale ? 2.8 + (state.plan.priceTag <= 200 ? 0.5 : 0) : 0.5
    } else if (card === 'auction_freeze') {
      // Strong against customers who still hold Negotiator or Inspector's License
      const highThreat = state.customers.some(
        (c) => c.hand.includes('negotiator') || c.hand.includes('side_hustle')
      )
      s = highThreat ? 3.0 : 1.7
    }
    return { card, s: s + Math.random() * 0.45 }
  })
  scores.sort((a, b) => b.s - a.s)
  const chosen = scores[0].card

  let target: number | null = null
  if (chosen === 'auction_freeze') {
    const candidates = [...state.customers]
    candidates.sort((a, b) => {
      const aScore =
        (!state.plan.overpriced && a.hand.includes('negotiator') && a.cash >= state.plan.priceTag ? 400 : 0) +
        (a.hand.includes('side_hustle') && a.cash < 200 ? 300 : 0) +
        customerNetWorth(a)
      const bScore =
        (!state.plan.overpriced && b.hand.includes('negotiator') && b.cash >= state.plan.priceTag ? 400 : 0) +
        (b.hand.includes('side_hustle') && b.cash < 200 ? 300 : 0) +
        customerNetWorth(b)
      return bScore - aScore
    })
    target = candidates[0]?.id ?? 0
  }
  return { card: chosen, target }
}

/**
 * Coordinated Customer AI: picks Move + Bid + Card TOGETHER so cards are never wasted!
 * (e.g., never plays Negotiator while passing, never plays Inspector's License while bidding)
 */
function aiPlanCustomerTurn(
  state: GameState,
  c: CustomerState
): { card: CustomerCardId; target: number | null; move: CustomerMove; bid: number } {
  const remaining = getRemainingValues(state)
  const tag = state.plan.priceTag
  const avgRem = remaining.reduce((a, b) => a + b, 0) / remaining.length
  const roundsLeft = TOTAL_ROUNDS - state.round + 1
  const canAffordTag = c.cash >= tag
  const canInspect = c.inspectTokens > 0
  const hasNeg = c.hand.includes('negotiator')
  const hasHustle = c.hand.includes('side_hustle')
  const hasRes = c.hand.includes('market_research')
  const hasSab = c.hand.includes('sabotage')
  const hasHeist = c.hand.includes('heist')
  void hasRes; void hasSab; void hasHeist

  const overpricedCount = remaining.filter((v) => tag > v).length
  const baseOverP = overpricedCount / remaining.length
  const histTotal = state.history.length
  const histOver = state.history.filter((h) => h.overpriced).length
  const histRate = histTotal === 0 ? 0.38 : histOver / histTotal
  // Exact Bayesian-ish blend: deck math + shopkeeper's reputation
  const overP = Math.min(0.95, Math.max(0.0, baseOverP * 0.65 + histRate * 0.35))
  const waxSealStillInShop = state.shopkeeper.hand.includes('wax_seal')

  // Helper to compute competitive bid (breaks ties against rivals with fewer items!)
  const computeSmartBid = (usingNegotiator: boolean): number => {
    const rivalsCanBuy = state.customers.filter((o) => o.id !== c.id && o.cash >= tag)
    const rivalWithFewerItems = rivalsCanBuy.some((o) => o.items.length < c.items.length)
    const effectiveEV = avgRem + (usingNegotiator ? 50 : 0)
    const maxWilling = Math.min(c.cash, Math.floor((effectiveEV + (c.items.length === 0 && roundsLeft <= 2 ? 40 : 15)) / 10) * 10)

    let bid = tag
    if (rivalWithFewerItems && bid + 10 <= maxWilling) {
      bid += 10 // Beat the tie-breaker!
    } else if (rivalsCanBuy.length > 0 && tag < avgRem - 20 && bid + 20 <= maxWilling && Math.random() < 0.5) {
      bid += Math.random() < 0.5 ? 10 : 20
    }
    return Math.min(c.cash, Math.max(tag, bid))
  }

  // 1. Decide MOVE first using exact peek knowledge if available
  let move: CustomerMove = 'pass'
  let bid = 0

  if (c.peekedNextValue !== null) {
    if (tag > c.peekedNextValue) {
      move = canInspect ? 'inspect' : 'pass'
    } else if (canAffordTag && (c.peekedNextValue >= tag || (hasNeg && c.peekedNextValue >= tag - 50))) {
      move = 'bid'
      const edge = c.peekedNextValue - tag + (hasNeg ? 50 : 0)
      const rivalCanBuy = state.customers.some((o) => o.id !== c.id && o.cash >= tag)
      bid = Math.min(c.cash, tag + (rivalCanBuy && edge >= 40 ? 20 : rivalCanBuy && edge >= 20 ? 10 : 0))
    }
  } else {
    const expectedProfitWithBid = avgRem - tag + (hasNeg ? 40 : 0)
    const inspectEV = overP * INSPECT_BOUNTY - (1 - overP) * INSPECT_FINE - (waxSealStillInShop ? 15 : 0)
    const mustBuyForEligibility = c.items.length === 0 && roundsLeft === 1 && canAffordTag
    const desperateToBuy = c.items.length === 0 && roundsLeft === 2 && canAffordTag

    if (
      canInspect &&
      !mustBuyForEligibility &&
      tag > 100 &&
      (inspectEV > 10 || (overP >= 0.45 && Math.random() < 0.58))
    ) {
      move = 'inspect'
    } else if (hasHustle && c.cash < 220 && !mustBuyForEligibility) {
      move = 'pass'
    } else if (canAffordTag && (mustBuyForEligibility || desperateToBuy || expectedProfitWithBid >= -15 || (tag <= avgRem && Math.random() < 0.72))) {
      move = 'bid'
      bid = computeSmartBid(hasNeg && expectedProfitWithBid < 25)
    } else {
      move = 'pass'
    }
  }

  // 2. Pick the BEST matching card for our chosen move!
  let chosen: CustomerCardId = c.hand[0]
  const pickIfHave = (id: CustomerCardId) => (c.hand.includes(id) ? id : null)

  if (move === 'pass' && pickIfHave('side_hustle')) {
    chosen = 'side_hustle'
  } else if (move === 'bid' && pickIfHave('negotiator') && (avgRem >= tag - 30 || roundsLeft <= 2)) {
    chosen = 'negotiator'
  } else if (move === 'pass' && pickIfHave('market_research') && roundsLeft > 1) {
    chosen = 'market_research'
  } else if (pickIfHave('market_research') && roundsLeft >= 3 && Math.random() < 0.65) {
    chosen = 'market_research'
  } else if (pickIfHave('heist') && c.cash < 200) {
    chosen = 'heist'
  } else if (pickIfHave('sabotage') && state.round >= 2) {
    chosen = 'sabotage'
  } else {
    // Avoid wasting Negotiator on non-bid or Side Hustle on non-pass
    const nonWasted = c.hand.filter((id) => {
      if (id === 'negotiator' && move !== 'bid') return false
      if (id === 'side_hustle' && move !== 'pass') return false
      return true
    })
    const pool = nonWasted.length > 0 ? nonWasted : c.hand
    chosen = pool[Math.floor(Math.random() * pool.length)]
  }

  // Re-evaluate bid if we actually locked Negotiator
  if (move === 'bid' && chosen === 'negotiator' && c.peekedNextValue === null) {
    bid = computeSmartBid(true)
  }

  consumeCard(c.hand, chosen)

  let target: number | null = null
  if (chosen === 'heist') {
    target = pickRichestCustomer(state.customers, c.id)
  } else if (chosen === 'sabotage') {
    target = pickLeaderCustomer(state.customers, c.id)
  }
  return { card: chosen, target, move, bid }
}

export function beginNextRound(state: GameState): GameState {
  state.round += 1
  state.pendingCard = null
  const item = state.itemOrder[state.round - 1]

  state.plan = {
    itemValue: item.value,
    itemName: item.name,
    isFake: item.value <= 100,
    priceTag: 150,
    overpriced: false,
    shopCard: state.shopkeeper.hand[0] ?? 'hidden_fee',
    shopTarget: null,
    customerCards: {},
    customerTargets: {},
    customerMoves: {},
    customerBids: {}
  }

  pushLog(state, '────────────────────────────────────────────────────────────', 'divider')
  pushLog(state, `ROUND ${state.round}/${TOTAL_ROUNDS}  ·  ${item.name}`, 'header')

  if (state.shopkeeper.isHuman) {
    state.phase = 'shop_tag'
    pushLog(
      state,
      `[SECRET] "${item.name}" is a ${item.value <= 100 ? 'FAKE' : 'TREASURE'} worth Rs. ${item.value}. Pick a Price Tag.`,
      'warn'
    )
  } else {
    const tag = aiPickPriceTag(state, item.value)
    state.plan.priceTag = tag
    state.plan.overpriced = isOverpriced(tag, item.value)
    pushLog(state, `Shopkeeper places "${item.name}" on the counter with tag: Rs. ${tag}`, 'info')
    state.phase = 'player_card'
  }
  return state
}

export function choosePriceTag(state: GameState, tag: PriceTag): GameState {
  if (state.phase !== 'shop_tag') return state
  state.plan.priceTag = tag
  state.plan.overpriced = isOverpriced(tag, state.plan.itemValue)
  pushLog(
    state,
    `Stamped Price Tag: Rs. ${tag} (${state.plan.overpriced ? 'OVERPRICED' : 'FAIR'})`,
    state.plan.overpriced ? 'warn' : 'good'
  )
  state.phase = 'player_card'
  return state
}

export function chooseCard(state: GameState, index: number): GameState {
  if (state.phase !== 'player_card') return state
  const hand = state.humanRole === 'shopkeeper' ? state.shopkeeper.hand : state.customers[0].hand
  const cardId = hand[index]
  if (!cardId) return state
  const def = getCard(cardId)

  pushLog(state, `Selected card face-down: ${def.name}`, 'system')

  if (def.needsTarget) {
    state.pendingCard = cardId
    state.phase = 'player_target'
    return state
  }
  return finalizeHumanCard(state, cardId, null)
}

export function chooseTarget(state: GameState, targetCustomerId: number): GameState {
  if (state.phase !== 'player_target' || !state.pendingCard) return state
  const cardId = state.pendingCard
  const target = state.customers.find((c) => c.id === targetCustomerId)
  if (!target) return state
  state.pendingCard = null
  pushLog(state, `Target locked: ${target.name}`, 'system')
  return finalizeHumanCard(state, cardId, targetCustomerId)
}

function finalizeHumanCard(state: GameState, cardId: CardId, targetId: number | null): GameState {
  if (state.humanRole === 'shopkeeper') {
    consumeCard(state.shopkeeper.hand, cardId as ShopkeeperCardId)
    state.plan.shopCard = cardId as ShopkeeperCardId
    state.plan.shopTarget = targetId
    for (const c of state.customers) {
      const turn = aiPlanCustomerTurn(state, c)
      state.plan.customerCards[c.id] = turn.card
      state.plan.customerTargets[c.id] = turn.target
      state.plan.customerMoves[c.id] = turn.move
      state.plan.customerBids[c.id] = turn.bid
    }
    return resolveRound(state)
  } else {
    consumeCard(state.customers[0].hand, cardId as CustomerCardId)
    state.plan.customerCards[0] = cardId as CustomerCardId
    state.plan.customerTargets[0] = targetId
    state.phase = 'player_move'
    return state
  }
}

export function submitHumanMove(state: GameState, move: CustomerMove, bid = 0): GameState {
  if (state.phase !== 'player_move') return state
  const me = state.customers[0]
  const tag = state.plan.priceTag

  let cleanMove: CustomerMove = move
  if (cleanMove === 'inspect' && me.inspectTokens <= 0) cleanMove = 'pass'
  if (cleanMove === 'bid' && me.cash < tag) cleanMove = 'pass'
  const cleanBid = cleanMove === 'bid' ? Math.min(me.cash, Math.max(tag, Math.round(bid))) : 0

  state.plan.customerMoves[0] = cleanMove
  state.plan.customerBids[0] = cleanBid

  const shopPick = aiPickShopCard(state)
  state.plan.shopCard = shopPick.card
  state.plan.shopTarget = shopPick.target

  for (const c of state.customers) {
    if (c.isHuman) continue
    const turn = aiPlanCustomerTurn(state, c)
    state.plan.customerCards[c.id] = turn.card
    state.plan.customerTargets[c.id] = turn.target
    state.plan.customerMoves[c.id] = turn.move
    state.plan.customerBids[c.id] = turn.bid
  }
  return resolveRound(state)
}

function transferToShop(state: GameState, from: CustomerState, amount: number): number {
  const actual = Math.min(from.cash, Math.max(0, Math.round(amount)))
  from.cash -= actual
  state.shopkeeper.cash += actual
  return actual
}

function transferBetween(from: CustomerState, to: CustomerState, amount: number): number {
  const actual = Math.min(from.cash, Math.max(0, Math.round(amount)))
  from.cash -= actual
  to.cash += actual
  return actual
}

function resolveRound(state: GameState): GameState {
  const plan = state.plan
  const shop = state.shopkeeper
  const customers = state.customers
  const shopCard = plan.shopCard

  pushLog(state, '» REVEAL ALL CARDS & MOVES', 'header')
  pushLog(state, `  Shopkeeper: ${SHOPKEEPER_CARDS[shopCard].name}  |  Tag: Rs. ${plan.priceTag}`, 'info')
  for (const c of customers) {
    const cid = plan.customerCards[c.id]
    const mv =
      plan.customerMoves[c.id] === 'inspect'
        ? 'INSPECT'
        : plan.customerMoves[c.id] === 'pass'
          ? 'PASS'
          : `BID Rs. ${plan.customerBids[c.id]}`
    pushLog(state, `  ${c.name}: ${CUSTOMER_CARDS[cid].name}  |  ${mv}`, 'info')
  }

  for (const c of customers) {
    if (plan.customerMoves[c.id] === 'inspect' && c.inspectTokens > 0) {
      c.inspectTokens -= 1
    }
  }

  const startShopCash = shop.cash
  const startCustCash: Record<number, number> = {}
  for (const c of customers) startCustCash[c.id] = c.cash

  const canceledBy: Record<number, string> = {}
  const sealedInspectors: number[] = []
  const steps: ResolutionStep[] = []

  // 1. COUNTERS
  const canceled = new Set<number>()
  if (shopCard === 'auction_freeze' && plan.shopTarget !== null) {
    canceled.add(plan.shopTarget)
    canceledBy[plan.shopTarget] = 'Auction Freeze'
    steps.push({
      phase: 'COUNTER',
      badge: 'AUCTION FREEZE',
      tone: 'warn',
      detail: `Canceled ${customers[plan.shopTarget].name}'s card`
    })
  }
  const sabotageHits: { actor: number; target: number }[] = []
  for (const c of customers) {
    if (canceled.has(c.id)) continue
    if (plan.customerCards[c.id] === 'sabotage' && plan.customerTargets[c.id] !== null) {
      sabotageHits.push({ actor: c.id, target: plan.customerTargets[c.id]! })
    }
  }
  for (const hit of sabotageHits) {
    canceled.add(hit.target)
    canceledBy[hit.target] = `${customers[hit.actor].name}'s Sabotage`
    steps.push({
      phase: 'COUNTER',
      badge: 'SABOTAGE',
      tone: 'warn',
      detail: `${customers[hit.actor].name} canceled ${customers[hit.target].name}'s card`
    })
  }

  for (const c of customers) c.peekedNextValue = null

  // 2. TRUE VALUE REVEAL & INSPECT RESOLUTION
  let inspectors = customers.filter((c) => plan.customerMoves[c.id] === 'inspect')
  if (shopCard === 'wax_seal' && inspectors.length > 0) {
    const blocked = inspectors[0]
    sealedInspectors.push(blocked.id)
    inspectors = inspectors.slice(1)
    steps.push({
      phase: 'COUNTER',
      badge: 'WAX SEAL',
      tone: 'warn',
      detail: `Blocked ${blocked.name}'s Inspect check`
    })
  }

  let exposed = false
  if (inspectors.length > 0) {
    if (plan.overpriced) {
      exposed = true
      let totalBounty = 0
      for (const ins of inspectors) {
        const capLeft = Math.max(0, INSPECT_BOUNTY_CAP - totalBounty)
        const bounty = Math.min(INSPECT_BOUNTY, capLeft)
        const fromShop = Math.min(shop.cash, bounty)
        const fromBank = bounty - fromShop
        shop.cash -= fromShop
        ins.cash += bounty
        totalBounty += bounty
        const srcNote = fromBank > 0 ? ` (Rs. ${fromShop} Shop + Rs. ${fromBank} Bank)` : ' from Shop'
        steps.push({
          phase: 'INSPECT',
          badge: 'EXPOSED!',
          tone: 'good',
          detail: `${ins.name} caught the overprice → +Rs. ${bounty}${srcNote}`
        })
      }
    } else {
      const extra = shopCard === 'penalty_stamp' ? 30 : 0
      for (const ins of inspectors) {
        const fine = transferToShop(state, ins, INSPECT_FINE + extra)
        steps.push({
          phase: 'INSPECT',
          badge: 'FALSE ALARM',
          tone: 'bad',
          detail: `${ins.name} inspected a Fair item → −Rs. ${fine} to Shop${extra > 0 ? ' (Penalty Stamp)' : ''}`
        })
      }
    }
  }

  // 3. AUCTION WINNER (Must bid >= Price Tag)
  const bidders = customers.filter((c) => plan.customerMoves[c.id] === 'bid' && (plan.customerBids[c.id] ?? 0) >= plan.priceTag)
  let winner: CustomerState | null = null
  let winningBid = 0
  let finalPaid = 0
  let itemTrueValue = plan.itemValue
  let itemDoubled = false

  if (bidders.length === 0) {
    steps.push({
      phase: 'AUCTION',
      badge: 'UNSOLD',
      tone: 'warn',
      detail: `Nobody met the Rs. ${plan.priceTag} Price Tag`
    })
  } else {
    const highest = Math.max(...bidders.map((c) => plan.customerBids[c.id]))
    const tied = bidders.filter((c) => plan.customerBids[c.id] === highest)
    tied.sort((a, b) => a.items.length - b.items.length)
    winner = tied[0]
    winningBid = highest

    if (tied.length > 1) {
      const tiedNames = tied.map((t) => `${t.name} (${t.items.length} items)`).join(' vs ')
      steps.push({
        phase: 'AUCTION',
        badge: 'TIE-BREAK',
        tone: 'warn',
        detail: `Tied at Rs. ${highest} (${tiedNames}) → ${winner.name} wins (fewer items)`
      })
    }

    let discount = 0
    if (exposed) {
      discount += 40
      steps.push({
        phase: 'AUCTION',
        badge: 'EXPOSED −40',
        tone: 'good',
        detail: 'Winning bid discounted Rs. 40 because item was exposed'
      })
    }
    if (plan.customerCards[winner.id] === 'negotiator' && !canceled.has(winner.id)) {
      discount += 50
      steps.push({
        phase: 'AUCTION',
        badge: 'NEGOTIATOR',
        tone: 'good',
        detail: `${winner.name} paid Rs. 50 less`
      })
    }

    const baseCost = discount > 0 ? Math.max(20, winningBid - discount) : winningBid
    let extraFees = 0
    if (shopCard === 'hidden_fee') {
      extraFees += 35
      steps.push({
        phase: 'AUCTION',
        badge: 'HIDDEN FEE',
        tone: 'bad',
        detail: `${winner.name} charged +Rs. 35 extra`
      })
    }
    if (shopCard === 'double_or_nothing') {
      extraFees += 40
      const roll = rollD6()
      if (roll >= 4) {
        itemTrueValue += 80
        itemDoubled = true
        steps.push({
          phase: 'AUCTION',
          badge: `DOUBLE d6=${roll}`,
          tone: 'roll',
          detail: `+Rs. 40 fee · Item value boosted +Rs. 80 (now Rs. ${itemTrueValue})`
        })
      } else {
        steps.push({
          phase: 'AUCTION',
          badge: `DOUBLE d6=${roll}`,
          tone: 'roll',
          detail: '+Rs. 40 fee · Value unchanged'
        })
      }
    }

    finalPaid = transferToShop(state, winner, baseCost + extraFees)
    winner.items.push({
      round: state.round,
      name: plan.itemName,
      trueValue: itemTrueValue,
      paid: finalPaid,
      doubled: itemDoubled
    })
    const diff = itemTrueValue - finalPaid
    steps.push({
      phase: 'AUCTION',
      badge: 'SOLD',
      tone: diff >= 0 ? 'good' : 'warn',
      detail: `${winner.name} won "${plan.itemName}" for Rs. ${finalPaid} (${diff >= 0 ? `+Rs. ${diff} value` : `−Rs. ${Math.abs(diff)} overpaid`})`
    })
  }

  // 4. POST-AUCTION CUSTOMER CARDS
  for (const c of customers) {
    if (canceled.has(c.id)) continue
    const card = plan.customerCards[c.id]
    if (card === 'side_hustle') {
      if (plan.customerMoves[c.id] === 'pass') {
        c.cash += 80
        steps.push({
          phase: 'EFFECT',
          badge: 'SIDE HUSTLE',
          tone: 'good',
          detail: `${c.name} passed → +Rs. 80 from Bank`
        })
      } else {
        steps.push({
          phase: 'EFFECT',
          badge: 'SIDE HUSTLE',
          tone: 'info',
          detail: `${c.name} didn't pass — no cash earned`
        })
      }
    } else if (card === 'market_research') {
      const gain = state.round >= TOTAL_ROUNDS ? 60 : 40
      c.cash += gain
      if (state.round < TOTAL_ROUNDS) {
        c.peekedNextValue = state.itemOrder[state.round].value
        steps.push({
          phase: 'EFFECT',
          badge: 'RESEARCH',
          tone: 'good',
          detail: `${c.name} +Rs. ${gain} & peeked next item`
        })
      } else {
        steps.push({
          phase: 'EFFECT',
          badge: 'RESEARCH',
          tone: 'good',
          detail: `${c.name} +Rs. ${gain}`
        })
      }
    } else if (card === 'heist' && plan.customerTargets[c.id] !== null) {
      const target = customers[plan.customerTargets[c.id]!]
      const roll = rollD6()
      if (roll >= 4) {
        const amt = transferBetween(target, c, 55)
        steps.push({
          phase: 'EFFECT',
          badge: `HEIST d6=${roll}`,
          tone: 'roll',
          detail: `${c.name} stole Rs. ${amt} from ${target.name}!`
        })
      } else {
        const amt = transferBetween(c, target, 25)
        steps.push({
          phase: 'EFFECT',
          badge: `HEIST d6=${roll}`,
          tone: 'roll',
          detail: `${c.name} caught → paid Rs. ${amt} to ${target.name}`
        })
      }
    }
  }

  shop.cash = clampCash(shop.cash)
  for (const c of customers) c.cash = clampCash(c.cash)

  const customerDeltas: Record<number, number> = {}
  for (const c of customers) customerDeltas[c.id] = c.cash - startCustCash[c.id]

  const summary: RoundSummary = {
    round: state.round,
    itemName: plan.itemName,
    trueValue: itemTrueValue,
    origValue: plan.itemValue,
    isFake: plan.isFake,
    priceTag: plan.priceTag,
    overpriced: plan.overpriced,
    exposed,
    winnerId: winner ? winner.id : null,
    finalPaid,
    resolution: {
      canceledBy,
      sealedInspectors,
      steps,
      shopDelta: shop.cash - startShopCash,
      customerDeltas
    }
  }
  state.lastSummary = summary
  state.history.push(summary)

  for (const st of steps) {
    pushLog(state, `  [${st.badge}] ${st.detail}`, st.tone)
  }

  if (state.round >= TOTAL_ROUNDS) {
    finishGame(state)
  } else {
    state.phase = 'round_done'
  }
  return state
}

function finishGame(state: GameState) {
  state.phase = 'game_over'
  const shopCash = state.shopkeeper.cash
  const eligible = state.customers.filter((c) => c.items.length >= 1)
  eligible.sort((a, b) => customerNetWorth(b) - customerNetWorth(a) || b.cash - a.cash)

  if (shopCash > SHOPKEEPER_TARGET) {
    state.finalResult = {
      winner: 'shopkeeper',
      winningCustomerId: null,
      reason: `Shopkeeper earned Rs. ${shopCash} (> Rs. ${SHOPKEEPER_TARGET}). All customers lose!`
    }
  } else if (eligible.length > 0) {
    const champ = eligible[0]
    state.finalResult = {
      winner: 'customer',
      winningCustomerId: champ.id,
      reason: `Shopkeeper held to Rs. ${shopCash}. ${champ.name} wins with Rs. ${customerNetWorth(champ)} Net Worth!`
    }
  } else {
    state.finalResult = {
      winner: 'customer',
      winningCustomerId: null,
      reason: `Shopkeeper sold 0 items and earned Rs. ${shopCash}. Customers shut the shop down!`
    }
  }
}
