export type CssIssue = { message: string; line: number }

export type CssMinifyResult = { ok: boolean; output: string; errors: CssIssue[]; commentsRemoved: number }

type CssToken = { kind: 'ws' | 'comment' | 'string' | 'url' | 'word' | 'punct'; text: string; line: number }

const CSS_WORD_BREAK = /[\s{};,:()!'"]/

function tokenizeCss(input: string): { tokens: CssToken[]; errors: CssIssue[] } {
  const tokens: CssToken[] = []
  const errors: CssIssue[] = []
  let i = 0
  let line = 1

  const countLines = (from: number, to: number) => {
    for (let k = from; k < to; k++) if (input[k] === '\n') line++
  }

  while (i < input.length) {
    const ch = input[i]
    const startLine = line

    if (/\s/.test(ch)) {
      const start = i
      while (i < input.length && /\s/.test(input[i])) i++
      tokens.push({ kind: 'ws', text: input.slice(start, i), line: startLine })
      countLines(start, i)
      continue
    }

    if (ch === '/' && input[i + 1] === '*') {
      const close = input.indexOf('*/', i + 2)
      const end = close === -1 ? input.length : close + 2
      if (close === -1) errors.push({ message: 'Unterminated comment', line: startLine })
      tokens.push({ kind: 'comment', text: input.slice(i, end), line: startLine })
      countLines(i, end)
      i = end
      continue
    }

    if (ch === '"' || ch === "'") {
      const start = i
      i++
      let closed = false
      while (i < input.length) {
        if (input[i] === '\\') {
          i += 2
          continue
        }
        if (input[i] === ch) {
          i++
          closed = true
          break
        }
        if (input[i] === '\n') line++
        i++
      }
      if (!closed) errors.push({ message: 'Unterminated string', line: startLine })
      tokens.push({ kind: 'string', text: input.slice(start, i), line: startLine })
      continue
    }

    if ('{};,:()!'.includes(ch)) {
      tokens.push({ kind: 'punct', text: ch, line: startLine })
      i++
      continue
    }

    const start = i
    while (i < input.length && !CSS_WORD_BREAK.test(input[i]) && !(input[i] === '/' && input[i + 1] === '*')) i++
    if (i === start) i++
    const text = input.slice(start, i)

    if (text.toLowerCase() === 'url' && input[i] === '(') {
      let k = i + 1
      let quote: string | null = null
      let depth = 1
      let closed = false
      while (k < input.length) {
        const c = input[k]
        if (quote) {
          if (c === '\\') k++
          else if (c === quote) quote = null
        } else if (c === '"' || c === "'") {
          quote = c
        } else if (c === '(') {
          depth++
        } else if (c === ')') {
          depth--
          if (depth === 0) {
            k++
            closed = true
            break
          }
        }
        k++
      }
      if (!closed) errors.push({ message: 'Unterminated url()', line: startLine })
      const urlText = input.slice(start, k)
      countLines(start, k)
      tokens.push({ kind: 'url', text: urlText, line: startLine })
      i = k
      continue
    }

    tokens.push({ kind: 'word', text, line: startLine })
  }

  return { tokens, errors }
}

export function minifyCss(input: string): CssMinifyResult {
  const { tokens, errors } = tokenizeCss(input)
  let out = ''
  let pendingWs = false
  let depth = 0
  let state: 'selector' | 'declStart' | 'value' = 'selector'
  let commentsRemoved = 0

  const dropPending = () => {
    pendingWs = false
  }

  const emitSpan = (text: string) => {
    if (pendingWs && out) {
      const last = out[out.length - 1]
      if (!'({,;:!'.includes(last)) out += ' '
    }
    pendingWs = false
    out += text
  }

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    if (token.kind === 'ws') {
      pendingWs = true
      continue
    }
    if (token.kind === 'comment') {
      if (token.text.startsWith('/*!')) {
        emitSpan(token.text)
        continue
      }
      commentsRemoved++
      let k = index + 1
      while (k < tokens.length && (tokens[k].kind === 'ws' || tokens[k].kind === 'comment')) k++
      const next = tokens[k]
      if (next) {
        const last = out[out.length - 1] ?? ''
        if (/[\w-]/.test(last) && /[\w-]/.test(next.text[0] ?? '')) pendingWs = true
      }
      continue
    }
    if (token.kind === 'punct') {
      switch (token.text) {
        case '{':
          out = out.trimEnd() + '{'
          pendingWs = false
          depth++
          state = 'declStart'
          break
        case '}':
          out = out.trimEnd()
          if (out.endsWith(';')) out = out.slice(0, -1)
          out += '}'
          pendingWs = false
          depth = Math.max(0, depth - 1)
          state = depth === 0 ? 'selector' : 'declStart'
          break
        case ';':
          out = out.trimEnd()
          if (state === 'declStart' || out.endsWith('}') || !out) {
            dropPending()
            break
          }
          out += ';'
          pendingWs = false
          state = 'declStart'
          break
        case ',':
          out = out.trimEnd() + ','
          dropPending()
          break
        case '(':
          emitSpan('(')
          break
        case ')':
          out = out.trimEnd() + ')'
          pendingWs = false
          break
        case ':':
          if (pendingWs && out && !out.endsWith(' ')) out += ' '
          pendingWs = false
          out += ':'
          if (state === 'declStart') state = 'value'
          break
        case '!':
          out = out.trimEnd() + '!'
          dropPending()
          break
      }
      continue
    }

    emitSpan(token.text)
    if (state === 'declStart') state = 'value'
  }

  return { ok: errors.length === 0, output: out, errors, commentsRemoved }
}
