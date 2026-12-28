# Endlist

**Endlessly configurable lists, exposed through endpoints.**

[Watch the 22-second reel](https://www.youtube.com/shorts/yrkMxiecfCM) · [Download the MP4 and cover](https://github.com/dist/endlist/releases/tag/endlist-reel-01)

A film editor wants to undo a flipped picture and keep a title. A programmer wants to restore twelve petals and keep a new color. They’re asking the same question. How do you take back just one decision?

[![Two reading paths meet at Selective undo before continuing to different topics.](example/paths.svg)](example/library.edn)

Endlist gives that question one address, [two perspectives](example/library.edn) and a place in both reading paths. Follow a link to another topic, see who links back, or switch paths without losing your place. This small experiment for [THE](https://dist.net/the/) explores the linked writing that makes [Everything2](https://everything2.com/title/Links%2Bon%2BEverything2) interesting.

[Run the reader](#run-the-reader) · [Change a list](#change-a-list) · [REST](#rest) · [MCP](#mcp) · [DIST development](https://github.com/dist/development)

## Bring your own project

In [Fame](https://github.com/dist/development/blob/main/docs/project/FAME.md), Freddy’s mic moves from first in the shot list to second in the code list. The frame stays at 60. Try the [project examples](example/projects/README.md) with an animation, a circuit and a starter you can edit.

## Run the reader

Use Node.js 22.12 or newer and npm. The example works locally. It needs no account, database or API key.

```sh
git clone https://github.com/dist/endlist.git
cd endlist
npm ci --ignore-scripts
npm test
npm start
```

Open [the local reader](http://127.0.0.1:47827/) and try the following steps.

1. Start with **Inside a film**. Open **Selective undo** and read both notes.
2. Change **Reading path** to **Inside a program**. The topic stays open. The surrounding list changes.
3. Follow **The rose window**. Use your browser’s Back button to return to the same topic and path.
4. Open **View JSON** to see the data behind the page.

The two lists share five topics. The ten notes are illustrative examples written for this project. Their role labels describe viewpoints. External study links open public DIST projects.

## Change a list

Add this map inside the `:lists` vector in [library.edn](example/library.edn) and restart the reader.

```clojure
{:id "short-cut"
 :title "A short cut"
 :topics ["last-light" "selective-undo" "rose-window"]}
```

The new path appears in the menu and at `/api/lists/short-cut`. Its entries point to existing topics. Change a note once and every path sees the edit.

[The ClojureScript model](example/endlist.cljs) reads EDN with [nbb](https://github.com/babashka/nbb), checks identifiers and references, and derives backlinks and path membership. Links can form loops. Each request expands one hop, so a loop never produces an endless response.

## REST

With the reader running, these local routes accept GET requests and return JSON.

| Route | Result |
| --- | --- |
| [`/api/lists`](http://127.0.0.1:47827/api/lists) | Paths with their topic counts |
| [`/api/lists/film`](http://127.0.0.1:47827/api/lists/film) | Topics in the film path, in order |
| [`/api/topics/selective-undo`](http://127.0.0.1:47827/api/topics/selective-undo) | Notes, source, outgoing links, backlinks and paths |

The [HTTP reader](example/http.mjs) binds to `127.0.0.1` and uses port 47827 by default. Set `PORT` to choose another. Unknown identifiers return 404. Writes return 405.

## MCP

An MCP client can ask the same questions using [three local tools](example/mcp.mjs). Configure the client to launch `node` with the absolute path to `example/mcp.mjs` as its only argument. For clients using an `mcpServers` configuration, replace the example path below.

```json
{
  "mcpServers": {
    "endlist": {
      "command": "node",
      "args": ["/absolute/path/to/endlist/example/mcp.mjs"]
    }
  }
}
```

Try asking **“Where do the film and code paths meet, and how do the two notes explain selective undo?”**

| Tool | Arguments |
| --- | --- |
| `list_paths` | `{}` |
| `get_path` | `{"id":"code"}` |
| `get_topic` | `{"id":"selective-undo"}` |

The client starts its own read-only process over standard input and output. The HTTP reader can stay off. [The tests](test/endlist.test.mjs) use the official MCP client to compare every sample response with REST.

## Project history

The [2016 starting point](https://github.com/dist/endlist/tree/ee37203a8ce027286d884475b93695e2288da28f) contains the original Clojure project and development REPL. The current example runs separately. Leave the old REPL off when trying it.

The reader explores one question for THE. Can a person follow a detour and come back to exactly the right place? [Try the related Canvas study](https://github.com/dist/development/issues/1) or [report what happened in Endlist](https://github.com/dist/endlist/issues/new). This example reads a local snapshot. Collaborative writing, saved progress across devices and a hosted service remain open questions.
