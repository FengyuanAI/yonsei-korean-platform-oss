import { defineConfig } from 'vite'
import { existsSync, readFileSync, statSync, mkdirSync, copyFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Audio packs are optional. Only same-origin media with a flat file name can be registered.
function audioIndex(): Record<string, string> {
  const file = 'public/audio/index.json'
  if (process.env.INCLUDE_LOCAL_AUDIO !== '1') return {}
  const index = JSON.parse(readFileSync(file, 'utf8'))
  if (!index || typeof index !== 'object' || Array.isArray(index)) throw Error('Invalid audio index')
  for (const [text, name] of Object.entries(index)) {
    if (
      !text.trim() ||
      typeof name !== 'string' ||
      !/^[a-z0-9_-]+\.(mp3|ogg|wav|m4a)$/i.test(name) ||
      !existsSync('public/audio/' + name) ||
      !statSync('public/audio/' + name).isFile()
    ) {
      throw Error('Invalid or missing local audio file for ' + text)
    }
  }
  return index
}

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone'
  const clips = audioIndex()
  const files = new Set(Object.values(clips))
  return {
    base: './',
    publicDir: standalone ? '.generated/standalone' : '.generated/web',
    cacheDir: 'node_modules/.vite',
    plugins: [
      {
        name: 'opt-in-local-audio',
        writeBundle(options) {
          if (!files.size || !options.dir) return
          const dir = options.dir + '/audio'
          mkdirSync(dir, { recursive: true })
          for (const name of files) copyFileSync('public/audio/' + name, dir + '/' + name)
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const path = req.url || ''
            if (!path.startsWith('/audio/') || !files.has(path.slice(7))) return next()
            const name = path.slice(7)
            const type = { mp3: 'mpeg', wav: 'wav', ogg: 'ogg', m4a: 'mp4' }[
              name.split('.').pop()!.toLowerCase()
            ]
            res.setHeader('Content-Type', 'audio/' + type)
            res.end(readFileSync('public/audio/' + name))
          })
        },
      },
      vue(),
      ...(standalone ? [viteSingleFile()] : []),
    ],
    define: { __LOCAL_CLIPS__: JSON.stringify(clips), __WEB_INK__: JSON.stringify(!standalone) },
    build: {
      outDir: standalone ? 'dist' : 'dist-web',
      chunkSizeWarningLimit: 2400,
      sourcemap: false,
    },
  }
})
