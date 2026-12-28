# One subject, two paths

[Endlist](../../README.md) · [Fame study](https://github.com/dist/development/blob/main/docs/project/FAME.md) · [Project guide](https://github.com/dist/development/blob/main/docs/project/ENDLIST.md)

A host application can show another side of the current object without changing the object itself. Use the same topic ID in both lists. The reader supplies the order and notes. The host retains the selected frame or measurement.

After installing the reader dependencies, run these commands from the repository root.

```sh
node example/projects/project.mjs example/projects/fame.edn
node example/projects/project.mjs example/projects/analog.edn
node example/projects/project.mjs example/projects/starter.edn
```

Each prints a JSON snapshot. [project.mjs](project.mjs) uses the ClojureScript library to check the input, then follows links and backlinks once per connected topic. Isolated topics outside all lists are omitted. Copy [starter.edn](starter.edn) and change the titles, notes and ordering to try a new project.

## Switch paths

Save this as `try.mjs` at the repository root and run `node try.mjs`.

```js
import {snapshot} from './example/projects/project.mjs'
import {move, view} from './example/projects/navigate.mjs'

const book = await snapshot('example/projects/fame.edn')
const shot = {list:'film', topic:'mic-drop', frame:60, angle:45}
const code = move(book, shot, 'code')
console.log(code.frame, code.angle, view(book, code).note.body)
```

The camera stays at 45° on frame 60. The Code note explains the motion rule. [navigate.mjs](navigate.mjs) can also run in a browser with the saved snapshot. It displays the note whose author matches the list title and falls back to the first note. If the other list lacks the current topic, the switch throws a RangeError and leaves the old position intact. Pass a fourth argument to move deliberately to another topic.

The [circuit study](analog.edn) uses Model and Circuit instead of Shot and Code. Both paths share the gain error question. Rendering, calibration, history and saving progress belong to the host application. The existing reader, REST and MCP examples keep their original dataset.
