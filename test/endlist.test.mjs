import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { buildLibrary, read } from '../example/library.mjs'
import { createReader } from '../example/http.mjs'

const edn = await readFile(new URL('../example/library.edn', import.meta.url), 'utf8')
const all = () => read('lists', null).lists

test('one shared topic has two voices and belongs to two ordered paths', () => {
  assert.deepEqual(all().map(p => p.id), ['film', 'code'])
  const item = read('topic', 'selective-undo')
  assert.deepEqual(item.notes.map(n => n.by), ['Film editor', 'Programmer'])
  for (const list of item.lists) assert.equal(read('list', list.id).topics[1].id, item.id)
  assert.deepEqual(item.lists.map(l => l.id), ['film', 'code'])
  assert.notEqual(read('list', 'film').topics[0].id, read('list', 'code').topics[0].id)
})

test('every path resolves and every link has a finite, reciprocal backlink', () => {
  for (const path of all()) {
    const list = read('list', path.id)
    assert.equal(list.topics.length, path.count)
    for (const ref of list.topics) {
      const topic = read('topic', ref.id)
      assert.equal(topic.title, ref.title)
      for (const link of topic.links) {
        assert.deepEqual(Object.keys(link).sort(), ['id', 'title'])
        assert.ok(read('topic', link.id).backlinks.some(b => b.id === topic.id))
      }
      for (const prev of topic.backlinks) {
        assert.ok(read('topic', prev.id).links.some(l => l.id === topic.id))
      }
    }
  }
})

test('an EDN-only change creates another path without copying a writeup', () => {
  const other = buildLibrary(edn.replace(/:lists\s+\[/, ':lists [{:id "short" :title "A short path" :topics ["selective-undo"]} '))
  assert.equal(other('list', 'short').topics[0].title, 'Selective undo')
  assert.equal(other('topic', 'selective-undo').lists.length, 3)
  assert.equal(read('topic', 'selective-undo').lists.length, 2)
})

test('malformed libraries fail early', () => {
  assert.throws(() => buildLibrary(edn.replace('"last-light"', '"missing"')), /reference/i)
  assert.throws(() => buildLibrary(edn.replace(':id "code"', ':id "film"')), /Duplicate/)
  assert.throws(() => buildLibrary(edn.replace('https://', 'file://')), /HTTPS/)
  assert.throws(() => buildLibrary(edn.replace(':by "Film editor"', ':by ""')), /note/)
})

async function withReader(t) {
  const server = createReader()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  return 'http://127.0.0.1:' + server.address().port
}

test('the local reader only serves the intended files and GET routes', async t => {
  const url = await withReader(t)
  for (const path of ['/', '/reader.css', '/reader.js']) assert.equal((await fetch(url + path)).status, 200)
  for (const path of ['/library.edn', '/api/topics/unknown', '/api/lists/missing', '/api/topics/%2f', '/.git/config']) {
    assert.equal((await fetch(url + path)).status, 404)
  }
  const rejected = await fetch(url + '/api/lists', { method: 'POST' })
  assert.equal(rejected.status, 405)
  assert.equal(rejected.headers.get('allow'), 'GET')
})

test('a real MCP client and HTTP reader agree on every path and topic', { timeout: 20000 }, async t => {
  const url = await withReader(t)
  const client = new Client({ name: 'reader-test', version: '1.0.0' })
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('../example/mcp.mjs', import.meta.url))],
    cwd: fileURLToPath(new URL('../test/', import.meta.url))
  })
  t.after(() => client.close())
  await client.connect(transport)
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(x => x.name).sort(), ['get_path', 'get_topic', 'list_paths'])
  assert.ok(tools.every(x => x.annotations.readOnlyHint))
  async function compare(path, name, args) {
    const expected = await (await fetch(url + '/api/' + path)).json()
    const actual = await client.callTool({ name, arguments: args })
    assert.ok(!actual.isError)
    assert.deepEqual(actual.structuredContent, expected)
    assert.deepEqual(JSON.parse(actual.content[0].text), expected)
    return expected
  }
  const catalog = await compare('lists', 'list_paths', {})
  const ids = new Set()
  for (const { id } of catalog.lists) {
    const path = await compare('lists/' + id, 'get_path', { id })
    path.topics.forEach(topic => ids.add(topic.id))
  }
  assert.equal(ids.size, 5)
  for (const id of ids) await compare('topics/' + id, 'get_topic', { id })
  const miss = await client.callTool({ name: 'get_topic', arguments: { id: 'unknown' } })
  assert.ok(miss.isError)
})
