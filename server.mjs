import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import predictRoute from './api/predict.js'

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  }).end(JSON.stringify(body))
}

export async function handleRequest(request, response) {
  const path = request.url.split('?')[0]
  if (path === '/api/predict') {
    const headers = new Headers()
    const contentType = request.headers['content-type']
    if (contentType) headers.set('content-type', contentType)
    const init = { method: request.method, headers }
    if (request.method === 'POST') {
      init.body = request
      init.duplex = 'half'
    }
    const result = await predictRoute.fetch(new Request('http://localhost/api/predict', init))
    return response.writeHead(result.status, Object.fromEntries(result.headers))
      .end(await result.text())
  }

  const asset = /^\/assets\/[\w-]+\.(js|css)$/.exec(path)
  if (request.method === 'GET' && (path === '/' || asset)) {
    const file = path === '/' ? 'index.html' : path.slice(1)
    const contentType = { js: 'text/javascript', css: 'text/css' }[asset?.[1]] || 'text/html'
    try {
      const body = await readFile(new URL(`./dist/${file}`, import.meta.url))
      return response.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` }).end(body)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      if (path === '/') return sendJson(response, 503, { error: 'Run npm run build before opening the app.' })
    }
  }

  return sendJson(response, 404, { error: 'Page not found.' })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 8000)
  createServer((request, response) => {
    handleRequest(request, response).catch(() => {
      if (!response.headersSent && !response.destroyed) {
        sendJson(response, 500, { error: 'The server could not complete the request.' })
      }
    })
  }).listen(port, '127.0.0.1', () => console.log(`Open http://127.0.0.1:${port}`))
}
