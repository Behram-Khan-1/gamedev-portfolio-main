<script setup lang="ts">
import type { CardId } from './engine'

defineProps<{
  cardId: CardId
}>()
</script>

<template>
  <svg
    class="bp-art"
    viewBox="0 0 120 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <!-- 5 SHOPKEEPER CARDS -->
    <template v-if="cardId === 'wax_seal'">
      <rect x="26" y="14" width="68" height="44" rx="4" fill="#fffdf8" stroke="#171614" stroke-width="2.5" />
      <circle cx="60" cy="36" r="16" fill="#c84b31" stroke="#171614" stroke-width="2.5" />
      <circle cx="60" cy="36" r="10" stroke="#fffdf8" stroke-width="1.8" stroke-dasharray="3 2" />
      <path d="M54 36l4 4 8-8" stroke="#fffdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    </template>

    <template v-else-if="cardId === 'penalty_stamp'">
      <rect x="38" y="12" width="44" height="16" rx="8" fill="#c84b31" stroke="#171614" stroke-width="2.5" />
      <rect x="52" y="28" width="16" height="16" fill="#171614" />
      <rect x="28" y="44" width="64" height="12" rx="3" fill="#fffdf8" stroke="#171614" stroke-width="2.5" />
      <line x1="22" y1="60" x2="98" y2="60" stroke="#c84b31" stroke-width="3.5" stroke-linecap="round" />
    </template>

    <template v-else-if="cardId === 'hidden_fee'">
      <rect x="28" y="10" width="52" height="52" rx="4" fill="#fffdf8" stroke="#171614" stroke-width="2.5" />
      <line x1="36" y1="22" x2="72" y2="22" stroke="#171614" stroke-width="2.2" />
      <line x1="36" y1="32" x2="64" y2="32" stroke="#171614" stroke-width="2.2" />
      <line x1="36" y1="42" x2="68" y2="42" stroke="#171614" stroke-width="2.2" />
      <circle cx="80" cy="46" r="14" fill="#f59e0b" stroke="#171614" stroke-width="2.5" />
      <path d="M80 39v14M73 46h14" stroke="#171614" stroke-width="2.6" stroke-linecap="round" />
    </template>

    <template v-else-if="cardId === 'auction_freeze'">
      <g stroke="#171614" stroke-width="2.5" stroke-linecap="round">
        <circle cx="60" cy="36" r="21" fill="#bae6fd" />
        <line x1="60" y1="19" x2="60" y2="53" />
        <line x1="43" y1="36" x2="77" y2="36" />
        <line x1="48" y1="24" x2="72" y2="48" />
        <line x1="72" y1="24" x2="48" y2="48" />
        <circle cx="60" cy="36" r="5" fill="#fffdf8" />
      </g>
    </template>

    <template v-else-if="cardId === 'double_or_nothing'">
      <rect x="24" y="18" width="34" height="34" rx="6" fill="#fffdf8" stroke="#171614" stroke-width="2.5" transform="rotate(-6 24 18)" />
      <circle cx="35" cy="27" r="3" fill="#171614" />
      <circle cx="48" cy="39" r="3" fill="#171614" />
      <rect x="60" y="14" width="36" height="36" rx="6" fill="#38bdf8" stroke="#171614" stroke-width="2.5" transform="rotate(8 60 14)" />
      <circle cx="71" cy="26" r="2.8" fill="#171614" />
      <circle cx="85" cy="26" r="2.8" fill="#171614" />
      <circle cx="78" cy="34" r="2.8" fill="#171614" />
      <circle cx="71" cy="42" r="2.8" fill="#171614" />
      <circle cx="85" cy="42" r="2.8" fill="#171614" />
    </template>

    <!-- 5 CUSTOMER CARDS -->
    <template v-else-if="cardId === 'negotiator'">
      <path d="M24 36l16-14h18l14 14-14 14H40L24 36z" fill="#dcfce7" stroke="#171614" stroke-width="2.5" />
      <path d="M62 22h16l18 14-18 14H62" fill="#bbf7d0" stroke="#171614" stroke-width="2.5" />
      <path d="M48 36h24" stroke="#171614" stroke-width="2.5" stroke-linecap="round" />
      <path d="M56 30l-8 6 8 6" stroke="#171614" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    </template>

    <template v-else-if="cardId === 'side_hustle'">
      <rect x="20" y="18" width="80" height="36" rx="5" fill="#bbf7d0" stroke="#171614" stroke-width="2.5" />
      <rect x="26" y="24" width="68" height="24" rx="3" stroke="#166534" stroke-width="1.5" stroke-dasharray="3 2" />
      <circle cx="60" cy="36" r="10" fill="#fffdf8" stroke="#171614" stroke-width="2.2" />
      <text x="60" y="41" text-anchor="middle" font-size="11" font-weight="800" fill="#166534" font-family="monospace">+80</text>
    </template>

    <template v-else-if="cardId === 'market_research'">
      <path d="M18 36c12-18 72-18 84 0-12 18-72 18-84 0z" fill="#fef3c7" stroke="#171614" stroke-width="2.5" />
      <circle cx="60" cy="36" r="11" fill="#171614" />
      <circle cx="60" cy="36" r="5" fill="#facc15" />
      <circle cx="63" cy="33" r="1.8" fill="#fffdf8" />
    </template>

    <template v-else-if="cardId === 'sabotage'">
      <g stroke="#171614" stroke-width="2.5" stroke-linecap="round">
        <line x1="30" y1="54" x2="86" y2="16" stroke="#c84b31" stroke-width="4" />
        <line x1="34" y1="16" x2="90" y2="54" stroke-width="4" />
        <circle cx="60" cy="35" r="8" fill="#fffdf8" />
        <path d="M56 35h8" stroke="#c84b31" stroke-width="2.8" />
      </g>
    </template>

    <template v-else-if="cardId === 'heist'">
      <path d="M20 26c12-10 68-10 80 0l-4 20c-12 6-24 2-36-4-12 6-24 10-36 4l-4-20z" fill="#171614" />
      <ellipse cx="42" cy="34" rx="9" ry="5" fill="#fffdf8" />
      <ellipse cx="78" cy="34" rx="9" ry="5" fill="#fffdf8" />
      <circle cx="42" cy="34" r="2.2" fill="#171614" />
      <circle cx="78" cy="34" r="2.2" fill="#171614" />
    </template>
  </svg>
</template>

<style scoped>
.bp-art {
  width: 100%;
  height: auto;
  display: block;
}
</style>
