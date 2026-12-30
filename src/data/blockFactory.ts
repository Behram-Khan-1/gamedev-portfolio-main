import type { ContentBlock } from './types'

export type BlockKindKey =
  | 'prose'
  | 'slides'
  | 'imageHeading'
  | 'gallery'
  | 'coreLoop'
  | 'pillars'
  | 'decision'
  | 'metrics'
  | 'systemCard'
  | 'flow'
  | 'code'
  | 'features'
  | 'embed'
  | 'postmortem'
  | 'quote'
  | 'linkCta'

export interface BlockPaletteItem {
  key: BlockKindKey
  label: string
  hint: string
  contexts: ('design' | 'systems' | 'journal')[]
}

export const BLOCK_PALETTE: BlockPaletteItem[] = [
  { key: 'prose', label: 'Text / Section', hint: 'Heading + paragraphs', contexts: ['design', 'systems', 'journal'] },
  { key: 'slides', label: 'TL;DR Slides', hint: 'Image carousel + dots + text', contexts: ['design', 'systems', 'journal'] },
  { key: 'imageHeading', label: 'Image + Heading', hint: 'Full uncropped / Excel', contexts: ['design', 'systems', 'journal'] },
  { key: 'gallery', label: 'Gallery', hint: 'Wide / pair / phones', contexts: ['design', 'systems', 'journal'] },
  { key: 'coreLoop', label: 'Core Loop', hint: '4-step player loop', contexts: ['design'] },
  { key: 'pillars', label: 'Design Pillars', hint: 'Rule cards', contexts: ['design'] },
  { key: 'decision', label: 'Decision Card', hint: 'Problem → Result', contexts: ['design', 'systems'] },
  { key: 'metrics', label: 'Metrics Strip', hint: 'Playtest / perf stats', contexts: ['design', 'systems', 'journal'] },
  { key: 'systemCard', label: 'System Card', hint: 'GIF + script tags', contexts: ['systems'] },
  { key: 'flow', label: 'State Flow', hint: 'Node chain + diagram', contexts: ['systems'] },
  { key: 'code', label: 'Code Snippet', hint: 'Collapsible + why note', contexts: ['systems'] },
  { key: 'features', label: 'Feature List', hint: 'Bullet checklist', contexts: ['design', 'systems', 'journal'] },
  { key: 'embed', label: 'Video / Embed', hint: 'YouTube / itch.io', contexts: ['design', 'systems', 'journal'] },
  { key: 'postmortem', label: 'Postmortem', hint: 'Good vs. change', contexts: ['design', 'systems'] },
  { key: 'quote', label: 'Quote / Callout', hint: 'Pull quote', contexts: ['design', 'systems', 'journal'] },
  { key: 'linkCta', label: 'Link Button', hint: 'External CTA', contexts: ['design', 'systems', 'journal'] }
]

export function createBlock(key: BlockKindKey, context: 'design' | 'systems' | 'journal' = 'design'): ContentBlock {
  const id = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  switch (key) {
    case 'prose':
      return { id, type: 'prose', eyebrow: 'Section', title: 'New Heading', paragraphs: ['Write your paragraph here...'] }
    case 'slides':
      return {
        id,
        type: 'slides',
        eyebrow: 'TL;DR / Crux',
        title: 'Quick Summary',
        showImages: true,
        fit: 'contain',
        slides: [
          { imageUrl: '', title: 'Slide 1 — The Concept', text: 'One-sentence summary of the game and core mechanic.' },
          { imageUrl: '', title: 'Slide 2 — Key Finding', text: 'What playtesting or building this taught you.' },
          { imageUrl: '', title: 'Slide 3 — Tech & Result', text: 'What systems you engineered and the outcome.' }
        ]
      }
    case 'imageHeading':
      return {
        id,
        type: 'gallery',
        eyebrow: 'Screenshot / Data',
        title: 'Custom Image Heading',
        description: '',
        layout: 'wide',
        fit: 'contain',
        items: [{ url: '', caption: 'Click image to view fullscreen' }]
      }
    case 'gallery':
      return { id, type: 'gallery', eyebrow: 'Gallery', title: 'Screenshots', description: '', layout: 'pair', fit: 'cover', items: [{ url: '', caption: '' }] }
    case 'coreLoop':
      return {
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
    case 'pillars':
      return {
        id,
        type: 'pillars',
        eyebrow: 'Design Pillars',
        title: 'Rules Every Decision Served',
        items: [
          { title: 'Pillar 1', detail: 'Short rule.' },
          { title: 'Pillar 2', detail: 'Short rule.' }
        ]
      }
    case 'decision':
      return {
        id,
        type: 'decision',
        eyebrow: context === 'systems' ? 'Engineering Decision' : 'Design Decision',
        title: 'Decision Headline',
        tag: context === 'systems' ? 'Architecture' : 'Gameplay',
        problem: '',
        options: '',
        decision: '',
        result: ''
      }
    case 'features':
      return { id, type: 'features', eyebrow: 'Features', title: 'Key Highlights', items: ['First highlight'] }
    case 'metrics':
      return {
        id,
        type: 'metrics',
        eyebrow: 'Metrics',
        title: 'By the Numbers',
        items: [{ value: '60 FPS', label: 'Target Frame Rate' }]
      }
    case 'systemCard':
      return {
        id,
        type: 'systemCard',
        eyebrow: 'System',
        badge: 'Core System',
        title: 'System Name',
        description: 'Explain what this system does and how it stays modular.',
        mediaUrl: '',
        tags: ['Unity', 'C#']
      }
    case 'flow':
      return {
        id,
        type: 'flow',
        eyebrow: 'State Machine',
        title: 'System Flow',
        description: '',
        nodes: [{ label: 'Idle' }, { label: 'Active', highlight: true }, { label: 'Complete' }]
      }
    case 'code':
      return {
        id,
        type: 'code',
        eyebrow: 'Code Walkthrough',
        title: 'Code Highlight',
        fileLabel: 'ExampleSystem.cs',
        code: '// Paste your snippet here\n',
        whyNote: '',
        openByDefault: false
      }
    case 'embed':
      return { id, type: 'embed', eyebrow: 'Video', title: 'Gameplay Video', url: '' }
    case 'postmortem':
      return { id, type: 'postmortem', eyebrow: 'Postmortem', title: 'Lessons Learned', wentWell: [''], doDifferently: [''] }
    case 'quote':
      return { id, type: 'quote', text: 'Key takeaway or quote...', attribution: '' }
    case 'linkCta':
      return { id, type: 'linkCta', label: 'Open Link', url: 'https://', note: '' }
  }
}
