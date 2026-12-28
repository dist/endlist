import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot} from '../example/projects/project.mjs'
import {view, move} from '../example/projects/navigate.mjs'

const cases = [
  ['fame','mic-drop',{frame:60,angle:45}],
  ['analog','gain',{measurement:17}],
  ['starter','timing',{cue:7500}]
]
for (const [name,topic,state] of cases) {
  test(name+' preserves position on a round trip', async () => {
    const book = await snapshot(new URL('../example/projects/'+name+'.edn',import.meta.url))
    const [from,to] = book.lists
    const start = Object.freeze({list:from.id,topic,...state})
    const next = move(book,start,to.id)
    assert.equal(view(book,next).topic.id,topic)
    assert.equal(view(book,next).note.by,to.title)
    assert.notEqual(from.topics.findIndex(t=>t.id===topic),to.topics.findIndex(t=>t.id===topic))
    assert.deepEqual(move(book,next,from.id),start)
    assert.equal(new Set(book.topics.map(t=>t.id)).size,book.topics.length)
    assert.throws(()=>move(book,start,'missing'),RangeError)
    to.topics = to.topics.filter(t=>t.id!==topic)
    assert.throws(()=>move(book,start,to.id),RangeError)
  })
}
