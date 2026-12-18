<script setup lang="ts">
import type { ToolItem } from '@/data/types'

defineProps<{
  icon: ToolItem['icon']
}>()
</script>

<template>
  <svg v-if="icon === 'unity'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
    <path d="M12 12L20 6.5M12 12V22M12 12L4 6.5" />
  </svg>
  <svg v-else-if="icon === 'unreal'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 8.5V13.5C8.5 15.2 9.8 16.5 11.5 16.5C13.2 16.5 14.5 15.2 14.5 13.5V8.5" />
  </svg>
  <svg v-else-if="icon === 'csharp' || icon === 'cpp'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <polyline points="8 7 3 12 8 17" />
    <polyline points="16 7 21 12 16 17" />
    <line x1="13" y1="5" x2="11" y2="19" />
  </svg>
  <svg v-else-if="icon === 'java'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <path d="M4 11H16V15C16 18.3 13.3 21 10 21C6.7 21 4 18.3 4 15V11Z" />
    <path d="M16 12H18.5C19.9 12 21 13.1 21 14.5C21 15.9 19.9 17 18.5 17H16" />
    <path d="M8 7C8 5.5 9 5.5 9 4M12 7C12 5.5 13 5.5 13 4" />
  </svg>
  <svg v-else-if="icon === 'blender'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <circle cx="13" cy="13" r="6" />
    <circle cx="13" cy="13" r="2" />
    <path d="M3 10L9 10M6 5L11 9" />
  </svg>
  <svg v-else-if="icon === 'figma'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <rect x="7" y="3" width="5" height="6" rx="2.5" />
    <rect x="12" y="3" width="5" height="6" rx="2.5" />
    <rect x="7" y="9" width="5" height="6" rx="2.5" />
    <circle cx="14.5" cy="12" r="2.5" />
    <path d="M9.5 15H12V18.5C12 19.9 10.9 21 9.5 21C8.1 21 7 19.9 7 18.5V17.5C7 16.1 8.1 15 9.5 15Z" />
  </svg>
  <svg v-else-if="icon === 'cascadeur'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <circle cx="12" cy="5" r="2.5" />
    <path d="M12 7.5V13.5L8 19M12 13.5L16 19M7 11H17" />
  </svg>
  <svg v-else-if="icon === 'git'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <circle cx="6" cy="6" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="6" cy="18" r="2.5" />
    <path d="M6 8.5V15.5M18 8.5C18 12.5 12 12 6 15.5" />
  </svg>
  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M9 12H15M12 9V15" />
  </svg>
</template>
