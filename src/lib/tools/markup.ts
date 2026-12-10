// ---------------------------------------------------------------------------
// HTML tokenizer and tree
// ---------------------------------------------------------------------------

export type MarkupIssue = { message: string; line: number }

export type HtmlAttr = { name: string; value: string | null }
export type HtmlTag = { name: string; raw: string; attrs: HtmlAttr[]; selfClosing: boolean }

export type HtmlToken =
  | { type: 'text'; text: string; line: number }
  | { type: 'start'; tag: HtmlTag; line: number }
  | { type: 'end'; name: string; raw: string; line: number }
  | { type: 'comment'; text: string; line: number }
  | { type: 'decl'; text: string; line: number }

export type HtmlNode =
  | { type: 'element'; name: string; tag: HtmlTag | null; attrs: HtmlAttr[]; children: HtmlNode[] }
  | { type: 'text'; text: string }
  | { type: 'comment'; text: string }
  | { type: 'decl'; text: string }

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
])

const RAWTEXT_ELEMENTS = new Set(['script', 'style', 'textarea', 'title', 'xmp'])

function scanTagEnd(input: string, start: number): number {
  let k = start + 1
  let quote: string | null = null
  while (k < input.length) {
    const ch = input[k]
    if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (ch === '>') {
      return k
    }
    k++
  }
  return -1
}

function parseStartTag(raw: string): HtmlTag {
  let inner = raw.slice(1)
  if (inner.endsWith('>')) inner = inner.slice(0, -1)
  let selfClosing = false
  if (inner.endsWith('/')) {
    selfClosing = true
    inner = inner.slice(0, -1)
  }
  const nameMatch = /^[A-Za-z][^\s/>]*/.exec(inner)
  const name = nameMatch ? nameMatch[0] : ''
  const attrs: HtmlAttr[] = []
  let k = name.length
  while (k < inner.length) {
    while (k < inner.length && /\s/.test(inner[k])) k++
    if (k >= inner.length) break
    const nameStart = k
    while (k < inner.length && !/[\s=/>]/.test(inner[k])) k++
    const attrName = inner.slice(nameStart, k)
    if (!attrName) {
      k++
      continue
    }
    while (k < inner.length && /\s/.test(inner[k])) k++
    let value: string | null = null
    if (inner[k] === '=') {
      k++
      while (k < inner.length && /\s/.test(inner[k])) k++
      const quote = inner[k]
      if (quote === '"' || quote === "'") {
        k++
        const close = inner.indexOf(quote, k)
        const end = close === -1 ? inner.length : close
        value = inner.slice(k, end)
        k = close === -1 ? inner.length : close + 1
      } else {
        const valueStart = k
        while (k < inner.length && !/[\s>]/.test(inner[k])) k++
        value = inner.slice(valueStart, k)
      }
    }
    attrs.push({ name: attrName, value })
  }
  return { name, raw, attrs, selfClosing }
}

export function tokenizeHtml(input: string): { tokens: HtmlToken[]; errors: MarkupIssue[] } {
  const tokens: HtmlToken[] = []
  const errors: MarkupIssue[] = []
  let i = 0
  let line = 1

  const countLines = (from: number, to: number) => {
    for (let k = from; k < to; k++) if (input[k] === '\n') line++
  }

  while (i < input.length) {
    const lt = input.indexOf('<', i)
    if (lt === -1) {
      tokens.push({ type: 'text', text: input.slice(i), line })
      countLines(i, input.length)
      break
    }
    if (lt > i) {
      tokens.push({ type: 'text', text: input.slice(i, lt), line })
      countLines(i, lt)
      i = lt
    }
    const startLine = line

    if (input.startsWith('<!--', i)) {
      const close = input.indexOf('-->', i + 4)
      const end = close === -1 ? input.length : close + 3
      if (close === -1) errors.push({ message: 'Unterminated HTML comment', line: startLine })
      tokens.push({ type: 'comment', text: input.slice(i, end), line: startLine })
      countLines(i, end)
      i = end
      continue
    }
    if (input.startsWith('<!', i) || input.startsWith('<?', i)) {
      const close = input.indexOf('>', i + 2)
      const end = close === -1 ? input.length : close + 1
      tokens.push({ type: 'decl', text: input.slice(i, end), line: startLine })
      countLines(i, end)
      i = end
      continue
    }

    const end = scanTagEnd(input, i)
    if (end === -1) {
      errors.push({ message: 'Unterminated tag: a "<" is never followed by ">"', line: startLine })
      tokens.push({ type: 'text', text: input.slice(i), line: startLine })
      countLines(i, input.length)
      break
    }
    const raw = input.slice(i, end + 1)
    countLines(i, end + 1)
    i = end + 1

    if (raw.startsWith('</')) {
      const nameMatch = /^<\/\s*([A-Za-z][^\s>]*)/.exec(raw)
      const name = nameMatch ? nameMatch[1] : ''
      tokens.push({ type: 'end', name, raw, line: startLine })
      continue
    }

    const tag = parseStartTag(raw)
    tokens.push({ type: 'start', tag, line: startLine })
    if (!RAWTEXT_ELEMENTS.has(tag.name.toLowerCase()) || tag.selfClosing) continue

    const closeIndex = input.toLowerCase().indexOf(`</${tag.name.toLowerCase()}`, i)
    const contentEnd = closeIndex === -1 ? input.length : closeIndex
    tokens.push({ type: 'text', text: input.slice(i, contentEnd), line })
    countLines(i, contentEnd)
    i = contentEnd
    if (closeIndex !== -1) {
      const tagEnd = scanTagEnd(input, closeIndex)
      if (tagEnd === -1) {
        errors.push({ message: `Unterminated closing tag for <${tag.name}>`, line })
        tokens.push({ type: 'text', text: input.slice(i), line })
        countLines(i, input.length)
        break
      }
      tokens.push({ type: 'end', name: tag.name, raw: input.slice(closeIndex, tagEnd + 1), line })
      countLines(closeIndex, tagEnd + 1)
      i = tagEnd + 1
    }
  }

  return { tokens, errors }
}

export function buildHtmlTree(tokens: HtmlToken[]): HtmlNode[] {
  const roots: HtmlNode[] = []
  const stack: Extract<HtmlNode, { type: 'element' }>[] = []

  const append = (node: HtmlNode) => {
    const parent = stack[stack.length - 1]
    if (parent) parent.children.push(node)
    else roots.push(node)
  }

  for (const token of tokens) {
    if (token.type === 'text') {
      append({ type: 'text', text: token.text })
      continue
    }
    if (token.type === 'comment') {
      append({ type: 'comment', text: token.text })
      continue
    }
    if (token.type === 'decl') {
      append({ type: 'decl', text: token.text })
      continue
    }
    if (token.type === 'start') {
      const node: Extract<HtmlNode, { type: 'element' }> = {
        type: 'element',
        name: token.tag.name.toLowerCase(),
        tag: token.tag,
        attrs: token.tag.attrs,
        children: [],
      }
      append(node)
      if (!token.tag.selfClosing && !VOID_ELEMENTS.has(node.name)) stack.push(node)
      continue
    }
    const name = token.name.toLowerCase()
    let index = -1
    for (let k = stack.length - 1; k >= 0; k--) {
      if (stack[k].name === name) {
        index = k
        break
      }
    }
    if (index !== -1) stack.length = index
  }

  return roots
}

function getAttr(node: Extract<HtmlNode, { type: 'element' }>, name: string): string | null {
  for (const attr of node.attrs) {
    if (attr.name.toLowerCase() === name) return attr.value
  }
  return null
}

// ---------------------------------------------------------------------------
// Entities and escaping
// ---------------------------------------------------------------------------

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»',
  middot: '·', times: '×', divide: '÷', deg: '°', plusmn: '±',
  frac12: '½', frac14: '¼', frac34: '¾', sup2: '²', sup3: '³',
  euro: '€', pound: '£', yen: '¥', cent: '¢', sect: '§', para: '¶',
  dagger: '†', bull: '•', prime: '′', Prime: '″', larr: '←', rarr: '→',
  uarr: '↑', darr: '↓', harr: '↔', infin: '∞', ne: '≠', le: '≤', ge: '≥', minus: '−',
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:#([0-9]{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]{1,31}));/g, (match, dec, hex, name) => {
    if (dec) return codePointFromNumber(parseInt(dec, 10))
    if (hex) return codePointFromNumber(parseInt(hex, 16))
    return NAMED_ENTITIES[name] ?? match
  })
}

function codePointFromNumber(code: number): string {
  if (!Number.isFinite(code) || code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return '\ufffd'
  return String.fromCodePoint(code)
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function escapeAttr(text: string): string {
  return escapeHtml(text).replace(/'/g, '&#39;')
}

function isDangerousUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase()
  if (trimmed.startsWith('data:image/')) return false
  return /^(javascript|vbscript|data):/.test(trimmed)
}

// ---------------------------------------------------------------------------
// HTML to Markdown
// ---------------------------------------------------------------------------

export type HtmlToMarkdownResult = { ok: boolean; markdown: string; errors: MarkupIssue[] }

const INLINE_ELEMENTS = new Set([
  'a', 'abbr', 'b', 'bdi', 'bdo', 'big', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i',
  'img', 'input', 'ins', 'kbd', 'label', 'mark', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'small', 'span',
  'strike', 'strong', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr',
])

const DROPPED_ELEMENTS = new Set([
  'script', 'style', 'head', 'title', 'meta', 'link', 'base', 'template', 'noscript', 'iframe', 'object', 'embed',
])

function textContent(node: HtmlNode): string {
  if (node.type === 'text') return decodeEntities(node.text)
  if (node.type === 'element') return node.children.map(textContent).join('')
  return ''
}

function escapeMdText(text: string): string {
  return text.replace(/[\\`*_[\]<>]/g, '\\$&')
}

function escapeLineStarts(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (/^#{1,6}(\s|$)/.test(line)) return '\\' + line
      if (/^>/.test(line)) return '\\' + line
      if (/^[-+](\s|$)/.test(line)) return '\\' + line
      if (/^\d{1,9}[.)](\s|$)/.test(line)) return line.replace(/^(\d{1,9})([.)])/, '$1\\$2')
      if (/^=+$/.test(line) || /^-+$/.test(line)) return '\\' + line
      if (/^(`{3,}|~{3,})/.test(line)) return '\\' + line
      return line
    })
    .join('\n')
}

function mdUrl(url: string): string {
  if (/[\s()<>]/.test(url)) return `<${url.replace(/</g, '%3C').replace(/>/g, '%3E')}>`
  return url
}

function wrapInline(marker: string, inner: string): string {
  const trimmed = inner.trim()
  if (!trimmed) return inner
  const lead = inner.startsWith(' ') ? ' ' : ''
  const trail = inner.endsWith(' ') ? ' ' : ''
  return `${lead}${marker}${trimmed}${marker}${trail}`
}

function codeSpan(content: string): string {
  const collapsed = content.replace(/\s+/g, ' ')
  if (!collapsed) return ''
  let fence = '`'
  while (collapsed.includes(fence)) fence += '`'
  const pad = /^`|`$|^ | $/.test(collapsed) ? ' ' : ''
  return `${fence}${pad}${collapsed}${pad}${fence}`
}

function renderInlineNode(node: HtmlNode): string {
  if (node.type === 'text') return escapeMdText(decodeEntities(node.text).replace(/\s+/g, ' '))
  if (node.type === 'comment' || node.type === 'decl') return ''
  if (DROPPED_ELEMENTS.has(node.name)) return ''
  switch (node.name) {
    case 'strong':
    case 'b':
      return wrapInline('**', inlineOf(node.children))
    case 'em':
    case 'i':
      return wrapInline('*', inlineOf(node.children))
    case 'del':
    case 's':
    case 'strike':
      return wrapInline('~~', inlineOf(node.children))
    case 'code':
      return codeSpan(textContent(node))
    case 'br':
      return '  \n'
    case 'a': {
      const inner = inlineOf(node.children)
      const href = getAttr(node, 'href')
      if (!href) return inner
      const url = decodeEntities(href).trim()
      if (!url || isDangerousUrl(url)) return inner
      const title = getAttr(node, 'title')
      const titlePart = title ? ` "${decodeEntities(title).replace(/"/g, '\\"')}"` : ''
      return `[${inner.trim() || escapeMdText(url)}](${mdUrl(url)}${titlePart})`
    }
    case 'img': {
      const alt = getAttr(node, 'alt') ?? ''
      const src = getAttr(node, 'src')
      if (!src) return escapeMdText(decodeEntities(alt))
      const url = decodeEntities(src).trim()
      if (!url || isDangerousUrl(url)) return escapeMdText(decodeEntities(alt))
      const title = getAttr(node, 'title')
      const titlePart = title ? ` "${decodeEntities(title).replace(/"/g, '\\"')}"` : ''
      return `![${escapeMdText(decodeEntities(alt))}](${mdUrl(url)}${titlePart})`
    }
    case 'input':
      return ''
    default:
      return inlineOf(node.children)
  }
}

function inlineOf(nodes: HtmlNode[]): string {
  return nodes.map(renderInlineNode).join('')
}

/** Collapse source whitespace but keep the two spaces that make a Markdown hard break. */
function collapseInline(text: string): string {
  return text.replace(/ {2,}\n/g, '\u0001\n').replace(/ {2,}/g, ' ').replace(/\u0001/g, '  ')
}

function hasBlockChild(node: Extract<HtmlNode, { type: 'element' }>): boolean {
  return node.children.some(
    (child) => child.type === 'element' && !INLINE_ELEMENTS.has(child.name) && !DROPPED_ELEMENTS.has(child.name),
  )
}

function renderBlocks(nodes: HtmlNode[]): string[] {
  const blocks: string[] = []
  let inlineBuffer = ''

  const flush = () => {
    const text = collapseInline(inlineBuffer).trim()
    if (text) blocks.push(escapeLineStarts(text))
    inlineBuffer = ''
  }

  for (const node of nodes) {
    if (node.type === 'text') {
      inlineBuffer += escapeMdText(decodeEntities(node.text).replace(/\s+/g, ' '))
      continue
    }
    if (node.type === 'comment' || node.type === 'decl') continue
    if (INLINE_ELEMENTS.has(node.name)) {
      inlineBuffer += renderInlineNode(node)
      continue
    }
    flush()
    const rendered = renderBlockElement(node)
    if (rendered) blocks.push(rendered)
  }
  flush()
  return blocks
}

function renderBlockElement(node: Extract<HtmlNode, { type: 'element' }>): string {
  if (DROPPED_ELEMENTS.has(node.name)) return ''
  const heading = /^h([1-6])$/.exec(node.name)
  if (heading) {
    const text = collapseInline(inlineOf(node.children)).trim()
    return text ? `${'#'.repeat(Number(heading[1]))} ${text}` : ''
  }
  switch (node.name) {
    case 'p': {
      const text = collapseInline(inlineOf(node.children)).trim()
      return text ? escapeLineStarts(text) : ''
    }
    case 'hr':
      return '---'
    case 'br':
      return ''
    case 'pre':
      return renderPre(node)
    case 'blockquote': {
      const inner = renderBlocks(node.children).filter((block) => block.trim())
      if (!inner.length) return ''
      return inner
        .join('\n\n')
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n')
    }
    case 'ul':
    case 'ol':
      return renderList(node)
    case 'table':
      return renderTable(node)
    default: {
      if (hasBlockChild(node)) return renderBlocks(node.children).join('\n\n')
      const text = collapseInline(inlineOf(node.children)).trim()
      return text ? escapeLineStarts(text) : renderBlocks(node.children).join('\n\n')
    }
  }
}

function renderPre(node: Extract<HtmlNode, { type: 'element' }>): string {
  const codeChild = node.children.find(
    (child): child is Extract<HtmlNode, { type: 'element' }> => child.type === 'element' && child.name === 'code',
  )
  const source = codeChild ?? node
  const raw = source.children.map(textContent).join('').replace(/^\n/, '').replace(/\n$/, '')
  const classAttr = (codeChild && codeChild.type === 'element' ? getAttr(codeChild, 'class') : null) ?? getAttr(node, 'class') ?? ''
  const langMatch = /(?:^|\s)(?:language|lang)-([\w-]+)/.exec(classAttr)
  const lang = langMatch ? langMatch[1] : ''
  let fence = '```'
  while (raw.split('\n').some((line) => line.startsWith(fence))) fence += '`'
  return `${fence}${lang}\n${raw}\n${fence}`
}

function renderList(node: Extract<HtmlNode, { type: 'element' }>): string {
  const ordered = node.name === 'ol'
  const startAttr = ordered ? parseInt(getAttr(node, 'start') ?? '1', 10) : 1
  const start = Number.isFinite(startAttr) ? startAttr : 1
  const items = node.children.filter(
    (child): child is Extract<HtmlNode, { type: 'element' }> => child.type === 'element' && child.name === 'li',
  )
  if (!items.length) return ''
  const lines: string[] = []
  items.forEach((item, index) => {
    const marker = ordered ? `${start + index}. ` : '- '
    const itemBlocks = renderBlocks(item.children).filter((block) => block.trim())
    if (!itemBlocks.length) {
      lines.push(marker.trimEnd())
      return
    }
    const pad = ' '.repeat(marker.length)
    const first = itemBlocks[0].split('\n')
    lines.push(marker + first[0])
    for (const line of first.slice(1)) lines.push(line ? pad + line : '')
    for (const block of itemBlocks.slice(1)) {
      if (!/^(- |\d{1,9}\. )/.test(block)) lines.push('')
      for (const line of block.split('\n')) lines.push(line ? pad + line : '')
    }
  })
  return lines.join('\n')
}

function cellText(cell: Extract<HtmlNode, { type: 'element' }>): string {
  const raw = inlineOf(cell.children).replace(/ {2,}\n/g, ' ').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()
  return raw.replace(/\|/g, '\\|')
}

function cellAlign(cell: Extract<HtmlNode, { type: 'element' }>): string | null {
  const align = getAttr(cell, 'align')
  if (align && /^(left|center|right)$/i.test(align)) return align.toLowerCase()
  const style = getAttr(cell, 'style')
  if (style) {
    const match = /text-align\s*:\s*(left|center|right)/i.exec(style)
    if (match) return match[1].toLowerCase()
  }
  return null
}

function renderTable(node: Extract<HtmlNode, { type: 'element' }>): string {
  const rows: Extract<HtmlNode, { type: 'element' }>[] = []
  const collect = (children: HtmlNode[]) => {
    for (const child of children) {
      if (child.type !== 'element') continue
      if (child.name === 'tr') rows.push(child)
      else if (child.name === 'thead' || child.name === 'tbody' || child.name === 'tfoot') collect(child.children)
    }
  }
  collect(node.children)
  if (!rows.length) return ''
  const cellsOf = (row: Extract<HtmlNode, { type: 'element' }>) =>
    row.children.filter(
      (child): child is Extract<HtmlNode, { type: 'element' }> =>
        child.type === 'element' && (child.name === 'td' || child.name === 'th'),
    )
  const firstCells = cellsOf(rows[0])
  const firstIsHeader = firstCells.length > 0 && firstCells.every((cell) => cell.name === 'th')
  const headCells = firstIsHeader ? firstCells : []
  const bodyRows = firstIsHeader ? rows.slice(1) : rows
  const columns = Math.max(headCells.length, ...bodyRows.map((row) => cellsOf(row).length), 1)
  const alignSource = headCells.length ? headCells : bodyRows[0] ? cellsOf(bodyRows[0]) : []
  const aligns: (string | null)[] = []
  for (let k = 0; k < columns; k++) aligns.push(alignSource[k] ? cellAlign(alignSource[k]) : null)
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`
  const head = headCells.length ? headCells.map(cellText) : new Array(columns).fill('')
  while (head.length < columns) head.push('')
  const delimiter = aligns.map((align) => (align === 'left' ? ':---' : align === 'center' ? ':---:' : align === 'right' ? '---:' : '---'))
  const out = [line(head), line(delimiter)]
  for (const row of bodyRows) {
    const cells = cellsOf(row).map(cellText)
    while (cells.length < columns) cells.push('')
    out.push(line(cells))
  }
  return out.join('\n')
}

export function htmlToMarkdown(input: string): HtmlToMarkdownResult {
  const { tokens, errors } = tokenizeHtml(input)
  const roots = buildHtmlTree(tokens)
  const markdown = renderBlocks(roots).filter((block) => block.trim()).join('\n\n')
  return { ok: errors.length === 0, markdown, errors }
}

// ---------------------------------------------------------------------------
// Markdown to HTML
// ---------------------------------------------------------------------------

export type MarkdownToHtmlResult = { ok: boolean; html: string; errors: MarkupIssue[] }

const ESCAPABLE = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/

type InlineLink = { text: string; url: string; title: string | null; end: number }

function findBacktickRun(src: string, from: number, length: number): number {
  let k = from
  while (k < src.length) {
    const idx = src.indexOf('`', k)
    if (idx === -1) return -1
    let end = idx
    while (src[end] === '`') end++
    if (end - idx === length) return idx
    k = end
  }
  return -1
}

function matchInlineLink(src: string, start: number): InlineLink | null {
  let depth = 0
  let k = start
  for (; k < src.length; k++) {
    const ch = src[k]
    if (ch === '\\') {
      k++
      continue
    }
    if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) break
    }
  }
  if (k >= src.length || src[k + 1] !== '(') return null
  const text = src.slice(start + 1, k)
  let p = k + 2
  while (p < src.length && /\s/.test(src[p])) p++
  let url = ''
  if (src[p] === '<') {
    const close = src.indexOf('>', p + 1)
    if (close === -1) return null
    url = src.slice(p + 1, close)
    p = close + 1
  } else {
    let parens = 0
    const begin = p
    while (p < src.length) {
      const ch = src[p]
      if (ch === '\\') {
        p += 2
        continue
      }
      if (ch === '(') parens++
      else if (ch === ')') {
        if (parens === 0) break
        parens--
      } else if (/\s/.test(ch)) break
      p++
    }
    url = src.slice(begin, p).replace(/\\([()])/g, '$1')
  }
  let title: string | null = null
  const wsStart = p
  while (p < src.length && /\s/.test(src[p])) p++
  if (p > wsStart && (src[p] === '"' || src[p] === "'" || src[p] === '(')) {
    const open = src[p]
    const closeChar = open === '(' ? ')' : open
    const close = src.indexOf(closeChar, p + 1)
    if (close !== -1) {
      title = src.slice(p + 1, close)
      p = close + 1
    }
  }
  while (p < src.length && /\s/.test(src[p])) p++
  if (src[p] !== ')') return null
  return { text, url, title, end: p + 1 }
}

function renderLinkHtml(link: InlineLink, isImage: boolean): string {
  return renderLinkTarget(link.text, link.url, link.title, isImage)
}

function renderLinkTarget(text: string, rawUrl: string, rawTitle: string | null, isImage: boolean): string {
  const url = decodeEntities(rawUrl).trim()
  const title = rawTitle ? decodeEntities(rawTitle) : null
  if (isImage) {
    const alt = escapeAttr(text)
    if (!url || isDangerousUrl(url)) return text ? escapeHtml(text) : ''
    return `<img src="${escapeAttr(url)}" alt="${alt}"${title ? ` title="${escapeAttr(title)}"` : ''} />`
  }
  const inner = renderInlineSource(text)
  if (!url || isDangerousUrl(url)) return inner
  return `<a href="${escapeAttr(url)}"${title ? ` title="${escapeAttr(title)}"` : ''}>${inner}</a>`
}

type RefDef = { url: string; title: string | null }

/** Definitions collected for the current render; Markdown has no re-entrancy here. */
let activeRefs = new Map<string, RefDef>()

function normaliseLabel(label: string): string {
  return label.trim().replace(/\s+/g, ' ').toLowerCase()
}

function matchReference(src: string, start: number): { text: string; label: string; end: number } | null {
  let depth = 0
  let k = start
  for (; k < src.length; k++) {
    const ch = src[k]
    if (ch === '\\') {
      k++
      continue
    }
    if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) break
    }
  }
  if (k >= src.length) return null
  const text = src.slice(start + 1, k)
  if (!text.trim()) return null
  let end = k + 1
  let label = ''
  if (src[end] === '[') {
    const close = src.indexOf(']', end + 1)
    if (close === -1) return null
    label = src.slice(end + 1, close)
    end = close + 1
  }
  return { text, label, end }
}

function renderReference(text: string, isImage: boolean, label: string): string | null {
  const key = normaliseLabel(label || text)
  const def = activeRefs.get(key)
  if (!def) return null
  return renderLinkTarget(text, def.url, def.title, isImage)
}

function renderEmphasis(src: string, start: number, ch: string, runLength: number): { html: string; next: number } | null {
  if (ch === '~' && runLength < 2) return null
  const length = ch === '~' ? 2 : Math.min(runLength, 3)
  const afterOpen = src[start + length] ?? ''
  if (afterOpen === '' || /\s/.test(afterOpen)) return null
  if (ch === '_' && start > 0 && /[\w]/.test(src[start - 1])) return null
  let k = start + length
  while (k < src.length) {
    const idx = src.indexOf(ch, k)
    if (idx === -1) return null
    let runEnd = idx
    while (src[runEnd] === ch) runEnd++
    const run = runEnd - idx
    const before = src[idx - 1]
    const after = src[runEnd] ?? ''
    const boundaryOk =
      run >= length &&
      idx > start + length &&
      before !== undefined &&
      !/\s/.test(before) &&
      !(ch === '_' && after !== '' && /\w/.test(after))
    if (boundaryOk) {
      const inner = renderInlineSource(src.slice(start + length, idx))
      if (length === 3) return { html: `<em><strong>${inner}</strong></em>`, next: idx + length }
      if (length === 2) return { html: ch === '~' ? `<del>${inner}</del>` : `<strong>${inner}</strong>`, next: idx + length }
      return { html: `<em>${inner}</em>`, next: idx + length }
    }
    k = runEnd
  }
  return null
}

function renderInlineSource(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (ch === '\\') {
      const next = src[i + 1]
      if (next === '\n') {
        out += '<br />\n'
        i += 2
        continue
      }
      if (next && ESCAPABLE.test(next)) {
        out += escapeHtml(next)
        i += 2
        continue
      }
      out += '\\'
      i++
      continue
    }
    if (ch === '`') {
      const run = /^`+/.exec(src.slice(i))![0]
      const close = findBacktickRun(src, i + run.length, run.length)
      if (close === -1) {
        out += escapeHtml(run)
        i += run.length
        continue
      }
      let code = src.slice(i + run.length, close).replace(/\n/g, ' ')
      if (code.length > 1 && code.startsWith(' ') && code.endsWith(' ') && code.trim()) code = code.slice(1, -1)
      out += `<code>${escapeHtml(code)}</code>`
      i = close + run.length
      continue
    }
    if (ch === '!' && src[i + 1] === '[') {
      const link = matchInlineLink(src, i + 1)
      if (link) {
        out += renderLinkHtml(link, true)
        i = link.end
        continue
      }
      const ref = matchReference(src, i + 1)
      if (ref) {
        const html = renderReference(ref.text, true, ref.label)
        if (html !== null) {
          out += html
          i = ref.end
          continue
        }
      }
    }
    if (ch === '[') {
      const link = matchInlineLink(src, i)
      if (link) {
        out += renderLinkHtml(link, false)
        i = link.end
        continue
      }
      const ref = matchReference(src, i)
      if (ref) {
        const html = renderReference(ref.text, false, ref.label)
        if (html !== null) {
          out += html
          i = ref.end
          continue
        }
      }
    }
    if (ch === '<') {
      const auto = /^<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\s]*)>/.exec(src.slice(i))
      if (auto) {
        if (isDangerousUrl(auto[1])) out += escapeHtml(auto[1])
        else out += `<a href="${escapeAttr(auto[1])}">${escapeHtml(auto[1])}</a>`
        i += auto[0].length
        continue
      }
      out += '&lt;'
      i++
      continue
    }
    if (ch === '\n') {
      const trailing = / +$/.exec(out)
      if (trailing && trailing[0].length >= 2) {
        out = out.slice(0, out.length - trailing[0].length) + '<br />\n'
      } else {
        out += '\n'
      }
      i++
      continue
    }
    if (ch === '*' || ch === '_' || ch === '~') {
      const run = ch === '*' ? /^\*+/.exec(src.slice(i))![0] : ch === '_' ? /^_+/.exec(src.slice(i))![0] : /^~+/.exec(src.slice(i))![0]
      const emphasis = renderEmphasis(src, i, ch, run.length)
      if (emphasis) {
        out += emphasis.html
        i = emphasis.next
        continue
      }
      out += escapeHtml(run)
      i += run.length
      continue
    }
    let j = i + 1
    while (j < src.length && !'\\`![*_~<\n'.includes(src[j])) j++
    out += escapeHtml(decodeEntities(src.slice(i, j)))
    i = j
  }
  return out
}

function isHr(line: string): boolean {
  return /^ {0,3}((\*[ \t]*){3,}|(-[ \t]*){3,}|(_[ \t]*){3,})$/.test(line)
}

type ListMarker = { ordered: boolean; start: number; delimiter: string; indent: number; content: string; width: number }

function matchListMarker(line: string): ListMarker | null {
  const match = /^( {0,3})([-*+]|\d{1,9}[.)])(\s+|$)(.*)$/.exec(line)
  if (!match) return null
  const marker = match[2]
  const ordered = /^\d/.test(marker)
  return {
    ordered,
    start: ordered ? parseInt(marker, 10) : 1,
    delimiter: ordered ? marker[marker.length - 1] : marker,
    indent: match[1].length,
    content: match[4],
    width: match[1].length + marker.length + Math.max(1, match[3].length),
  }
}

function leadingSpaces(line: string): number {
  const match = /^ */.exec(line)!
  return match[0].length
}

function startsBlock(line: string): boolean {
  return (
    /^ {0,3}(`{3,}|~{3,})/.test(line) ||
    /^ {0,3}#{1,6}(\s|$)/.test(line) ||
    isHr(line) ||
    /^ {0,3}>/.test(line) ||
    /^ {0,3}([-*+]|\d{1,9}[.)])\s+/.test(line)
  )
}

function splitRow(line: string): string[] {
  let source = line.trim()
  if (source.startsWith('|')) source = source.slice(1)
  if (source.endsWith('|') && !source.endsWith('\\|')) source = source.slice(0, -1)
  const cells: string[] = []
  let current = ''
  for (let k = 0; k < source.length; k++) {
    const ch = source[k]
    if (ch === '\\' && source[k + 1] === '|') {
      current += '|'
      k++
      continue
    }
    if (ch === '|') {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

function isDelimiterRow(line: string): boolean {
  if (!line.includes('-')) return false
  const cells = splitRow(line)
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell))
}

function alignFromDelimiter(cell: string): string {
  const left = cell.startsWith(':')
  const right = cell.endsWith(':')
  if (left && right) return 'center'
  if (left) return 'left'
  if (right) return 'right'
  return ''
}

function renderTableBlock(lines: string[], index: number): { html: string; next: number } | null {
  const header = splitRow(lines[index])
  const delimiter = splitRow(lines[index + 1])
  if (header.length !== delimiter.length) return null
  const aligns = delimiter.map(alignFromDelimiter)
  const rows: string[][] = []
  let k = index + 2
  while (k < lines.length && lines[k].trim() && lines[k].includes('|')) {
    rows.push(splitRow(lines[k]))
    k++
  }
  const cellHtml = (tag: string, content: string, align: string) => {
    const style = align ? ` style="text-align: ${align}"` : ''
    return `<${tag}${style}>${renderInlineSource(content)}</${tag}>`
  }
  const headHtml = header.map((cell, column) => cellHtml('th', cell, aligns[column] ?? '')).join('')
  const bodyHtml = rows
    .map((row) => {
      const cells: string[] = []
      for (let column = 0; column < header.length; column++) {
        cells.push(cellHtml('td', row[column] ?? '', aligns[column] ?? ''))
      }
      return `  <tr>${cells.join('')}</tr>`
    })
    .join('\n')
  const html = `<table>\n  <thead>\n    <tr>${headHtml}</tr>\n  </thead>\n  <tbody>\n${bodyHtml}\n  </tbody>\n</table>`
  return { html, next: k }
}

function renderListBlock(lines: string[], index: number): { html: string; next: number } {
  const first = matchListMarker(lines[index])!
  const ordered = first.ordered
  const items: string[][] = []
  let loose = false
  let k = index
  while (k < lines.length) {
    const marker = matchListMarker(lines[k])
    if (!marker || marker.ordered !== ordered) break
    if (ordered && marker.delimiter !== first.delimiter) break
    const itemLines: string[] = [marker.content]
    let next = k + 1
    while (next < lines.length) {
      const line = lines[next]
      if (!line.trim()) {
        let lookahead = next
        while (lookahead < lines.length && !lines[lookahead].trim()) lookahead++
        if (lookahead < lines.length && leadingSpaces(lines[lookahead]) >= marker.width) {
          itemLines.push('')
          next++
          continue
        }
        if (lookahead < lines.length) {
          const sibling = matchListMarker(lines[lookahead])
          if (sibling && sibling.indent <= marker.indent && sibling.ordered === ordered && (!ordered || sibling.delimiter === first.delimiter)) {
            loose = true
            next = lookahead
            break
          }
        }
        break
      }
      if (leadingSpaces(line) >= marker.width) {
        itemLines.push(line.slice(marker.width))
        next++
        continue
      }
      if (matchListMarker(line)) break
      break
    }
    if (itemLines.some((line) => !line.trim() && itemLines.length > 1)) loose = true
    items.push(itemLines)
    k = next
  }
  const start = ordered ? first.start : 1
  const listTag = ordered ? 'ol' : 'ul'
  const startAttr = ordered && start !== 1 ? ` start="${start}"` : ''
  let hasTask = false
  const itemHtml = items.map((itemLines) => {
    let prefix = ''
    const task = /^\[([ xX])\][ \t]+(.*)$/.exec(itemLines[0] ?? '')
    if (task) {
      hasTask = true
      itemLines = [task[2], ...itemLines.slice(1)]
      prefix = `<input type="checkbox" disabled=""${task[1].toLowerCase() === 'x' ? ' checked=""' : ''} /> `
    }
    let inner = renderMarkdownBlocks(itemLines)
    if (!loose) {
      inner = inner.replace(/^<p>([\s\S]*?)<\/p>/, '$1')
    }
    if (!inner.trim()) return '<li></li>'
    return `<li>${prefix}${inner}</li>`
  })
  const listClass = hasTask ? ' class="contains-task-list"' : ''
  return { html: `<${listTag}${startAttr}${listClass}>\n${itemHtml.join('\n')}\n</${listTag}>`, next: k }
}

function renderMarkdownBlocks(lines: string[]): string {
  const out: string[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const fence = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence && !(fence[2][0] === '`' && fence[3].includes('`'))) {
      const char = fence[2][0]
      const length = fence[2].length
      const info = fence[3].trim()
      const content: string[] = []
      let k = i + 1
      while (k < lines.length) {
        const close = new RegExp(`^ {0,3}\\${char}{${length},}\\s*$`).test(lines[k])
        if (close) {
          k++
          break
        }
        content.push(lines[k])
        k++
      }
      const lang = info.split(/\s+/)[0] ?? ''
      out.push(`<pre><code${lang ? ` class="language-${escapeAttr(lang)}"` : ''}>${escapeHtml(content.join('\n'))}</code></pre>`)
      i = k
      continue
    }
    if (/^ {4}/.test(line)) {
      const content: string[] = []
      let k = i
      while (k < lines.length && (/^ {4}/.test(lines[k]) || !lines[k].trim())) {
        content.push(lines[k].replace(/^ {4}/, ''))
        k++
      }
      while (content.length && !content[content.length - 1].trim()) content.pop()
      out.push(`<pre><code>${escapeHtml(content.join('\n'))}</code></pre>`)
      i = k
      continue
    }
    const heading = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/.exec(line)
    if (heading) {
      const level = heading[1].length
      const text = (heading[2] ?? '').replace(/[ \t]+#+[ \t]*$/, '')
      out.push(`<h${level}>${renderInlineSource(text)}</h${level}>`)
      i++
      continue
    }
    if (isHr(line)) {
      out.push('<hr />')
      i++
      continue
    }
    if (/^ {0,3}>/.test(line)) {
      const quoteLines: string[] = []
      let k = i
      while (k < lines.length) {
        const match = /^ {0,3}> ?(.*)$/.exec(lines[k])
        if (match) {
          quoteLines.push(match[1])
          k++
          continue
        }
        if (!lines[k].trim() && k + 1 < lines.length && /^ {0,3}>/.test(lines[k + 1])) {
          quoteLines.push('')
          k++
          continue
        }
        break
      }
      const inner = renderMarkdownBlocks(quoteLines)
      out.push(`<blockquote>\n${inner}\n</blockquote>`)
      i = k
      continue
    }
    if (line.includes('|') && i + 1 < lines.length && isDelimiterRow(lines[i + 1])) {
      const table = renderTableBlock(lines, i)
      if (table) {
        out.push(table.html)
        i = table.next
        continue
      }
    }
    if (matchListMarker(line)) {
      const list = renderListBlock(lines, i)
      out.push(list.html)
      i = list.next
      continue
    }
    const paragraph = [line]
    let k = i + 1
    let setext = 0
    while (k < lines.length && lines[k].trim()) {
      const underline = /^ {0,3}(=+|-+)[ \t]*$/.exec(lines[k])
      if (underline) {
        setext = underline[1][0] === '=' ? 1 : 2
        k++
        break
      }
      if (startsBlock(lines[k])) break
      paragraph.push(lines[k])
      k++
    }
    if (setext) {
      out.push(`<h${setext}>${renderInlineSource(paragraph.join('\n'))}</h${setext}>`)
      i = k
      continue
    }
    out.push(`<p>${renderInlineSource(paragraph.join('\n'))}</p>`)
    i = k
  }
  return out.join('\n')
}

function parseRefDefinition(line: string): { label: string; url: string; title: string | null } | null {
  const match = /^ {0,3}\[([^\]]+)\]:\s*(.*)$/.exec(line)
  if (!match) return null
  const label = match[1]
  let rest = match[2].trim()
  if (!rest) return null
  let url = ''
  if (rest.startsWith('<')) {
    const close = rest.indexOf('>')
    if (close === -1) return null
    url = rest.slice(1, close)
    rest = rest.slice(close + 1).trim()
  } else {
    const gap = rest.search(/\s/)
    url = gap === -1 ? rest : rest.slice(0, gap)
    rest = gap === -1 ? '' : rest.slice(gap).trim()
  }
  let title: string | null = null
  if (rest) {
    const t = /^(?:"(.*)"|'(.*)'|\((.*)\))$/.exec(rest)
    if (!t) return null
    title = t[1] ?? t[2] ?? t[3] ?? null
  }
  return { label, url, title }
}

export function markdownToHtml(input: string): MarkdownToHtmlResult {
  const lines = input.replace(/\r\n?/g, '\n').split('\n')
  const refs = new Map<string, RefDef>()
  const kept: string[] = []
  let fence: string | null = null
  for (const line of lines) {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (fence) {
      if (fenceMatch && fenceMatch[1][0] === fence) fence = null
      kept.push(line)
      continue
    }
    if (fenceMatch) {
      fence = fenceMatch[1][0]
      kept.push(line)
      continue
    }
    const def = parseRefDefinition(line)
    if (def) {
      const key = normaliseLabel(def.label)
      if (!refs.has(key)) refs.set(key, { url: def.url, title: def.title })
      kept.push('')
      continue
    }
    kept.push(line)
  }
  activeRefs = refs
  const html = renderMarkdownBlocks(kept)
  activeRefs = new Map()
  return { ok: true, html, errors: [] }
}

// ---------------------------------------------------------------------------
// HTML formatter
// ---------------------------------------------------------------------------

export type HtmlFormatOptions = { indentSize: 2 | 4 | 'tab' }
export type HtmlFormatResult = { ok: boolean; output: string; errors: MarkupIssue[]; tagCount: number }

const BLOCK_ELEMENTS = new Set([
  'html', 'head', 'body', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'colgroup', 'col', 'section', 'article',
  'header', 'footer', 'main', 'nav', 'aside', 'form', 'fieldset', 'legend', 'figure', 'figcaption', 'hr',
  'address', 'details', 'summary', 'dialog', 'menu', 'video', 'audio', 'canvas', 'map', 'source', 'track',
  'optgroup', 'option', 'noscript', 'template', 'output', 'progress', 'meter', 'picture', 'blockquote',
])

export function formatHtml(input: string, options: HtmlFormatOptions): HtmlFormatResult {
  const { tokens, errors } = tokenizeHtml(input)
  const unit = options.indentSize === 'tab' ? '\t' : ' '.repeat(options.indentSize)
  const lines: string[] = []
  const stack: string[] = []
  let inlineBuffer = ''
  let tagCount = 0

  const indent = () => unit.repeat(stack.length)
  const flushInline = () => {
    const text = inlineBuffer.replace(/[ \t\r\n\f]+/g, ' ').trim()
    if (text) lines.push(indent() + text)
    inlineBuffer = ''
  }

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type === 'text') {
      inlineBuffer += token.text.trim() ? token.text.replace(/[ \t\r\n\f]+/g, ' ') : ' '
      continue
    }
    if (token.type === 'comment' || token.type === 'decl') {
      flushInline()
      lines.push(indent() + token.text)
      continue
    }
    if (token.type === 'start') {
      tagCount++
      const name = token.tag.name.toLowerCase()
      if (name === 'pre') {
        flushInline()
        lines.push(indent() + token.tag.raw)
        let nestDepth = 1
        let k = i + 1
        let inner = ''
        while (k < tokens.length) {
          const part = tokens[k]
          if (part.type === 'start') {
            if (part.tag.name.toLowerCase() === 'pre' && !part.tag.selfClosing) nestDepth++
            inner += part.tag.raw
          } else if (part.type === 'end') {
            if (part.name.toLowerCase() === 'pre') {
              nestDepth--
              if (nestDepth === 0) break
            }
            inner += part.raw
          } else {
            inner += part.text
          }
          k++
        }
        const trimmed = inner.replace(/^\n/, '').replace(/\n$/, '')
        if (trimmed) {
          for (const line of trimmed.replace(/\r\n?/g, '\n').split('\n')) lines.push(line)
        }
        if (k < tokens.length) {
          const closing = tokens[k]
          lines.push(indent() + (closing.type === 'end' ? closing.raw : '</pre>'))
          i = k
        }
        continue
      }
      if (RAWTEXT_ELEMENTS.has(name)) {
        flushInline()
        let contentText = ''
        const content = tokens[i + 1]
        if (content && content.type === 'text') {
          contentText = content.text
          i++
        }
        const closing = tokens[i + 1]
        if (closing && closing.type === 'end' && closing.name.toLowerCase() === name) {
          if (!contentText.includes('\n')) {
            lines.push(indent() + token.tag.raw + contentText + closing.raw)
          } else {
            lines.push(indent() + token.tag.raw)
            const trimmed = contentText.replace(/^\n/, '').replace(/\n$/, '')
            for (const line of trimmed.replace(/\r\n?/g, '\n').split('\n')) lines.push(line)
            lines.push(indent() + closing.raw)
          }
          i++
          continue
        }
        lines.push(indent() + token.tag.raw + contentText)
        continue
      }
      if (BLOCK_ELEMENTS.has(name)) {
        flushInline()
        lines.push(indent() + token.tag.raw)
        if (!token.tag.selfClosing && !VOID_ELEMENTS.has(name)) stack.push(name)
        continue
      }
      inlineBuffer += token.tag.raw
      continue
    }
    tagCount++
    const name = token.name.toLowerCase()
    if (BLOCK_ELEMENTS.has(name)) {
      flushInline()
      const index = stack.lastIndexOf(name)
      if (index !== -1) stack.length = index
      lines.push(indent() + token.raw)
      continue
    }
    inlineBuffer += token.raw
  }
  flushInline()

  return { ok: errors.length === 0, output: lines.join('\n'), errors, tagCount }
}
