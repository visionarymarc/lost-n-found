import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Overrides process variables only. The developer's existing .env stays untouched.
const child = spawn(process.execPath, [
  fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url)),
  '--host', '127.0.0.1', '--port', '5174', '--strictPort',
], {
  cwd: fileURLToPath(new URL('../lostnfound-website/', import.meta.url)),
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_FIREBASE_APIKEY: 'demo-api-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'demo-lost-n-found.firebaseapp.com',
    VITE_FIREBASE_PROJECTID: 'demo-lost-n-found',
    VITE_FIREBASE_APPID: 'demo-app-id',
    VITE_FIREBASE_STORAGE_BUCKET: 'demo-lost-n-found.appspot.com',
    VITE_FIREBASE_MESSAGING_SENDERID: '',
    VITE_FIREBASE_MEASUREMENTID: '',
    VITE_FIREBASE_USE_EMULATORS: 'true',
  },
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
child.on('exit', code => { process.exitCode = code ?? 0 })
child.on('error', error => { console.error(error.message); process.exitCode = 1 })
