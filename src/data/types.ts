export type GameCategory = 'games' | 'systems' | 'jams' | 'apps'
export type GamePageMode = 'both' | 'design' | 'systems'
export type JournalCategory = 'startup' | 'life' | 'blog'
export type JournalCardStyle = 'overlay' | 'paper'

export interface LinkItem {
  label: string
  url: string
  style?: 'primary' | 'secondary' | 'accent'
}

export interface ToolItem {
  name: string
  icon: 'unity' | 'unreal' | 'csharp' | 'java' | 'blender' | 'figma' | 'cascadeur' | 'git' | 'cpp' | 'dotnet' | 'python' | 'sql' | 'code'
}

export interface CraftCard {
  title: string
  description: string
}

export interface StartupSubItem {
  label: string
  url: string
  external?: boolean
}

export interface SiteConfig {
  brandInitials: string
  brandName: string
  paperTexture: string
  heroLayout: 'split' | 'poster'
  eyebrowStatus: string
  heroHeadlineLine1: string
  heroHeadlineHighlight: string
  heroHeadlineLine3: string
  heroSub: string
  mascotCustomImage: string
  mascotSpeechLines: string[]
  email: string
  githubUrl: string
  linkedinUrl: string
  itchUrl: string
  resumePdfUrl: string
  aboutPhotoUrl: string
  aboutParagraphs: string[]
  craftCards: CraftCard[]
  tools: ToolItem[]
  startup: {
    enabled: boolean
    badge: string
    name: string
    summary: string
    logoUrl: string
    websiteUrl: string
    subItems: StartupSubItem[]
  }
  footerHeadline: string
  footerSub: string
}

/* Reusable Modular Case-Study & Journal Blocks */
export type ContentBlock =
  | { id: string; type: 'prose'; eyebrow?: string; title?: string; paragraphs: string[] }
  | { id: string; type: 'coreLoop'; eyebrow?: string; title?: string; steps: { num: string; title: string; detail: string }[] }
  | { id: string; type: 'pillars'; eyebrow?: string; title?: string; items: { title: string; detail: string }[] }
  | {
      id: string
      type: 'decision'
      eyebrow?: string
      title: string
      tag?: string
      problem: string
      options: string
      decision: string
      result: string
      beforeMedia?: string
      beforeCaption?: string
      afterMedia?: string
      afterCaption?: string
    }
  | {
      id: string
      type: 'features'
      eyebrow?: string
      title?: string
      items: string[]
    }
  | {
      id: string
      type: 'metrics'
      eyebrow?: string
      title?: string
      description?: string
      items: { value: string; label: string }[]
    }
  | {
      id: string
      type: 'systemCard'
      eyebrow?: string
      badge?: string
      title: string
      description: string
      mediaUrl?: string
      tags: string[]
    }
  | {
      id: string
      type: 'flow'
      eyebrow?: string
      title?: string
      description?: string
      nodes: { label: string; highlight?: boolean }[]
      diagramUrl?: string
      diagramCaption?: string
    }
  | {
      id: string
      type: 'code'
      eyebrow?: string
      title?: string
      fileLabel: string
      language?: string
      code: string
      whyNote?: string
      openByDefault?: boolean
    }
  | {
      id: string
      type: 'slides'
      eyebrow?: string
      title?: string
      showImages?: boolean
      fit?: 'contain' | 'cover'
      slides: { imageUrl?: string; title?: string; text: string }[]
    }
  | {
      id: string
      type: 'gallery'
      eyebrow?: string
      title?: string
      description?: string
      layout: 'wide' | 'pair' | 'phones'
      fit?: 'cover' | 'contain'
      items: { url: string; caption?: string }[]
    }
  | {
      id: string
      type: 'embed'
      eyebrow?: string
      title?: string
      url: string
      caption?: string
    }
  | {
      id: string
      type: 'postmortem'
      eyebrow?: string
      title?: string
      wentWell: string[]
      doDifferently: string[]
    }
  | {
      id: string
      type: 'quote'
      text: string
      attribution?: string
    }
  | {
      id: string
      type: 'linkCta'
      label: string
      url: string
      note?: string
    }

export interface DevlogEntry {
  id: string
  date: string
  title: string
  body: string
  mediaUrl?: string
}

export interface GameProject {
  id: string
  slug: string
  title: string
  tagline: string
  category: GameCategory
  year: string
  status: string
  company?: string
  featured: boolean
  published: boolean
  accentColor: string
  coverMedia: string
  mediaKind: 'image' | 'gif' | 'video'
  coverOrientation?: 'landscape' | 'portrait'
  tags: string[]
  specs: {
    role: string
    engine: string
    teamSize: string
    timeline: string
    platform: string
  }
  links: LinkItem[]
  pageMode: GamePageMode
  devlogEnabled: boolean
  designBlocks: ContentBlock[]
  systemsBlocks: ContentBlock[]
  devlogEntries: DevlogEntry[]
}

export interface JournalPost {
  id: string
  slug: string
  title: string
  category: JournalCategory
  date: string
  readTime: string
  excerpt: string
  cardStyle: JournalCardStyle
  coverImage: string
  published: boolean
  blocks: ContentBlock[]
}

export interface ResumeData {
  summary: string[]
  pdfUrl: string
  photoUrl: string
  experience: {
    role: string
    company: string
    period: string
    description: string
    tags: string[]
  }[]
  education: {
    degree: string
    school: string
    period: string
    highlights: string[]
  }[]
  awards: string[]
  volunteering: {
    title: string
    description: string
  }[]
  skillGroups: {
    title: string
    items: { name: string; level: number }[]
  }[]
}
