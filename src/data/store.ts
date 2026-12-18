import { reactive } from 'vue'
import siteJson from './site.json'
import gamesJson from './games.json'
import journalJson from './journal.json'
import resumeJson from './resume.json'
import type { GameProject, JournalPost, ResumeData, SiteConfig } from './types'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export const portfolioStore = reactive({
  site: clone(siteJson) as SiteConfig,
  games: clone(gamesJson) as GameProject[],
  journal: clone(journalJson) as JournalPost[],
  resume: clone(resumeJson) as ResumeData
})

export async function saveTargetToRepo(
  target: 'site' | 'games' | 'journal' | 'resume'
): Promise<{ ok: boolean; message: string }> {
  if (!import.meta.env.DEV) {
    return { ok: false, message: 'Saving directly to repo is only available in local dev mode.' }
  }
  try {
    const res = await fetch('/__editor/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, data: portfolioStore[target] })
    })
    const json = (await res.json()) as { ok?: boolean; file?: string; error?: string }
    if (!res.ok || !json.ok) {
      return { ok: false, message: json.error || 'Failed to save file.' }
    }
    return { ok: true, message: `Saved ${json.file}` }
  } catch (err) {
    return { ok: false, message: String(err) }
  }
}

export async function uploadAssetToRepo(
  file: File
): Promise<{ ok: boolean; url?: string; message: string }> {
  if (!import.meta.env.DEV) {
    return { ok: false, message: 'Uploads are only available in local dev mode.' }
  }
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    const res = await fetch('/__editor/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, dataUrl })
    })
    const json = (await res.json()) as { ok?: boolean; url?: string; error?: string }
    if (!res.ok || !json.ok || !json.url) {
      return { ok: false, message: json.error || 'Upload failed.' }
    }
    return { ok: true, url: json.url, message: `Uploaded ${json.url}` }
  } catch (err) {
    return { ok: false, message: String(err) }
  }
}

export function exportAllJson(): void {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          site: portfolioStore.site,
          games: portfolioStore.games,
          journal: portfolioStore.journal,
          resume: portfolioStore.resume
        },
        null,
        2
      )
    ],
    { type: 'application/json' }
  )
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'portfolio-backup.json'
  a.click()
  URL.revokeObjectURL(url)
}

export function toYouTubeEmbedUrl(raw: string): string | null {
  if (!raw) return null
  // Also handles broken legacy URLs like "https://www.youtube.com/embed/https://youtu.be/ID"
  const match =
    raw.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/) ||
    raw.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) ||
    raw.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/)
  if (!match) return null
  return `https://www.youtube.com/embed/${match[1]}`
}
