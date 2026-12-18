import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import fs from 'node:fs'
import path from 'node:path'

const ALLOWED_TARGETS = new Set(['site', 'games', 'journal', 'resume'])
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.mp4', '.webm', '.pdf'])

function localEditorApiPlugin(): Plugin {
  return {
    name: 'local-editor-api',
    apply: 'serve',
    configureServer(server) {
      const readBody = (req: NodeJS.ReadableStream): Promise<string> =>
        new Promise((resolve, reject) => {
          const chunks: Buffer[] = []
          req.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
          req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
          req.on('error', reject)
        })

      server.middlewares.use('/__editor/save', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        try {
          const raw = await readBody(req)
          const payload = JSON.parse(raw) as { target?: string; data?: unknown }
          if (!payload.target || !ALLOWED_TARGETS.has(payload.target)) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'Invalid target' }))
            return
          }
          const outPath = path.resolve(process.cwd(), 'src', 'data', `${payload.target}.json`)
          fs.mkdirSync(path.dirname(outPath), { recursive: true })
          fs.writeFileSync(outPath, JSON.stringify(payload.data, null, 2) + '\n', 'utf8')
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, file: `src/data/${payload.target}.json` }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: String(err) }))
        }
      })

      server.middlewares.use('/__editor/upload', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        try {
          const raw = await readBody(req)
          const payload = JSON.parse(raw) as { filename?: string; dataUrl?: string }
          if (!payload.filename || !payload.dataUrl) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'Missing filename or dataUrl' }))
            return
          }
          const ext = path.extname(payload.filename).toLowerCase()
          if (!ALLOWED_EXTS.has(ext)) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: `Unsupported file type: ${ext}` }))
            return
          }
          const baseName = path
            .basename(payload.filename, ext)
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'asset'
          const safeName = `${Date.now()}-${baseName}${ext}`
          const match = payload.dataUrl.match(/^data:[^;]+;base64,(.+)$/)
          if (!match) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'Invalid data URL' }))
            return
          }
          const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads')
          fs.mkdirSync(uploadsDir, { recursive: true })
          fs.writeFileSync(path.join(uploadsDir, safeName), Buffer.from(match[1], 'base64'))
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, url: `/uploads/${safeName}` }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: String(err) }))
        }
      })
    }
  }
}

export default defineConfig({
  plugins: [vue(), localEditorApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
})
