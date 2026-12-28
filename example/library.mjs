import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadFile } from 'nbb'

// Only the bundled ClojureScript program is executable. Library content is EDN data.
export const buildLibrary = await loadFile(fileURLToPath(new URL('./endlist.cljs', import.meta.url)))
export const read = buildLibrary(await readFile(new URL('./library.edn', import.meta.url), 'utf8'))
