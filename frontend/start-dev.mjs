import { createServer, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const env = loadEnv('development', process.cwd(), 'VITE_')
const animeResolver = {
  name: 'animejs-offline-fallback',
  enforce: 'pre',
  async resolveId(source, importer) {
    if (source !== 'animejs') return null
    const installed = await this.resolve(source, importer, { skipSelf: true })
    if (installed) return installed
    const sourceRoot = importer?.slice(0, importer.lastIndexOf('/src/'))
    return sourceRoot ? `${sourceRoot}/src/lib/animeFallback.ts` : null
  },
}

function readCliFlag(flag) {
  const index = process.argv.indexOf(flag)
  if (index !== -1 && index + 1 < process.argv.length) return process.argv[index + 1]
  const prefix = `${flag}=`
  const match = process.argv.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length) : undefined
}

const host = readCliFlag('--host') ?? process.env.FRONTEND_HOST ?? '127.0.0.1'
const port = Number(readCliFlag('--port') ?? process.env.FRONTEND_PORT ?? 5173)

const server = await createServer({
  configFile: false,
  cacheDir: join(tmpdir(), `fieldnotes-vite-cache-${process.pid}`),
  plugins: [react(), animeResolver],
  server: {
    host,
    port,
    strictPort: true,
    proxy: { '/api': env.VITE_API_PROXY ?? 'http://127.0.0.1:8000' },
  },
})

await server.listen()
server.printUrls()
