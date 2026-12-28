const el = (tag, text, className) => {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  if (className) node.className = className
  return node
}

const page = document.querySelector('#page')
const menu = document.querySelector('#path')
const steps = document.querySelector('#steps')
const api = document.querySelector('#api')
const number = n => String(n).padStart(2, '0')
const address = (list, topic) => '#' + list + '/' + topic
const data = async path => {
  const response = await fetch('/api/' + path)
  if (!response.ok) throw new Error('Missing entry')
  return response.json()
}
const anchor = (text, href, style) => {
  const a = el('a', text, style)
  a.href = href
  return a
}

// Each drawing uses only fixed geometry. Text and URLs from the library stay out of SVG.
function drawing(id) {
  const art = el('div', null, 'art')
  art.setAttribute('aria-hidden', 'true')
  const petals = Array.from({ length: 12 }, (_, i) =>
    '<ellipse cx="60" cy="37" rx="10" ry="30" transform="rotate(' + i * 30 + ' 60 60)"/>').join('')
  const symbols = {
    'rose-window': petals,
    'last-light': '<circle cx="68" cy="41" r="15" fill="#f1a278" stroke="none"/><path d="M4 63H116 M8 58L38 26 64 57 90 36 112 58 M12 69L39 95 64 69 88 86 108 69 M25 77H97 M40 87H80 M53 97H67"/>',
    'selective-undo': '<path d="M45 33H77A32 32 0 1 1 77 97H31 M55 18L40 33 55 48 M74 84H43A32 32 0 1 1 43 20H80 M64 68L80 84 64 100"/><circle cx="59" cy="58" r="7" fill="#f1a278" stroke="none"/>',
    'return-point': '<circle cx="60" cy="60" r="42"/><circle cx="60" cy="60" r="34"/><path d="M60 32V60L84 74"/><circle cx="60" cy="60" r="5" fill="#f1a278"/>',
    'edit-history': '<path d="M15 40L60 16 105 40 60 64Z M15 61L60 85 105 61 M15 82L60 106 105 82"/><circle cx="60" cy="40" r="7" fill="#f1a278" stroke="none"/>'
  }
  art.innerHTML = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="60" cy="60" r="59" fill="#ede9fc" stroke="none"/>' +
    (Object.hasOwn(symbols, id) ? symbols[id] : petals) + '</svg>'
  return art
}

let lists, selected, ticket = 0
function linkRow(label, items, makeLink) {
  if (!items.length) return
  const row = el('div', null, 'links')
  row.append(el('h2', label), ...items.map(makeLink))
  page.append(row)
}

async function openTopic() {
  const current = ++ticket
  try {
    const [listId, topicId] = location.hash.slice(1).split('/')
    const path = lists.find(l => l.id === listId) || lists[0]
    const list = await data('lists/' + path.id)
    const id = topicId && /^[a-z0-9-]+$/.test(topicId) ? topicId : list.topics[0].id
    const item = await data('topics/' + id)
    if (current !== ticket) return
    selected = item
    menu.value = path.id
    if (location.hash !== address(path.id, item.id)) {
      history.replaceState(null, '', address(path.id, item.id))
    }
    const position = list.topics.findIndex(t => t.id === id)
    const href = t => address(path.id, t.id)
    steps.replaceChildren(...list.topics.map((t, index) => {
      const a = anchor(t.title, href(t))
      a.prepend(el('span', number(index + 1), 'number'))
      if (t.id === id) a.setAttribute('aria-current', 'page')
      return a
    }))
    document.title = item.title + ' · Endlist'
    api.href = '/api/topics/' + item.id
    const heading = el('div', null, 'title')
    const title = el('div')
    const counter = position < 0 ? 'Beyond this path' : 'Topic ' + number(position + 1) + ' / ' + number(list.topics.length)
    title.append(el('span', counter, 'label eyebrow'), el('h1', item.title))
    heading.append(title, drawing(item.id))
    page.replaceChildren(heading, el('p', item.question, 'question'))
    for (const note of item.notes) {
      const section = el('section')
      section.append(el('h2', note.by), el('p', note.body))
      page.append(section)
    }
    if (item.source) page.append(anchor(item.source.label + ' ↗', item.source.url, 'source'))
    linkRow('Explore', item.links, t => anchor(t.title, href(t)))
    linkRow('Linked from', item.backlinks, t => anchor(t.title, href(t)))
    linkRow('Paths', item.lists, p => p.id === path.id ? el('span', p.title) : anchor(p.title, address(p.id, item.id)))
    if (current > 1) {
      page.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  } catch {
    if (ticket === current) page.replaceChildren(el('h1', 'Topic unavailable'), anchor('Return to the library', '/'))
  }
}

try {
  lists = (await data('lists')).lists
  for (const path of lists) menu.add(new Option(path.title, path.id))
  menu.addEventListener('change', () => {
    const shared = selected?.lists.some(list => list.id === menu.value)
    location.hash = shared ? address(menu.value, selected.id) : menu.value
  })
  window.addEventListener('hashchange', openTopic)
  await openTopic()
} catch {
  page.textContent = 'Could not open the local library. Check the reader and reload.'
}
