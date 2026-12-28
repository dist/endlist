import {buildLibrary} from '../library.mjs'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

// Endlist owns the meaning of lists, links, notes and backlinks.
// Capture the reachable portion for an offline project, including cycles.
export async function snapshot(file) {
  const read=buildLibrary(await readFile(file,'utf8'))
  const lists=read('lists').lists.map(l=>read('list',l.id))
  const queue=new Set(lists.flatMap(l=>l.topics.map(t=>t.id)))
  const topics=[]
  for(const id of queue){
    const t=read('topic',id)
    topics.push(t)
    for(const other of [...t.links,...t.backlinks])queue.add(other.id)
  }
  return {lists,topics}
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!process.argv[2])throw Error('Pass an Endlist .edn file')
  console.log(JSON.stringify(await snapshot(process.argv[2]),null,2))
}
