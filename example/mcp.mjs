import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { read } from './library.mjs'

const server = new McpServer({ name: 'endlist', version: '0.1.0' })
const id = z.string().min(1).max(128).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const annotations = { readOnlyHint: true, openWorldHint: false }

function register(name, description, action) {
  const inputSchema = action === 'lists' ? {} : { id }
  server.registerTool(name, { description, inputSchema, annotations }, (args) => {
    const result = read(action, args.id)
    if (!result) return { isError: true, content: [{ type: 'text', text: 'Unknown ' + action }] }
    return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result }
  })
}

register('list_paths', 'List all reading paths and their topic counts.', 'lists')
register('get_path', 'Read one path by id, including the topics in reading order.', 'list')
register('get_topic', 'Read a topic by id, with notes, links, backlinks and paths.', 'topic')
await server.connect(new StdioServerTransport())
