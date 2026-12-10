/**
 * Tokenise and re-space SQL without executing it. Every rewrite works on the
 * token stream, so string literals, quoted identifiers and comments are copied
 * through byte for byte.
 */

export type KeywordCase = 'upper' | 'lower' | 'preserve'

export type SqlIssue = { message: string; line: number }

type TokenKind = 'word' | 'number' | 'string' | 'qident' | 'dollar' | 'line-comment' | 'block-comment' | 'op'

export type SqlToken = { kind: TokenKind; text: string; line: number }

export type SqlLexResult = { tokens: SqlToken[]; errors: SqlIssue[] }

const THREE_CHAR_OPS = new Set(['->>', '#>>', '!~*'])
const TWO_CHAR_OPS = new Set([
  '<=', '>=', '<>', '!=', '||', '::', ':=', '->', '<<', '>>', '&&', '~*', '!~', '#>', '@>', '<@', '?|', '?&',
])

const WORD_START = /[A-Za-z_\u0080-\uffff@#]/
const WORD_PART = /[A-Za-z0-9_$\u0080-\uffff]/
const NUMBER_RE = /^(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/

export function tokenizeSql(text: string): SqlLexResult {
  const tokens: SqlToken[] = []
  const errors: SqlIssue[] = []
  let i = 0
  let line = 1

  const push = (kind: TokenKind, start: number, end: number, startLine: number) => {
    tokens.push({ kind, text: text.slice(start, end), line: startLine })
  }

  while (i < text.length) {
    const ch = text[i]
    if (ch === '\n') {
      line++
      i++
      continue
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v') {
      i++
      continue
    }
    const startLine = line
    if (ch === '-' && text[i + 1] === '-') {
      const start = i
      while (i < text.length && text[i] !== '\n') i++
      push('line-comment', start, i, startLine)
      continue
    }
    if (ch === '/' && text[i + 1] === '*') {
      const start = i
      const close = text.indexOf('*/', i + 2)
      const end = close === -1 ? text.length : close + 2
      if (close === -1) errors.push({ message: 'Unterminated block comment', line: startLine })
      for (let k = start; k < end; k++) if (text[k] === '\n') line++
      i = end
      push('block-comment', start, end, startLine)
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const start = i
      const quote = ch
      i++
      let closed = false
      while (i < text.length) {
        if (text[i] === quote) {
          if (text[i + 1] === quote) {
            i += 2
            continue
          }
          i++
          closed = true
          break
        }
        if (text[i] === '\n') line++
        i++
      }
      if (!closed) errors.push({ message: `Unterminated ${quote === "'" ? 'string literal' : 'quoted identifier'}`, line: startLine })
      push(quote === "'" ? 'string' : 'qident', start, i, startLine)
      continue
    }
    if (ch === '[') {
      const start = i
      i++
      while (i < text.length && text[i] !== ']') {
        if (text[i] === '\n') line++
        i++
      }
      if (i < text.length) i++
      else errors.push({ message: 'Unterminated [bracketed identifier]', line: startLine })
      push('qident', start, i, startLine)
      continue
    }
    if (ch === '$') {
      const match = /^\$([A-Za-z_\u0080-\uffff][A-Za-z0-9_\u0080-\uffff]*)?\$/.exec(text.slice(i))
      if (match) {
        const tag = match[0]
        const start = i
        const close = text.indexOf(tag, i + tag.length)
        const end = close === -1 ? text.length : close + tag.length
        if (close === -1) errors.push({ message: 'Unterminated dollar-quoted string', line: startLine })
        for (let k = start; k < end; k++) if (text[k] === '\n') line++
        i = end
        push('dollar', start, end, startLine)
        continue
      }
      const param = /^\$\d+/.exec(text.slice(i))
      if (param) {
        push('word', i, i + param[0].length, startLine)
        i += param[0].length
        continue
      }
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(text[i + 1] ?? ''))) {
      const match = NUMBER_RE.exec(text.slice(i))
      if (match) {
        push('number', i, i + match[0].length, startLine)
        i += match[0].length
        continue
      }
    }
    if (WORD_START.test(ch)) {
      const start = i
      i++
      while (i < text.length && WORD_PART.test(text[i])) i++
      push('word', start, i, startLine)
      continue
    }
    const three = text.slice(i, i + 3)
    const two = text.slice(i, i + 2)
    if (THREE_CHAR_OPS.has(three)) {
      push('op', i, i + 3, startLine)
      i += 3
    } else if (TWO_CHAR_OPS.has(two)) {
      push('op', i, i + 2, startLine)
      i += 2
    } else {
      push('op', i, i + 1, startLine)
      i++
    }
  }

  return { tokens, errors }
}

const KEYWORDS = new Set([
  'ADD', 'ALL', 'ALTER', 'AND', 'ANY', 'AS', 'ASC', 'BEGIN', 'BETWEEN', 'BY', 'CASCADE', 'CASE', 'CAST', 'CHECK',
  'COLUMN', 'COMMIT', 'CONSTRAINT', 'CREATE', 'CROSS', 'DEFAULT', 'DELETE', 'DESC', 'DISTINCT', 'DO', 'DROP',
  'ELSE', 'END', 'EXCEPT', 'EXISTS', 'FALSE', 'FETCH', 'FOR', 'FOREIGN', 'FROM', 'FULL', 'GROUP', 'HAVING', 'IF',
  'ILIKE', 'IN', 'INDEX', 'INNER', 'INSERT', 'INTERSECT', 'INTO', 'IS', 'JOIN', 'KEY', 'LEFT', 'LIKE', 'LIMIT',
  'NATURAL', 'NOT', 'NULL', 'NULLS', 'OFFSET', 'ON', 'OR', 'ORDER', 'OUTER', 'OVER', 'PARTITION', 'PRIMARY',
  'REFERENCES', 'RETURNING', 'RIGHT', 'ROLLBACK', 'SELECT', 'SET', 'TABLE', 'THEN', 'TRUE', 'TRUNCATE', 'UNION',
  'UNIQUE', 'UPDATE', 'USING', 'VALUES', 'VIEW', 'WHEN', 'WHERE', 'WINDOW', 'WITH',
])

const CLAUSE_BREAK = new Set([
  'FROM', 'WHERE', 'HAVING', 'LIMIT', 'OFFSET', 'RETURNING', 'UPDATE', 'INSERT', 'DELETE', 'CREATE', 'ALTER',
  'DROP', 'WITH', 'UNION', 'INTERSECT', 'EXCEPT', 'JOIN', 'ON', 'USING', 'WINDOW', 'TRUNCATE',
])

const JOIN_PREFIX = new Set(['LEFT', 'RIGHT', 'FULL', 'INNER', 'OUTER', 'CROSS', 'NATURAL'])

const TIGHT_BEFORE = new Set(['(', '.', '::'])

export type SqlFormatOptions = { keywordCase: KeywordCase; indentSize: 2 | 4 | 'tab' }

export type SqlFormatResult = { ok: boolean; output: string; errors: SqlIssue[] }

const isValueToken = (t: SqlToken) => t.kind === 'word' || t.kind === 'number' || t.kind === 'string' || t.kind === 'qident' || t.kind === 'dollar'

export function formatSql(input: string, options: SqlFormatOptions): SqlFormatResult {
  const { tokens, errors } = tokenizeSql(input)
  const unit = options.indentSize === 'tab' ? '\t' : ' '.repeat(options.indentSize)
  const lines: string[] = []
  let current = ''
  let depth = 0
  const blockParens: boolean[] = []
  let caseDepth = 0
  let listMode: { depth: number; indent: number } | null = null
  let betweenPending = 0
  let tightNext = false
  let lastJoinPrefix = false
  let breakAfterBy = false
  let lineIndent = 0
  const caseIndents: number[] = []

  const keyword = (text: string) => {
    const upper = text.toUpperCase()
    if (!KEYWORDS.has(upper)) return text
    if (options.keywordCase === 'upper') return upper
    if (options.keywordCase === 'lower') return upper.toLowerCase()
    return text
  }

  const flush = () => {
    lines.push(current)
    current = ''
  }

  const breakLine = (extra = 0) => {
    if (current.trim()) flush()
    lineIndent = Math.max(0, depth + extra)
    current = unit.repeat(lineIndent)
  }

  const breakTo = (level: number) => {
    if (current.trim()) flush()
    lineIndent = Math.max(0, level)
    current = unit.repeat(lineIndent)
  }

  const append = (text: string, spaceBefore: boolean) => {
    if (!current.trim()) {
      current = current + text
      return
    }
    current = current + (spaceBefore && !current.endsWith(' ') ? ' ' : '') + text
  }

  const significantAfter = (from: number) => {
    for (let k = from; k < tokens.length; k++) {
      const t = tokens[k]
      if (t.kind !== 'line-comment' && t.kind !== 'block-comment') return t
    }
    return null
  }

  const startOfLine = () => !current.trim()

  let prev: SqlToken | null = null

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]

    if (token.kind === 'line-comment') {
      if (startOfLine()) current = current + token.text
      else append(token.text, true)
      flush()
      prev = null
      continue
    }
    if (token.kind === 'block-comment') {
      if (token.text.includes('\n')) {
        if (current.trim()) flush()
        for (const part of token.text.split('\n')) lines.push(part.trimEnd())
      } else {
        append(token.text, true)
      }
      prev = token
      continue
    }

    if (token.kind === 'op') {
      const text = token.text
      if (text === ';') {
        current = current.trimEnd() + ';'
        flush()
        listMode = null
        caseDepth = 0
        betweenPending = 0
        depth = 0
        blockParens.length = 0
        tightNext = false
        prev = null
        continue
      }
      if (text === ',') {
        current = current.trimEnd() + ','
        if (listMode && depth === listMode.depth) breakLine(listMode.indent)
        prev = token
        tightNext = false
        continue
      }
      if (text === '(') {
        const next = significantAfter(index + 1)
        const blockNext = next !== null && next.kind === 'word' && (next.text.toUpperCase() === 'SELECT' || next.text.toUpperCase() === 'WITH' || next.text.toUpperCase() === 'VALUES')
        const space = prev !== null && (prev.kind === 'word' ? KEYWORDS.has(prev.text.toUpperCase()) : !TIGHT_BEFORE.has(prev.text))
        append('(', space)
        blockParens.push(blockNext)
        depth++
        if (blockNext) breakLine()
        prev = token
        tightNext = false
        continue
      }
      if (text === ')') {
        const wasBlock = blockParens.pop() ?? false
        depth = Math.max(0, depth - 1)
        if (wasBlock) breakLine()
        current = current + ')'
        prev = token
        tightNext = false
        continue
      }
      if (text === '.') {
        current = current.trimEnd() + '.'
        prev = token
        tightNext = true
        continue
      }
      if (text === '::') {
        current = current.trimEnd() + '::'
        prev = token
        tightNext = true
        continue
      }
      if (text === '-' || text === '+') {
        const unary =
          prev === null ||
          (prev.kind === 'op' && prev.text !== ')') ||
          (prev.kind === 'word' && KEYWORDS.has(prev.text.toUpperCase()))
        if (unary) {
          append(text, true)
          tightNext = true
        } else {
          append(text, true)
          tightNext = false
        }
        prev = token
        continue
      }
      append(text, !startOfLine() && !(prev !== null && prev.kind === 'op' && TIGHT_BEFORE.has(prev.text)))
      prev = token
      tightNext = false
      continue
    }

    const upper = token.kind === 'word' ? token.text.toUpperCase() : ''

    if (upper === 'SELECT' || upper === 'SET' || upper === 'VALUES') {
      breakLine()
      current = current + keyword(token.text)
      listMode = { depth, indent: 1 }
      breakLine(1)
      prev = token
      tightNext = false
      continue
    }
    if ((upper === 'GROUP' || upper === 'ORDER') && significantAfter(index + 1)?.text.toUpperCase() === 'BY') {
      breakLine()
      current = current + keyword(token.text)
      listMode = { depth, indent: 1 }
      breakAfterBy = true
      prev = token
      tightNext = false
      continue
    }
    if (upper === 'CASE') {
      caseDepth++
      caseIndents.push(lineIndent)
      append(keyword(token.text), !startOfLine())
      prev = token
      tightNext = false
      continue
    }
    if (upper === 'END' && caseDepth > 0) {
      caseDepth--
      breakTo(caseIndents.pop() ?? lineIndent)
      current = current + keyword(token.text)
      prev = token
      tightNext = false
      continue
    }
    if (caseDepth > 0 && (upper === 'WHEN' || upper === 'ELSE')) {
      breakTo((caseIndents[caseIndents.length - 1] ?? lineIndent) + 1)
      current = current + keyword(token.text)
      prev = token
      tightNext = false
      continue
    }
    if (upper === 'BETWEEN') {
      betweenPending++
      append(keyword(token.text), !startOfLine() && !tightNext)
      prev = token
      tightNext = false
      continue
    }
    if ((upper === 'AND' || upper === 'OR') && caseDepth === 0) {
      if (upper === 'AND' && betweenPending > 0) {
        betweenPending--
        append(keyword(token.text), !startOfLine() && !tightNext)
      } else {
        breakLine(1)
        current = current + keyword(token.text)
      }
      prev = token
      tightNext = false
      continue
    }
    if (CLAUSE_BREAK.has(upper) || JOIN_PREFIX.has(upper)) {
      const joinClause = upper === 'JOIN' || upper === 'ON' || upper === 'USING' || JOIN_PREFIX.has(upper)
      if (upper === 'JOIN' && lastJoinPrefix) {
        append(keyword(token.text), true)
      } else if (JOIN_PREFIX.has(upper)) {
        if (lastJoinPrefix) append(keyword(token.text), true)
        else {
          breakLine(1)
          append(keyword(token.text), false)
        }
        lastJoinPrefix = true
        listMode = null
        prev = token
        tightNext = false
        continue
      } else {
        breakLine(joinClause ? 1 : 0)
        current = current + keyword(token.text)
      }
      lastJoinPrefix = false
      listMode = null
      prev = token
      tightNext = false
      continue
    }

    if (token.kind === 'word') {
      if (upper === 'BY' && breakAfterBy) {
        breakAfterBy = false
        append(keyword(token.text), true)
        breakLine(1)
        prev = token
        tightNext = false
        continue
      }
      lastJoinPrefix = false
      const tight = tightNext || (prev !== null && prev.kind === 'op' && TIGHT_BEFORE.has(prev.text))
      append(keyword(token.text), !startOfLine() && !tight && prev !== null)
      prev = token
      tightNext = false
      continue
    }

    const tight = tightNext || (prev !== null && prev.kind === 'op' && TIGHT_BEFORE.has(prev.text))
    append(token.text, !startOfLine() && !tight && prev !== null && (isValueToken(prev) || prev.kind === 'op' || prev.text === ')'))
    prev = token
    tightNext = false
  }

  if (current.trim()) flush()
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()

  return { ok: errors.length === 0, output: lines.join('\n'), errors }
}

export type SqlMinifyResult = { ok: boolean; output: string; errors: SqlIssue[]; commentsRemoved: number }

const WORD_CHAR = /[A-Za-z0-9_$\u0080-\uffff]/

export function minifySql(input: string): SqlMinifyResult {
  const { tokens, errors } = tokenizeSql(input)
  const parts: string[] = []
  let commentsRemoved = 0
  let lastToken: SqlToken | null = null

  for (const token of tokens) {
    if (token.kind === 'line-comment') {
      commentsRemoved++
      continue
    }
    if (token.kind === 'block-comment') {
      if (token.text.startsWith('/*!') || token.text.startsWith('/*+')) parts.push(token.text)
      else commentsRemoved++
      continue
    }
    const text = token.text
    if (lastToken) {
      const prevChar = lastToken.text[lastToken.text.length - 1] ?? ''
      const nextChar = text[0] ?? ''
      const prevClosed = lastToken.kind === 'string' || lastToken.kind === 'qident' || lastToken.kind === 'dollar'
      const nextOpens = token.kind === 'word' || token.kind === 'number' || token.kind === 'string' || token.kind === 'dollar'
      const wouldMerge = (WORD_CHAR.test(prevChar) && WORD_CHAR.test(nextChar)) || (prevClosed && nextOpens)
      const wouldComment = (prevChar === '-' && nextChar === '-') || (prevChar === '/' && nextChar === '*')
      if (wouldMerge || wouldComment) parts.push(' ')
    }
    parts.push(text)
    lastToken = token
  }

  return { ok: errors.length === 0, output: parts.join(''), errors, commentsRemoved }
}

// ---------------------------------------------------------------------------
// INSERT ... VALUES to JSON
// ---------------------------------------------------------------------------

type JsonValue = string | boolean | null | { raw: string } | JsonValue[] | { [key: string]: JsonValue }

const JSON_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/
const MAX_SAFE = '9007199254740991'

function isUnsafeInteger(text: string) {
  const digits = text.replace(/^-/, '')
  if (/[.eE]/.test(digits)) return false
  const normalised = digits.replace(/^0+/, '') || '0'
  if (normalised.length > MAX_SAFE.length) return true
  if (normalised.length < MAX_SAFE.length) return false
  return normalised > MAX_SAFE
}

function stringifyJson(value: JsonValue, indent = 0): string {
  const pad = ' '.repeat(indent)
  const padIn = ' '.repeat(indent + 2)
  if (value === null) return 'null'
  if (typeof value === 'boolean') return String(value)
  if (typeof value === 'string') return JSON.stringify(value)
  if (!Array.isArray(value) && 'raw' in value && typeof value.raw === 'string') return value.raw
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return `[\n${value.map((item) => padIn + stringifyJson(item, indent + 2)).join(',\n')}\n${pad}]`
  }
  const entries = Object.entries(value)
  if (entries.length === 0) return '{}'
  return `{\n${entries.map(([key, item]) => `${padIn}${JSON.stringify(key)}: ${stringifyJson(item, indent + 2)}`).join(',\n')}\n${pad}}`
}

export type SqlTableSummary = { name: string; rows: number }

export type SqlToJsonResult = {
  ok: boolean
  json: string
  tables: SqlTableSummary[]
  rows: number
  errors: SqlIssue[]
  warnings: SqlIssue[]
}

export function sqlToJson(input: string): SqlToJsonResult {
  const { tokens, errors } = tokenizeSql(input)
  const warnings: SqlIssue[] = []
  const statements: SqlToken[][] = []
  let currentStatement: SqlToken[] = []

  for (const token of tokens) {
    if (token.kind === 'line-comment' || token.kind === 'block-comment') continue
    if (token.kind === 'op' && token.text === ';') {
      if (currentStatement.length) statements.push(currentStatement)
      currentStatement = []
      continue
    }
    currentStatement.push(token)
  }
  if (currentStatement.length) statements.push(currentStatement)

  const data = new Map<string, JsonValue[]>()
  const rowsByTable = new Map<string, number>()
  let totalRows = 0

  const addRow = (table: string, row: JsonValue) => {
    const existing = data.get(table)
    if (existing) existing.push(row)
    else data.set(table, [row])
    rowsByTable.set(table, (rowsByTable.get(table) ?? 0) + 1)
    totalRows++
  }

  for (const statement of statements) {
    const errorCountBefore = errors.length
    const statementLine = statement[0]?.line ?? 1
    let k = 0
    const peek = () => statement[k]
    const take = () => statement[k++]
    const fail = (message: string) => errors.push({ message, line: statement[Math.min(k, statement.length - 1)]?.line ?? statementLine })

    const parseValue = (atValueStart: boolean): JsonValue | undefined => {
      const token = peek()
      if (!token) {
        fail('Expected a value')
        return undefined
      }
      if (token.kind === 'string') {
        take()
        return decodeSqlString(token.text)
      }
      if (token.kind === 'dollar') {
        take()
        const match = /^\$[^$]*\$/.exec(token.text)
        if (!match) return token.text
        return token.text.slice(match[0].length, Math.max(match[0].length, token.text.length - match[0].length))
      }
      if (token.kind === 'number') {
        if (!JSON_NUMBER.test(token.text)) {
          fail(`"${token.text}" is not a number JSON can represent; hex literals and leading zeros are rejected`)
          take()
          return undefined
        }
        if (isUnsafeInteger(token.text)) warnings.push({ message: `Integer ${token.text} is past 2^53 − 1 and a JavaScript consumer will round it`, line: token.line })
        take()
        return { raw: token.text }
      }
      if (token.kind === 'op' && (token.text === '-' || token.text === '+')) {
        if (!atValueStart) {
          fail('This is an expression, not a literal. Only strings, numbers, NULL, TRUE and FALSE can be converted')
          take()
          return undefined
        }
        const numberToken = statement[k + 1]
        if (!numberToken || numberToken.kind !== 'number') {
          fail(`Unary "${token.text}" is only supported in front of a numeric literal`)
          take()
          return undefined
        }
        const signed = token.text === '-' ? `-${numberToken.text}` : numberToken.text
        k += 2
        if (!JSON_NUMBER.test(signed)) {
          fail(`"${signed}" is not a number JSON can represent`)
          return undefined
        }
        return { raw: signed }
      }
      if (token.kind === 'word') {
        const upper = token.text.toUpperCase()
        take()
        if (upper === 'NULL') return null
        if (upper === 'TRUE') return true
        if (upper === 'FALSE') return false
        fail(`"${token.text}" is an expression, not a literal. Only strings, numbers, NULL, TRUE and FALSE can be converted`)
        return undefined
      }
      fail(`Unexpected token "${token.text.slice(0, 24)}" where a value was expected`)
      take()
      return undefined
    }

    const head = peek()
    if (!head || head.kind !== 'word' || head.text.toUpperCase() !== 'INSERT') {
      fail(`Only INSERT statements can be converted; this one starts with ${head ? `"${head.text.slice(0, 24)}"` : 'nothing'}`)
      continue
    }
    take()
    if (peek()?.kind === 'word' && peek()!.text.toUpperCase() === 'INTO') take()

    const nameParts: string[] = []
    const tableToken = peek()
    if (!tableToken || (tableToken.kind !== 'word' && tableToken.kind !== 'qident')) {
      fail('Expected a table name after INSERT INTO')
      continue
    }
    nameParts.push(unquoteIdent(tableToken.text))
    take()
    while (peek()?.kind === 'op' && peek()!.text === '.') {
      take()
      const part = peek()
      if (!part || (part.kind !== 'word' && part.kind !== 'qident')) {
        fail('Expected an identifier after the dot in a qualified table name')
        break
      }
      nameParts.push(unquoteIdent(part.text))
      take()
    }
    const table = nameParts.join('.')

    let columns: string[] | null = null
    if (peek()?.kind === 'op' && peek()!.text === '(') {
      take()
      columns = []
      while (peek()) {
        const col = peek()!
        if (col.kind === 'op' && col.text === ')') {
          take()
          break
        }
        if (col.kind === 'word' || col.kind === 'qident') {
          columns.push(unquoteIdent(col.text))
          take()
        } else {
          fail(`Unexpected token "${col.text.slice(0, 24)}" in the column list`)
          take()
          continue
        }
        const sep = peek()
        if (sep?.kind === 'op' && sep.text === ',') take()
        else if (sep?.kind === 'op' && sep.text === ')') {
          take()
          break
        } else {
          fail('Expected a comma or closing parenthesis in the column list')
          break
        }
      }
      const seen = new Set<string>()
      for (const column of columns) {
        if (seen.has(column)) fail(`Duplicate column "${column}" in the column list`)
        seen.add(column)
      }
    }

    const valuesWord = peek()
    if (!valuesWord || valuesWord.kind !== 'word' || valuesWord.text.toUpperCase() !== 'VALUES') {
      fail(`INSERT INTO ${table} has no VALUES clause. INSERT ... SELECT and DEFAULT VALUES are not supported`)
      continue
    }
    take()

    if (!columns || columns.length === 0) {
      fail(`INSERT INTO ${table} has no column list. Add one — without it there are no JSON keys to name`)
      continue
    }

    let sawTuple = false
    while (peek()) {
      const open = peek()!
      if (!(open.kind === 'op' && open.text === '(')) {
        fail(`Expected a VALUES tuple, found "${open.text.slice(0, 24)}"`)
        break
      }
      take()
      const row: JsonValue[] = []
      let broken = false
      let atValueStart = true
      while (peek()) {
        const valueToken = peek()!
        if (valueToken.kind === 'op' && valueToken.text === ')') {
          take()
          break
        }
        if (valueToken.kind === 'op' && valueToken.text === ',') {
          take()
          atValueStart = true
          continue
        }
        const parsed = parseValue(atValueStart)
        if (parsed === undefined) {
          broken = true
          break
        }
        row.push(parsed)
        atValueStart = false
      }
      if (broken) {
        break
      }
      sawTuple = true
      if (row.length !== columns.length) {
        fail(`Row ${(rowsByTable.get(table) ?? 0) + 1} for ${table} has ${row.length} value(s) but the column list has ${columns.length}`)
        break
      }
      const record: { [key: string]: JsonValue } = {}
      columns.forEach((column, columnIndex) => {
        record[column] = row[columnIndex]
      })
      addRow(table, record)
      if (peek()?.kind === 'op' && peek()!.text === ',') {
        take()
        continue
      }
      if (peek()) fail(`Unexpected token "${peek()!.text.slice(0, 24)}" after the VALUES tuples`)
      break
    }
    if (!sawTuple && errors.length === errorCountBefore) fail(`INSERT INTO ${table} has no readable VALUES tuples`)
  }

  const tables: SqlTableSummary[] = [...data.keys()].map((name) => ({ name, rows: rowsByTable.get(name) ?? 0 }))
  let json = ''
  if (errors.length === 0) {
    if (tables.length === 1) json = stringifyJson(data.get(tables[0].name)!)
    else if (tables.length > 1) {
      const combined: { [key: string]: JsonValue } = {}
      for (const table of tables) combined[table.name] = data.get(table.name)!
      json = stringifyJson(combined)
    }
  }

  return { ok: errors.length === 0 && tables.length > 0, json, tables, rows: totalRows, errors, warnings }
}

function unquoteIdent(text: string) {
  if (text.startsWith('"') && text.endsWith('"')) return text.slice(1, -1).replace(/""/g, '"')
  if (text.startsWith('`') && text.endsWith('`')) return text.slice(1, -1).replace(/``/g, '`')
  if (text.startsWith('[') && text.endsWith(']')) return text.slice(1, -1)
  return text
}

function decodeSqlString(text: string) {
  return text.slice(1, -1).replace(/''/g, "'")
}
