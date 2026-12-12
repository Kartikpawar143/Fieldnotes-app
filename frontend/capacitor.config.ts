import type { CapacitorConfig } from '@capacitor/cli'
import { env } from 'node:process'

const liveUrl = env.CAPACITOR_SERVER_URL?.trim()
let productionServer: CapacitorConfig['server']

if (liveUrl) {
  const parsedUrl = new URL(liveUrl)
  if (parsedUrl.protocol !== 'https:' || parsedUrl.pathname !== '/' || parsedUrl.search || parsedUrl.hash) {
    throw new Error('CAPACITOR_SERVER_URL must be an HTTPS origin, for example https://fieldnotes.example.com')
  }

  productionServer = {
    url: parsedUrl.origin,
    cleartext: false,
  }
}

const config: CapacitorConfig = {
  appId: 'com.fieldnotes.app',
  appName: 'Fieldnotes',
  webDir: 'dist',
  ...(productionServer ? { server: productionServer } : {}),
}

export default config
