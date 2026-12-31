<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  createInitialState,
  startGame,
  beginNextRound,
  choosePriceTag,
  chooseCard,
  chooseTarget,
  submitHumanMove,
  customerNetWorth,
  customerProfit,
  getCard,
  getRemainingValues,
  SHOPKEEPER_CARDS,
  CUSTOMER_CARDS,
  SHOPKEEPER_TARGET,
  TOTAL_ROUNDS,
  MIN_BID,
  ITEM_VALUES,
  PRICE_TAGS,
  INSPECT_BOUNTY,
  INSPECT_FINE,
  type GameState,
  type Role,
  type PriceTag,
  type CardId,
  type CardDef
} from '@/games/bluff-price/engine'
import CardArt from '@/games/bluff-price/CardArt.vue'

const allShopCards = Object.values(SHOPKEEPER_CARDS)
const allCustomerCards = Object.values(CUSTOMER_CARDS)

const state = ref<GameState>(createInitialState())
const customBid = ref<number>(120)
const showLog = ref(false)

const isRevealed = computed(() => state.value.phase === 'round_done' || state.value.phase === 'game_over')

const currentHand = computed(() => {
  if (state.value.phase !== 'player_card') return []
  const ids =
    state.value.humanRole === 'shopkeeper'
      ? state.value.shopkeeper.hand
      : state.value.customers[0]?.hand ?? []
  return ids.map((id) => getCard(id))
})

const eligibleTargets = computed(() => {
  if (state.value.phase !== 'player_target' || !state.value.pendingCard) return []
  const def = getCard(state.value.pendingCard)
  return state.value.customers.filter((c) => (def.needsTarget === 'other_customer' ? c.id !== 0 : true))
})

const humanCustomer = computed(() => state.value.customers[0] ?? null)

const shopProgressPct = computed(() =>
  Math.min(100, Math.round((state.value.shopkeeper.cash / SHOPKEEPER_TARGET) * 100))
)

const remainingPool = computed(() => getRemainingValues(state.value))

const resolution = computed(() => state.value.lastSummary?.resolution ?? null)

function canceledReason(customerId: number): string | null {
  return resolution.value?.canceledBy[customerId] ?? null
}

function isSealed(customerId: number): boolean {
  return resolution.value?.sealedInspectors.includes(customerId) ?? false
}

function fmtDelta(n: number | undefined): string {
  if (!n) return ''
  return n > 0 ? `+Rs. ${n}` : `−Rs. ${Math.abs(n)}`
}

function cardCategory(def: CardDef): { label: string; tone: string; glyph: string } {
  if (def.id === 'auction_freeze' || def.id === 'sabotage' || def.id === 'wax_seal') {
    return { label: 'COUNTER', tone: 'counter', glyph: '✖' }
  }
  if (def.isSteal) {
    return { label: 'STEAL · d6', tone: 'steal', glyph: '◆' }
  }
  if (def.isDiscount) {
    return { label: 'DISCOUNT', tone: 'discount', glyph: '↓' }
  }
  if (def.id === 'market_research' || def.id === 'side_hustle') {
    return { label: 'CASH / INFO', tone: 'cash', glyph: '+' }
  }
  if (def.id === 'double_or_nothing') {
    return { label: 'GAMBLE · d6', tone: 'gamble', glyph: '⚄' }
  }
  return { label: 'TRAP / FEE', tone: 'fee', glyph: '▲' }
}

function getCardName(id: CardId | undefined): string {
  return id ? getCard(id).name : '—'
}

function getCardTone(id: CardId | undefined): string {
  return id ? cardCategory(getCard(id)).tone : 'fee'
}

function handleStart(role: Role) {
  startGame(state.value, role)
  customBid.value = 120
}

function handleNextRound() {
  if (state.value.phase === 'round_done') {
    beginNextRound(state.value)
    if (humanCustomer.value) {
      customBid.value = Math.min(humanCustomer.value.cash, Math.max(state.value.plan.priceTag, state.value.plan.priceTag))
    }
  }
}

function handleTag(tag: PriceTag) {
  choosePriceTag(state.value, tag)
}

function handleInspect() {
  submitHumanMove(state.value, 'inspect', 0)
}

function handlePass() {
  submitHumanMove(state.value, 'pass', 0)
}

function handleBid(amount: number) {
  submitHumanMove(state.value, 'bid', amount)
}

function handleCustomBid() {
  if (!humanCustomer.value) return
  const val = Number(customBid.value)
  const tag = state.value.plan.priceTag
  if (!Number.isFinite(val) || val < tag || humanCustomer.value.cash < tag) return
  submitHumanMove(state.value, 'bid', Math.min(humanCustomer.value.cash, Math.round(val)))
}

function resetToMenu() {
  state.value = createInitialState()
  showLog.value = false
}

function quickBidPresets(tag: number, maxCash: number): number[] {
  if (maxCash < tag) return []
  const candidates = [tag, tag + 10, tag + 20, tag + 50]
  return Array.from(new Set(candidates.map((n) => Math.round(n / 10) * 10)))
    .filter((n) => n >= tag && n <= maxCash)
    .sort((a, b) => a - b)
    .slice(0, 4)
}

function winnerName(winnerId: number | null): string {
  if (winnerId === null) return 'Unsold'
  return state.value.customers.find((c) => c.id === winnerId)?.name ?? 'Unknown'
}
</script>

<template>
  <main class="bt-page">
    <div class="container bt-container">
      <header class="bt-header">
        <div>
          <span class="bt-eyebrow">FAKE VS. TREASURE · 4 PLAYERS · 5 ROUNDS</span>
          <h1 class="bt-title">Bluff Price</h1>
        </div>
        <div class="bt-header-actions">
          <button
            v-if="state.phase !== 'choose_role'"
            type="button"
            class="bt-btn-small"
            @click="showLog = !showLog"
          >
            {{ showLog ? 'Hide Log' : 'Show Log' }}
          </button>
          <button
            v-if="state.phase !== 'choose_role'"
            type="button"
            class="bt-btn-small"
            @click="handleStart(state.humanRole)"
          >
            Restart
          </button>
          <button
            v-if="state.phase !== 'choose_role'"
            type="button"
            class="bt-btn-small"
            @click="resetToMenu"
          >
            Switch Role
          </button>
          <router-link to="/" class="bt-btn-small">← Portfolio</router-link>
        </div>
      </header>

      <!-- LOBBY -->
      <section v-if="state.phase === 'choose_role'" class="bt-lobby">
        <p class="bt-lobby-desc">
          The Shopkeeper has <strong>2 Fakes</strong> (<code>Rs. 50, 100</code>) and <strong>3 Treasures</strong> (<code>Rs. 150, 200, 250</code>) — total <strong>Rs. 750</strong>.
          Each round the Shopkeeper stamps <strong>any price tag</strong> (<code>100 / 150 / 200 / 250</code>).
          Each Customer secretly chooses to <strong>BID</strong> on the item or <strong>INSPECT</strong> to expose an overpriced fake.
        </p>

        <div class="bt-role-grid">
          <button type="button" class="bt-role-card" @click="handleStart('customer')">
            <span class="bt-role-tag">3 vs 1 · BID OR INSPECT</span>
            <h2>Play as Customer</h2>
            <p>Start with <strong>Rs. 400</strong>. Catch overpriced fakes for <strong>+Rs. {{ INSPECT_BOUNTY }}</strong>, buy treasures cheap, and finish with the highest Net Worth.</p>
            <span class="bt-role-cta">Deal Customer Hand →</span>
          </button>

          <button type="button" class="bt-role-card is-shop" @click="handleStart('shopkeeper')">
            <span class="bt-role-tag">1 vs 3 · BAIT &amp; DECEIVE</span>
            <h2>Play as Shopkeeper</h2>
            <p>Start with <strong>Rs. 0</strong>. Overprice fakes for huge profit, or honestly price treasures to trap inspectors into paying <strong>Rs. {{ INSPECT_FINE }}</strong> fines.</p>
            <span class="bt-role-cta">Open the Shop →</span>
          </button>
        </div>
      </section>

      <!-- ACTIVE TABLE -->
      <template v-else>
        <section class="bt-shop-strip">
          <div class="bt-shop-info">
            <div class="bt-shop-title-row">
              <span class="bt-chip">SHOPKEEPER {{ state.humanRole === 'shopkeeper' ? '· YOU' : '· AI' }}</span>
              <span class="bt-round-pill">ROUND {{ state.round }} / {{ TOTAL_ROUNDS }}</span>
            </div>
            <div class="bt-shop-money">
              <strong>Rs. {{ state.shopkeeper.cash }}</strong>
              <span
                v-if="isRevealed && resolution && resolution.shopDelta !== 0"
                class="bt-delta-badge"
                :class="resolution.shopDelta > 0 ? 'is-pos' : 'is-neg'"
              >
                {{ fmtDelta(resolution.shopDelta) }}
              </span>
              <span>/ Rs. {{ SHOPKEEPER_TARGET }} to win</span>
            </div>
            <div class="bt-meter">
              <div class="bt-meter-fill" :style="{ width: shopProgressPct + '%' }"></div>
            </div>
          </div>

          <div class="bt-pool">
            <span class="bt-pool-label">BAZAAR STOCK (2 FAKES · 3 TREASURES)</span>
            <div class="bt-pool-chips">
              <span
                v-for="val in ITEM_VALUES"
                :key="val"
                class="bt-pool-chip"
                :class="{
                  'is-fake': val <= 100,
                  'is-used': !remainingPool.includes(val)
                }"
              >
                {{ val <= 100 ? 'FAKE ' : '' }}Rs. {{ val }}
              </span>
            </div>
          </div>

          <div class="bt-shop-played">
            <span class="bt-pool-label">SHOP CARD</span>
            <div
              class="bt-mini-card"
              :class="isRevealed ? `is-tone-${getCardTone(state.plan.shopCard)}` : 'is-facedown'"
            >
              <template v-if="isRevealed">
                {{ getCardName(state.plan.shopCard) }}
              </template>
              <template v-else-if="state.humanRole === 'shopkeeper' && state.phase !== 'shop_tag' && state.phase !== 'player_card'">
                {{ getCardName(state.plan.shopCard) }}
              </template>
              <template v-else>?</template>
            </div>
          </div>
        </section>

        <section class="bt-table-center">
          <!-- ITEM TICKET -->
          <article class="bt-lot-card">
            <div class="bt-lot-meta">
              <span>LOT #{{ state.round }}</span>
              <span v-if="isRevealed" class="bt-bluff-stamp" :class="state.plan.overpriced ? 'is-over' : 'is-fair'">
                {{ state.plan.overpriced ? 'OVERPRICED!' : 'FAIR PRICE' }}
              </span>
              <span v-else-if="state.humanRole === 'shopkeeper'" class="bt-secret-tag" :class="{ 'is-fake-tag': state.plan.isFake }">
                {{ state.plan.isFake ? 'FAKE' : 'TREASURE' }} · Rs. {{ state.plan.itemValue }}
              </span>
              <span v-else-if="state.customers[0]?.peekedNextValue !== null" class="bt-peek-tag">
                PEEKED: Rs. {{ state.customers[0].peekedNextValue }}
              </span>
              <span v-else class="bt-mystery-tag">FAKE OR TREASURE?</span>
            </div>

            <h2 class="bt-lot-name">{{ state.plan.itemName }}</h2>

            <div class="bt-lot-prices">
              <div class="bt-price-box">
                <span class="bt-price-label">PRICE TAG</span>
                <span class="bt-price-val">
                  {{ state.phase === 'shop_tag' ? '—' : `Rs. ${state.plan.priceTag}` }}
                </span>
              </div>
              <div v-if="isRevealed" class="bt-price-box" :class="state.plan.isFake ? 'is-fake-box' : 'is-treasure-box'">
                <span class="bt-price-label">{{ state.plan.isFake ? 'FAKE VALUE' : 'TREASURE VALUE' }}</span>
                <span class="bt-price-val">Rs. {{ state.lastSummary?.trueValue ?? state.plan.itemValue }}</span>
              </div>
            </div>

            <div v-if="isRevealed && state.lastSummary" class="bt-lot-result">
              Winner: <strong>{{ winnerName(state.lastSummary.winnerId) }}</strong>
              <span v-if="state.lastSummary.winnerId !== null">
                · Paid <strong>Rs. {{ state.lastSummary.finalPaid }}</strong>
              </span>
            </div>
          </article>

          <!-- ACTION STAGE -->
          <div class="bt-stage">
            <!-- Shopkeeper picks any of 4 tags -->
            <template v-if="state.phase === 'shop_tag'">
              <p class="bt-stage-prompt">
                Step 1: Stamp any Price Tag on <strong>{{ state.plan.itemName }}</strong>
                ({{ state.plan.isFake ? 'FAKE' : 'TREASURE' }} worth <strong>Rs. {{ state.plan.itemValue }}</strong>)
              </p>
              <div class="bt-tag-grid">
                <button
                  v-for="tag in PRICE_TAGS"
                  :key="tag"
                  type="button"
                  class="bt-tag-btn"
                  :class="tag > state.plan.itemValue ? 'is-over' : 'is-fair'"
                  @click="handleTag(tag)"
                >
                  <span class="bt-tag-verdict">{{ tag > state.plan.itemValue ? 'OVERPRICED' : 'FAIR' }}</span>
                  <strong>Rs. {{ tag }}</strong>
                </button>
              </div>
            </template>

            <!-- Pick 1 card from your remaining 5-card hand -->
            <template v-else-if="state.phase === 'player_card'">
              <p class="bt-stage-prompt">
                {{ state.humanRole === 'shopkeeper' ? 'Step 2' : 'Step 1' }}: Play <strong>1 card</strong> face-down from your hand ({{ currentHand.length }} left — each card can be used once)
              </p>
              <div class="bt-hand">
                <button
                  v-for="(card, idx) in currentHand"
                  :key="card.id"
                  type="button"
                  class="bt-play-card"
                  :class="`is-tone-${cardCategory(card).tone}`"
                  @click="chooseCard(state, idx)"
                >
                  <div class="bt-pc-top">
                    <span class="bt-pc-cat">{{ cardCategory(card).label }}</span>
                    <span class="bt-pc-glyph">{{ cardCategory(card).glyph }}</span>
                  </div>
                  <div class="bt-pc-art">
                    <CardArt :card-id="card.id" />
                  </div>
                  <div class="bt-pc-name">{{ card.name }}</div>
                  <p class="bt-pc-desc">{{ card.short }}</p>
                  <span class="bt-pc-cta">Play Face-Down →</span>
                </button>
              </div>
            </template>

            <!-- Pick target -->
            <template v-else-if="state.phase === 'player_target'">
              <p class="bt-stage-prompt">Pick a target for <strong>{{ state.pendingCard ? getCard(state.pendingCard).name : '' }}</strong></p>
              <div class="bt-target-row">
                <button
                  v-for="t in eligibleTargets"
                  :key="t.id"
                  type="button"
                  class="bt-target-btn"
                  @click="chooseTarget(state, t.id)"
                >
                  <strong>{{ t.name }}</strong>
                  <span>Rs. {{ t.cash }} · {{ t.items.length }} item{{ t.items.length === 1 ? '' : 's' }}</span>
                </button>
              </div>
            </template>

            <!-- Customer Move: INSPECT vs BID -->
            <template v-else-if="state.phase === 'player_move' && humanCustomer">
              <p class="bt-stage-prompt">
                Step 2: Choose your move on <strong>{{ state.plan.itemName }}</strong> (Tag <strong>Rs. {{ state.plan.priceTag }}</strong> · Your Cash <strong>Rs. {{ humanCustomer.cash }}</strong>)
              </p>

              <div class="bt-move-split">
                <div class="bt-side-moves">
                  <button
                    type="button"
                    class="bt-inspect-card"
                    :disabled="humanCustomer.inspectTokens <= 0"
                    @click="handleInspect"
                  >
                    <span class="bt-ins-badge">
                      {{ humanCustomer.inspectTokens > 0 ? `${humanCustomer.inspectTokens} TOKEN${humanCustomer.inspectTokens === 1 ? '' : 'S'} LEFT` : 'NO TOKENS LEFT' }}
                    </span>
                    <strong>INSPECT!</strong>
                    <p>
                      Overpriced → <b>+Rs. {{ INSPECT_BOUNTY }}</b> &amp; −Rs. 40 off winner.<br />
                      Fair Price → Pay <b>Rs. {{ INSPECT_FINE }}</b> fine.
                    </p>
                  </button>
                  <button type="button" class="bt-pass-btn" @click="handlePass">
                    PASS (Save Cash &amp; Tokens)
                  </button>
                </div>

                <div class="bt-bid-panel">
                  <span class="bt-ins-badge is-bid">OR BID ≥ PRICE TAG (Rs. {{ state.plan.priceTag }}+)</span>
                  <template v-if="humanCustomer.cash >= state.plan.priceTag">
                    <div class="bt-bid-row">
                      <button
                        v-for="preset in quickBidPresets(state.plan.priceTag, humanCustomer.cash)"
                        :key="preset"
                        type="button"
                        class="bt-chip-btn"
                        @click="handleBid(preset)"
                      >
                        Rs. {{ preset }}
                      </button>
                    </div>
                    <form class="bt-bid-custom" @submit.prevent="handleCustomBid">
                      <input
                        v-model.number="customBid"
                        type="range"
                        :min="state.plan.priceTag"
                        :max="humanCustomer.cash"
                        step="10"
                        class="bt-slider"
                        aria-label="Bid slider"
                      />
                      <span class="bt-slider-val">Rs. {{ Math.max(state.plan.priceTag, customBid) }}</span>
                      <button type="submit" class="bt-primary-btn">
                        Lock Bid
                      </button>
                    </form>
                  </template>
                  <p v-else class="bt-cant-afford">
                    You only have Rs. {{ humanCustomer.cash }} — can't meet the Rs. {{ state.plan.priceTag }} tag! Inspect or Pass.
                  </p>
                </div>
              </div>
            </template>

            <!-- Round Reveal: Graphical Breakdown -->
            <template v-else-if="state.phase === 'round_done' && resolution">
              <p class="bt-stage-prompt">Round {{ state.round }} Breakdown — all bids, cards &amp; what happened:</p>

              <div class="bt-bids-strip" aria-label="All player bids and moves">
                <div
                  v-for="c in state.customers"
                  :key="`mv-${c.id}`"
                  class="bt-bid-pill"
                  :class="{
                    'is-win': state.lastSummary?.winnerId === c.id,
                    'is-ins': state.plan.customerMoves[c.id] === 'inspect',
                    'is-pass': state.plan.customerMoves[c.id] === 'pass'
                  }"
                >
                  <strong>{{ c.name }}</strong>
                  <span>
                    {{
                      state.plan.customerMoves[c.id] === 'inspect'
                        ? (isSealed(c.id) ? 'INSPECT (SEALED)' : 'INSPECT')
                        : state.plan.customerMoves[c.id] === 'pass'
                          ? 'PASS'
                          : `BID Rs. ${state.plan.customerBids[c.id]}`
                    }}
                  </span>
                </div>
              </div>

              <div class="bt-timeline">
                <div
                  v-for="(step, idx) in resolution.steps"
                  :key="idx"
                  class="bt-step-chip"
                  :class="`is-${step.tone}`"
                >
                  <span class="bt-step-phase">{{ step.phase }}</span>
                  <strong class="bt-step-badge">{{ step.badge }}</strong>
                  <span class="bt-step-detail">{{ step.detail }}</span>
                </div>
                <div v-if="resolution.steps.length === 0" class="bt-step-chip is-info">
                  <span class="bt-step-detail">Quiet round — no special card triggers.</span>
                </div>
              </div>
              <button type="button" class="bt-primary-btn bt-next-btn" @click="handleNextRound">
                Deal Round {{ state.round + 1 }} →
              </button>
            </template>

            <!-- Game Over -->
            <template v-else-if="state.phase === 'game_over' && state.finalResult">
              <div class="bt-gameover">
                <span class="bt-go-tag">GAME OVER</span>
                <h3>{{ state.finalResult.winner === 'shopkeeper' ? 'Shopkeeper Wins!' : 'Customers Beat the Shopkeeper!' }}</h3>
                <p>{{ state.finalResult.reason }}</p>
                <div class="bt-go-actions">
                  <button type="button" class="bt-primary-btn" @click="handleStart('customer')">Play Again (Customer)</button>
                  <button type="button" class="bt-btn-small" @click="handleStart('shopkeeper')">Play Again (Shopkeeper)</button>
                </div>
              </div>
            </template>
          </div>
        </section>

        <!-- CUSTOMER SEATS -->
        <section class="bt-seats" aria-label="Customers">
          <article
            v-for="c in state.customers"
            :key="c.id"
            class="bt-seat"
            :class="{
              'is-human': c.isHuman,
              'is-winner': isRevealed && state.lastSummary?.winnerId === c.id,
              'is-champ': state.phase === 'game_over' && state.finalResult?.winningCustomerId === c.id
            }"
          >
            <div class="bt-seat-head">
              <strong>{{ c.name }}</strong>
              <span class="bt-head-badges">
                <span class="bt-token-pill" :title="`${c.inspectTokens} Inspect tokens remaining`">
                  🔍 {{ c.inspectTokens }}
                </span>
                <span v-if="c.isHuman" class="bt-you-dot">YOU</span>
              </span>
            </div>

            <div class="bt-seat-stats">
              <div>
                <span class="bt-stat-lbl">CASH</span>
                <strong>Rs. {{ c.cash }}</strong>
              </div>
              <div>
                <span class="bt-stat-lbl">ITEMS</span>
                <strong>{{ c.items.length }}</strong>
              </div>
              <div>
                <span class="bt-stat-lbl">NET WORTH</span>
                <strong>Rs. {{ customerNetWorth(c) }}</strong>
              </div>
            </div>

            <div v-if="isRevealed && state.plan.customerCards[c.id]" class="bt-seat-reveal-card">
              <div class="bt-rev-row">
                <span
                  class="bt-mini-card is-inline"
                  :class="[
                    `is-tone-${getCardTone(state.plan.customerCards[c.id])}`,
                    { 'is-canceled': !!canceledReason(c.id) }
                  ]"
                >
                  {{ getCardName(state.plan.customerCards[c.id]) }}
                </span>
                <span v-if="canceledReason(c.id)" class="bt-stamp-canceled">CANCELED</span>
                <span
                  v-if="resolution && resolution.customerDeltas[c.id]"
                  class="bt-delta-badge is-sm"
                  :class="resolution.customerDeltas[c.id] > 0 ? 'is-pos' : 'is-neg'"
                >
                  {{ fmtDelta(resolution.customerDeltas[c.id]) }}
                </span>
              </div>
              <div class="bt-rev-sub">
                <span class="bt-seat-bid" :class="state.plan.customerMoves[c.id] === 'inspect' ? 'is-ins' : ''">
                  {{
                    state.plan.customerMoves[c.id] === 'inspect'
                      ? (isSealed(c.id) ? 'INSPECT · SEALED!' : 'INSPECTED')
                      : state.plan.customerMoves[c.id] === 'pass'
                        ? 'PASSED'
                        : `Bid Rs. ${state.plan.customerBids[c.id]}`
                  }}
                </span>
                <span v-if="canceledReason(c.id)" class="bt-cancel-why">by {{ canceledReason(c.id) }}</span>
              </div>
            </div>
            <div v-else-if="c.items.length > 0" class="bt-seat-items">
              <span v-for="it in c.items" :key="it.round" class="bt-item-pill">
                {{ it.name }} ({{ it.doubled ? '★' : '' }}Rs. {{ it.trueValue }})
              </span>
            </div>
            <div v-else class="bt-seat-empty">
              Profit: {{ customerProfit(c) >= 0 ? '+' : '' }}{{ customerProfit(c) }} (need 1+ item)
            </div>
          </article>
        </section>

        <section v-if="showLog" class="bt-log-drawer">
          <div class="bt-log-head">
            <span>Full Playtest Log</span>
            <button type="button" class="bt-btn-small" @click="showLog = false">Close</button>
          </div>
          <div class="bt-log-body">
            <div v-for="line in state.log" :key="line.id" class="bt-log-line" :class="`is-${line.kind}`">
              {{ line.text }}
            </div>
          </div>
        </section>
      </template>

      <!-- FULL 10-CARD ILLUSTRATED CODEX -->
      <section class="bt-codex" aria-label="Complete Card Reference">
        <div class="bt-codex-head">
          <span class="bt-eyebrow">COMPLETE CARD DATA · 5 SHOPKEEPER + 5 CUSTOMER CARDS</span>
          <h2>Card Codex</h2>
        </div>

        <h3 class="bt-deck-title">Shopkeeper Hand (5 Cards — Use Each Once)</h3>
        <div class="bt-codex-grid">
          <article
            v-for="(card, idx) in allShopCards"
            :key="card.id"
            class="bt-codex-card"
            :class="`is-tone-${cardCategory(card).tone}`"
          >
            <div class="bt-cc-top">
              <span class="bt-pc-cat">{{ cardCategory(card).label }}</span>
              <span class="bt-cc-num">#{{ idx + 1 }}</span>
            </div>
            <div class="bt-cc-art">
              <CardArt :card-id="card.id" />
            </div>
            <h4>{{ card.name }}</h4>
            <p>{{ card.short }}</p>
            <div class="bt-cc-tags">
              <span v-if="card.needsTarget" class="bt-cc-tag">Target</span>
              <span v-if="card.id === 'double_or_nothing'" class="bt-cc-tag">d6 Roll</span>
              <span v-if="card.id === 'wax_seal' || card.id === 'auction_freeze'" class="bt-cc-tag">Counter</span>
            </div>
          </article>
        </div>

        <h3 class="bt-deck-title">Customer Hand (5 Cards × 3 Copies — Use Each Once)</h3>
        <div class="bt-codex-grid">
          <article
            v-for="(card, idx) in allCustomerCards"
            :key="card.id"
            class="bt-codex-card"
            :class="`is-tone-${cardCategory(card).tone}`"
          >
            <div class="bt-cc-top">
              <span class="bt-pc-cat">{{ cardCategory(card).label }}</span>
              <span class="bt-cc-num">#{{ idx + 1 }}</span>
            </div>
            <div class="bt-cc-art">
              <CardArt :card-id="card.id" />
            </div>
            <h4>{{ card.name }}</h4>
            <p>{{ card.short }}</p>
            <div class="bt-cc-tags">
              <span v-if="card.needsTarget" class="bt-cc-tag">Target</span>
              <span v-if="card.isSteal" class="bt-cc-tag">Steal</span>
              <span v-if="card.isDiscount" class="bt-cc-tag">Discount</span>
              <span v-if="card.id === 'heist'" class="bt-cc-tag">d6 Roll</span>
              <span v-if="card.id === 'sabotage'" class="bt-cc-tag">Counter</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.bt-page { padding: 1.8rem 0 3.5rem; }
.bt-container { max-width: 1120px; }

.bt-header {
  display: flex; flex-wrap: wrap; justify-content: space-between;
  align-items: flex-end; gap: 1rem; margin-bottom: 1.25rem;
}
.bt-eyebrow {
  display: block; font-family: var(--font-mono); font-size: 0.72rem;
  letter-spacing: 0.12em; color: var(--accent); font-weight: 700; margin-bottom: 0.2rem;
}
.bt-title { font-family: var(--font-display); font-size: clamp(1.9rem, 3.5vw, 2.5rem); line-height: 1.05; margin: 0; }
.bt-header-actions { display: flex; flex-wrap: wrap; gap: 0.45rem; }

.bt-btn-small {
  font-family: var(--font-mono); font-size: 0.76rem; padding: 0.44rem 0.8rem;
  border: 2px solid var(--line-strong); background: var(--paper-surface); color: var(--ink);
  border-radius: var(--radius-sm); box-shadow: var(--shadow-sm); cursor: pointer;
  text-decoration: none; transition: transform 0.12s ease;
}
.bt-btn-small:hover { transform: translate(-1px, -1px); }

.bt-primary-btn {
  font-family: var(--font-mono); font-size: 0.82rem; font-weight: 700;
  padding: 0.56rem 1.05rem; border: 2px solid var(--line-strong);
  background: var(--accent); color: #fff; border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm); cursor: pointer;
}
.bt-primary-btn:hover { transform: translate(-1px, -1px); }
.bt-primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

/* Lobby */
.bt-lobby {
  background: var(--paper-surface); border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-md); padding: 1.6rem;
}
.bt-lobby-desc { margin: 0 0 1.4rem; color: var(--ink-soft); max-width: 75ch; }
.bt-lobby-desc code {
  font-family: var(--font-mono); font-size: 0.86em;
  background: var(--paper-surface-2); padding: 0.1rem 0.35rem; border-radius: 4px;
}
.bt-role-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.bt-role-card {
  display: flex; flex-direction: column; align-items: flex-start; text-align: left;
  padding: 1.4rem; background: var(--paper-base); border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.bt-role-card:hover { transform: translate(-2px, -2px); box-shadow: var(--shadow-md); }
.bt-role-card.is-shop { background: #f8ede6; }
.bt-role-tag {
  font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700;
  letter-spacing: 0.08em; color: var(--accent); margin-bottom: 0.4rem;
}
.bt-role-card h2 { font-family: var(--font-display); margin: 0 0 0.4rem; font-size: 1.45rem; }
.bt-role-card p { margin: 0 0 1rem; font-size: 0.94rem; color: var(--ink-soft); line-height: 1.5; }
.bt-role-cta { font-family: var(--font-mono); font-size: 0.82rem; font-weight: 700; margin-top: auto; color: var(--ink); }

/* Shop strip */
.bt-shop-strip {
  display: grid; grid-template-columns: 1.35fr 1.35fr 0.7fr; gap: 0.85rem; align-items: center;
  background: var(--paper-surface); border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  padding: 0.85rem 1rem; margin-bottom: 1rem;
}
.bt-shop-title-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.2rem; }
.bt-chip { font-family: var(--font-mono); font-size: 0.68rem; font-weight: 700; color: var(--accent); }
.bt-round-pill {
  font-family: var(--font-mono); font-size: 0.66rem; font-weight: 700;
  background: var(--ink); color: var(--paper-base); padding: 0.1rem 0.45rem; border-radius: 99px;
}
.bt-shop-money { font-family: var(--font-display); font-size: 1.35rem; line-height: 1.15; }
.bt-shop-money span { font-family: var(--font-mono); font-size: 0.76rem; color: var(--ink-muted); margin-left: 0.3rem; }
.bt-meter { height: 7px; background: rgba(20, 19, 17, 0.12); border-radius: 99px; overflow: hidden; margin-top: 0.35rem; }
.bt-meter-fill { height: 100%; background: var(--accent); transition: width 0.28s ease; }

.bt-pool-label {
  display: block; font-family: var(--font-mono); font-size: 0.62rem;
  font-weight: 700; letter-spacing: 0.08em; color: var(--ink-muted); margin-bottom: 0.35rem;
}
.bt-pool-chips { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.bt-pool-chip {
  font-family: var(--font-mono); font-size: 0.68rem; padding: 0.18rem 0.42rem;
  border: 1.5px solid var(--line-strong); border-radius: 5px; background: #e6f6ec; font-weight: 700;
}
.bt-pool-chip.is-fake { background: #fee2e2; color: #991b1b; }
.bt-pool-chip.is-used { opacity: 0.32; text-decoration: line-through; }

.bt-mini-card {
  font-family: var(--font-mono); font-size: 0.72rem; font-weight: 700;
  padding: 0.42rem 0.6rem; border: 2px solid var(--line-strong); border-radius: 6px;
  text-align: center; background: var(--paper-surface-2);
}
.bt-mini-card.is-facedown {
  background: repeating-linear-gradient(-45deg, #2e2a25, #2e2a25 5px, #3c3730 5px, #3c3730 10px);
  color: #f4efe6;
}
.bt-mini-card.is-inline { padding: 0.2rem 0.45rem; font-size: 0.68rem; }

/* Table center */
.bt-table-center {
  display: grid; grid-template-columns: 325px 1fr; gap: 1rem;
  align-items: stretch; margin-bottom: 1rem;
}
.bt-lot-card {
  display: flex; flex-direction: column; justify-content: space-between;
  background: #fffdf8; border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-md); padding: 1.1rem 1.2rem;
}
.bt-lot-meta {
  display: flex; justify-content: space-between; align-items: center; gap: 0.4rem;
  font-family: var(--font-mono); font-size: 0.66rem; font-weight: 700; color: var(--ink-muted);
}
.bt-bluff-stamp, .bt-secret-tag, .bt-peek-tag, .bt-mystery-tag {
  padding: 0.14rem 0.42rem; border-radius: 4px; font-size: 0.64rem; border: 1.5px solid var(--line-strong);
}
.bt-secret-tag { background: #dcfce7; color: #166534; }
.bt-secret-tag.is-fake-tag { background: #fee2e2; color: #991b1b; }
.bt-peek-tag { background: #dcfce7; color: #166534; }
.bt-mystery-tag { background: var(--paper-surface-2); }
.bt-bluff-stamp.is-fair { background: #dcfce7; color: #166534; }
.bt-bluff-stamp.is-over { background: #fee2e2; color: #991b1b; }

.bt-lot-name { font-family: var(--font-display); font-size: 1.65rem; line-height: 1.1; margin: 0.9rem 0; }
.bt-lot-prices { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 0.55rem; }
.bt-price-box {
  background: var(--paper-base); border: 2px solid var(--line-strong);
  border-radius: 8px; padding: 0.55rem 0.7rem;
}
.bt-price-box.is-fake-box { background: #fee2e2; }
.bt-price-box.is-treasure-box { background: #dcfce7; }
.bt-price-label { display: block; font-family: var(--font-mono); font-size: 0.58rem; font-weight: 700; color: var(--ink-muted); }
.bt-price-val { font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; }
.bt-lot-result {
  margin-top: 0.7rem; padding-top: 0.55rem; border-top: 1.5px dashed rgba(20, 19, 17, 0.25);
  font-family: var(--font-mono); font-size: 0.74rem;
}

/* Stage */
.bt-stage {
  display: flex; flex-direction: column; justify-content: center;
  background: var(--paper-surface); border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-md); padding: 1.15rem 1.25rem;
}
.bt-stage-prompt { font-family: var(--font-mono); font-size: 0.8rem; margin: 0 0 0.85rem; color: var(--ink-soft); }

/* 4 Price Tag stamper */
.bt-tag-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.65rem; }
.bt-tag-btn {
  display: flex; flex-direction: column; align-items: center; gap: 0.2rem;
  padding: 1rem 0.45rem; border: 2px solid var(--line-strong); border-radius: 8px;
  box-shadow: var(--shadow-sm); cursor: pointer; transition: transform 0.14s ease, box-shadow 0.14s ease;
}
.bt-tag-btn:hover { transform: translate(-2px, -3px); box-shadow: var(--shadow-md); }
.bt-tag-btn.is-fair { background: #e6f6ec; }
.bt-tag-btn.is-over { background: #fde8e4; }
.bt-tag-verdict { font-family: var(--font-mono); font-size: 0.62rem; font-weight: 700; }
.bt-tag-btn strong { font-family: var(--font-display); font-size: 1.35rem; }

/* Physical hand cards (fits 1-5 remaining cards cleanly) */
.bt-hand { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 0.65rem; }
.bt-play-card {
  display: flex; flex-direction: column; align-items: flex-start; text-align: left;
  padding: 0.7rem 0.75rem; min-height: 175px; background: #fffdf8;
  border: 2px solid var(--line-strong); border-radius: 10px;
  box-shadow: 3px 3px 0 var(--line-strong); cursor: pointer;
  transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.16s ease;
}
.bt-play-card:hover { transform: translate(-2px, -5px) rotate(-0.8deg); box-shadow: 6px 8px 0 var(--line-strong); }
.bt-pc-top { width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem; }
.bt-pc-cat {
  font-family: var(--font-mono); font-size: 0.58rem; font-weight: 700;
  padding: 0.12rem 0.34rem; border-radius: 4px; border: 1.5px solid var(--line-strong); background: var(--paper-surface-2);
}
.bt-pc-glyph { font-size: 0.98rem; font-weight: 700; }
.bt-pc-name { font-family: var(--font-display); font-size: 1.02rem; font-weight: 700; line-height: 1.15; margin-bottom: 0.25rem; }
.bt-pc-desc { font-size: 0.74rem; line-height: 1.38; color: var(--ink-soft); margin: 0 0 0.6rem; }
.bt-pc-cta { margin-top: auto; font-family: var(--font-mono); font-size: 0.66rem; font-weight: 700; color: var(--accent); }

.is-tone-counter { background-color: #fde8e8 !important; }
.is-tone-steal   { background-color: #f3e8ff !important; }
.is-tone-discount{ background-color: #e6f6ec !important; }
.is-tone-cash    { background-color: #fef3c7 !important; }
.is-tone-gamble  { background-color: #e0f2fe !important; }
.is-tone-fee     { background-color: #ffedd5 !important; }

/* Move split: Inspect vs Bid */
.bt-move-split { display: grid; grid-template-columns: 0.85fr 1.25fr; gap: 0.85rem; }
.bt-inspect-card {
  display: flex; flex-direction: column; align-items: flex-start; text-align: left;
  padding: 0.95rem 1rem; background: #fee2e2; border: 2px solid var(--line-strong);
  border-radius: 10px; box-shadow: var(--shadow-sm); cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}
.bt-inspect-card:hover { transform: translate(-2px, -3px); box-shadow: var(--shadow-md); }
.bt-inspect-card:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
.bt-side-moves { display: flex; flex-direction: column; gap: 0.5rem; }
.bt-pass-btn {
  font-family: var(--font-mono); font-size: 0.74rem; font-weight: 700;
  padding: 0.48rem 0.8rem; background: var(--paper-surface-2);
  border: 2px solid var(--line-strong); border-radius: 8px; cursor: pointer;
}
.bt-cant-afford { font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-muted); margin: 0.35rem 0 0; }
.bt-head-badges { display: inline-flex; align-items: center; gap: 0.35rem; }
.bt-token-pill {
  font-family: var(--font-mono); font-size: 0.68rem; font-weight: 700;
  background: var(--paper-surface-2); border: 1.5px solid var(--line-strong);
  padding: 0.06rem 0.38rem; border-radius: 99px;
}

.bt-ins-badge {
  font-family: var(--font-mono); font-size: 0.62rem; font-weight: 700;
  color: #991b1b; letter-spacing: 0.06em; margin-bottom: 0.3rem;
}
.bt-ins-badge.is-bid { color: var(--ink-muted); display: block; margin-bottom: 0.5rem; }
.bt-inspect-card strong { font-family: var(--font-display); font-size: 1.45rem; color: #7f1d1d; margin-bottom: 0.3rem; }
.bt-inspect-card p { font-family: var(--font-mono); font-size: 0.7rem; line-height: 1.45; margin: 0; color: var(--ink-soft); }

.bt-bid-panel {
  background: var(--paper-base); border: 2px solid var(--line-strong);
  border-radius: 10px; padding: 0.9rem 1rem;
}
.bt-bid-row, .bt-target-row { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.75rem; }
.bt-chip-btn {
  font-family: var(--font-mono); font-size: 0.78rem; font-weight: 700;
  padding: 0.44rem 0.78rem; border: 2px solid var(--line-strong);
  background: var(--paper-surface); border-radius: 99px; box-shadow: var(--shadow-sm); cursor: pointer;
}
.bt-bid-custom { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.bt-slider { flex: 1 1 120px; accent-color: var(--accent); }
.bt-slider-val { font-family: var(--font-display); font-size: 1.15rem; font-weight: 700; min-width: 72px; }

.bt-target-btn {
  flex: 1 1 150px; display: flex; flex-direction: column; align-items: flex-start;
  padding: 0.85rem 1rem; background: var(--paper-base); border: 2px solid var(--line-strong);
  border-radius: 8px; box-shadow: var(--shadow-sm); cursor: pointer;
}
.bt-target-btn span { font-family: var(--font-mono); font-size: 0.72rem; color: var(--ink-muted); }

/* All Bids Summary Strip */
.bt-bids-strip {
  display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.7rem;
}
.bt-bid-pill {
  flex: 1 1 130px; display: flex; justify-content: space-between; align-items: center; gap: 0.4rem;
  padding: 0.36rem 0.65rem; border: 2px solid var(--line-strong); border-radius: 7px;
  background: var(--paper-base); font-family: var(--font-mono); font-size: 0.72rem;
}
.bt-bid-pill.is-win { background: #dcfce7; border-color: #166534; }
.bt-bid-pill.is-ins { background: #fee2e2; border-color: #991b1b; }
.bt-bid-pill.is-pass { background: var(--paper-surface-2); opacity: 0.78; }

/* Graphical Round Breakdown */
.bt-timeline {
  display: flex; flex-direction: column; gap: 0.45rem;
  max-height: 220px; overflow-y: auto; margin-bottom: 0.85rem; padding-right: 0.25rem;
}
.bt-step-chip {
  display: grid; grid-template-columns: auto auto 1fr; align-items: center; gap: 0.55rem;
  padding: 0.48rem 0.7rem; border: 2px solid var(--line-strong); border-radius: 8px;
  background: var(--paper-base); font-family: var(--font-mono); font-size: 0.74rem;
}
.bt-step-chip.is-good { background: #e6f6ec; }
.bt-step-chip.is-bad  { background: #fee2e2; }
.bt-step-chip.is-warn { background: #fef3c7; }
.bt-step-chip.is-roll { background: #e0f2fe; }
.bt-step-phase {
  font-size: 0.6rem; font-weight: 700; letter-spacing: 0.06em;
  color: var(--ink-muted); min-width: 56px;
}
.bt-step-badge {
  font-size: 0.68rem; padding: 0.1rem 0.4rem; border-radius: 4px;
  background: var(--ink); color: var(--paper-base); white-space: nowrap;
}
.bt-step-detail { font-family: var(--font-body); font-size: 0.82rem; color: var(--ink); }

.bt-delta-badge {
  display: inline-block; margin-left: 0.45rem; font-family: var(--font-mono);
  font-size: 0.74rem; font-weight: 700; padding: 0.1rem 0.42rem;
  border-radius: 5px; border: 1.5px solid var(--line-strong);
}
.bt-delta-badge.is-sm { margin-left: auto; font-size: 0.66rem; padding: 0.06rem 0.34rem; }
.bt-delta-badge.is-pos { background: #dcfce7; color: #166534; }
.bt-delta-badge.is-neg { background: #fee2e2; color: #991b1b; }

.bt-seat-reveal-card {
  display: flex; flex-direction: column; gap: 0.3rem;
  padding-top: 0.45rem; border-top: 1px dashed rgba(20, 19, 17, 0.2);
}
.bt-rev-row { display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap; }
.bt-rev-sub { display: flex; justify-content: space-between; align-items: center; gap: 0.35rem; }
.bt-mini-card.is-canceled { text-decoration: line-through; opacity: 0.55; }
.bt-stamp-canceled {
  font-family: var(--font-mono); font-size: 0.58rem; font-weight: 800;
  color: #b42318; border: 1.5px solid #b42318; padding: 0.04rem 0.3rem;
  border-radius: 3px; transform: rotate(-4deg); background: #fff5f5;
}
.bt-cancel-why { font-family: var(--font-mono); font-size: 0.62rem; color: #991b1b; }

.bt-next-btn { align-self: flex-start; }

/* Game Over */
.bt-go-tag { font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; color: var(--accent); }
.bt-gameover h3 { font-family: var(--font-display); font-size: 1.65rem; margin: 0.2rem 0 0.35rem; }
.bt-gameover p { margin: 0 0 1rem; color: var(--ink-soft); }
.bt-go-actions { display: flex; flex-wrap: wrap; gap: 0.55rem; }

/* Seats */
.bt-seats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.85rem; }
.bt-seat {
  background: var(--paper-surface); border: 2px solid var(--line-strong);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 0.85rem 0.95rem;
}
.bt-seat.is-human { background: #fff8f4; border-color: var(--accent); }
.bt-seat.is-winner { box-shadow: 0 0 0 2px #16a34a, var(--shadow-sm); }
.bt-seat.is-champ { background: #fef9c3; box-shadow: var(--shadow-md); }
.bt-seat-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.55rem; font-family: var(--font-display); font-size: 1.05rem; }
.bt-you-dot {
  font-family: var(--font-mono); font-size: 0.62rem; font-weight: 700;
  background: var(--accent); color: #fff; padding: 0.1rem 0.4rem; border-radius: 99px;
}
.bt-seat-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.4rem; margin-bottom: 0.6rem; }
.bt-stat-lbl { display: block; font-family: var(--font-mono); font-size: 0.58rem; color: var(--ink-muted); font-weight: 700; }
.bt-seat-stats strong { font-family: var(--font-mono); font-size: 0.88rem; }
.bt-seat-reveal {
  display: flex; justify-content: space-between; align-items: center; gap: 0.4rem;
  padding-top: 0.45rem; border-top: 1px dashed rgba(20, 19, 17, 0.2);
}
.bt-seat-bid { font-family: var(--font-mono); font-size: 0.72rem; font-weight: 700; }
.bt-seat-bid.is-ins { color: #b42318; }
.bt-seat-items { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.bt-item-pill { font-family: var(--font-mono); font-size: 0.66rem; background: var(--paper-surface-2); padding: 0.14rem 0.4rem; border-radius: 4px; }
.bt-seat-empty { font-family: var(--font-mono); font-size: 0.68rem; color: var(--ink-muted); }

/* Log drawer */
.bt-log-drawer {
  margin-top: 1rem; background: #141311; color: #efe9dd;
  border: 2px solid var(--line-strong); border-radius: var(--radius-md); overflow: hidden;
}
.bt-log-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 0.5rem 0.9rem; background: #201e1a; font-family: var(--font-mono); font-size: 0.76rem; font-weight: 700;
}
.bt-log-body {
  max-height: 260px; overflow-y: auto; padding: 0.75rem 1rem;
  font-family: var(--font-mono); font-size: 0.75rem; line-height: 1.5; white-space: pre-wrap;
}
.bt-log-line.is-header { color: #f4d06f; font-weight: 700; }
.bt-log-line.is-good { color: #6ee79a; }
.bt-log-line.is-warn { color: #f6b26b; }
.bt-log-line.is-bad { color: #f87171; }
.bt-log-line.is-roll { color: #7dd3fc; }
.bt-log-line.is-system { color: #a89f90; }

.bt-pc-art {
  width: 100%;
  background: rgba(255, 255, 255, 0.72);
  border: 1.5px solid var(--line-strong);
  border-radius: 8px;
  padding: 0.35rem 0.4rem;
  margin-bottom: 0.55rem;
}

/* 20-Card Codex */
.bt-codex {
  margin-top: 2.4rem;
  padding-top: 1.8rem;
  border-top: 2px dashed rgba(20, 19, 17, 0.22);
}
.bt-codex-head h2 {
  font-family: var(--font-display);
  font-size: 1.85rem;
  margin: 0 0 0.85rem;
}
.bt-deck-title {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-soft);
  margin: 1.4rem 0 0.7rem;
}
.bt-codex-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
}
.bt-codex-card {
  display: flex;
  flex-direction: column;
  padding: 0.65rem 0.7rem;
  border: 2px solid var(--line-strong);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  background: #fffdf8;
}
.bt-cc-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.25rem;
  margin-bottom: 0.45rem;
}
.bt-cc-num {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  color: var(--ink-muted);
}
.bt-cc-art {
  background: rgba(255, 255, 255, 0.78);
  border: 1.5px solid var(--line-strong);
  border-radius: 7px;
  padding: 0.28rem 0.25rem;
  margin-bottom: 0.5rem;
}
.bt-codex-card h4 {
  font-family: var(--font-display);
  font-size: 0.96rem;
  line-height: 1.15;
  margin: 0 0 0.3rem;
}
.bt-codex-card p {
  font-size: 0.74rem;
  line-height: 1.4;
  color: var(--ink-soft);
  margin: 0 0 0.5rem;
}
.bt-cc-tags {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}
.bt-cc-tag {
  font-family: var(--font-mono);
  font-size: 0.58rem;
  font-weight: 700;
  padding: 0.08rem 0.32rem;
  border-radius: 3px;
  background: var(--ink);
  color: var(--paper-base);
}

@media (max-width: 1020px) {
  .bt-codex-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .bt-shop-strip, .bt-table-center, .bt-seats, .bt-role-grid, .bt-hand, .bt-move-split {
    grid-template-columns: 1fr;
  }
  .bt-tag-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
