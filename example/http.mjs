import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { read } from './library.mjs'

const assets = new Map()
for (const [name, type] of [['index.html', 'text/html'], ['reader.css', 'text/css'], ['reader.js', 'text/javascript']]) {
  const bytes = await readFile(new URL('./public/' + name, import.meta.url))
  assets.set(name === 'index.html' ? '/' : '/' + name, { type, bytes })
}

export function createReader() {
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'")
    res.setHeader('Cache-Control', 'no-store')
    const send = (code, data, type = 'application/json') => {
      res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' })
      res.end(type === 'application/json' ? JSON.stringify(data) : data)
    }
    if (!['127.0.0.1', 'localhost'].some(host => req.headers.host === host + ':' + req.socket.localPort))
      return send(400, { error: 'Use the local reader address' })
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET')
      return send(405, { error: 'Read only' })
    }
    const path = req.url.split('?')[0]
    if (assets.has(path)) {
      const { type, bytes } = assets.get(path)
      return send(200, bytes, type)
    }
    if (path === '/api/lists') return send(200, read('lists', null))
    const match = /^\/api\/(lists|topics)\/([a-z0-9-]+)$/.exec(path)
    const data = match && read(match[1] === 'lists' ? 'list' : 'topic', match[2])
    return data ? send(200, data) : send(404, { error: 'Not found' })
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.PORT || 47827)
  const app = createReader()
  app.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? 'Port ' + port + ' is busy. Set PORT to another free port and restart Endlist.'
      : error.message)
    process.exitCode = 1
  })
  app.listen(port, '127.0.0.1', () => console.log('Endlist • http://127.0.0.1:' + app.address().port))
}
