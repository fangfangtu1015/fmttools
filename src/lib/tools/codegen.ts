import { parseJson, type JsonNode } from './json'

/**
 * JSON → typed model, then one emitter per language. The model is built from
 * the AST so number literals stay verbatim: `integer` vs `float` and the
 * 2^53 / int64 warnings are decided on the original text, not on a value that
 * has already been through a double.
 */

export type CodegenLanguage = 'typescript' | 'go' | 'java' | 'python' | 'rust' | 'csharp' | 'kotlin' | 'swift'

export type CodegenIssue = { severity: 'info' | 'warning'; message: string; hint?: string }

export type CodegenResult =
  | {
      ok: true
      language: CodegenLanguage
      code: string
      types: number
      fields: number
      optionalFields: number
      rootShape: 'object' | 'array' | 'scalar' | 'empty'
      rootName: string
      issues: CodegenIssue[]
    }
  | { ok: false; errors: { line: number; column: number; message: string; hint?: string }[] }

type Prim = 'string' | 'integer' | 'float' | 'boolean' | 'null'

type FieldAcc = { acc: Acc; present: number }
type ObjAcc = { keys: Map<string, FieldAcc>; total: number }
type Acc = { prims: Set<Prim>; arr: Acc | null; obj: ObjAcc | null; total: number; path: string }

type Ref =
  | { k: 'string' }
  | { k: 'integer' }
  | { k: 'float' }
  | { k: 'boolean' }
  | { k: 'null' }
  | { k: 'any' }
  | { k: 'array'; item: Ref }
  | { k: 'map'; value: Ref }
  | { k: 'record' }
  | { k: 'union'; refs: Ref[] }
  | { k: 'object'; id: number }

type Field = { key: string; ref: Ref; optional: boolean }
type Obj = { name: string; fields: Field[]; path: string }

type Ctx = {
  language: CodegenLanguage
  objects: Obj[]
  byAcc: Map<ObjAcc, number>
  used: Set<string>
  issues: CodegenIssue[]
}

const SAFE_INT = 9007199254740991
const INT64_MIN = -(2n ** 63n)
const INT64_MAX = 2n ** 63n - 1n

const RESERVED_TYPES: Record<CodegenLanguage, string[]> = {
  typescript: ['String', 'Number', 'Boolean', 'Object', 'Record', 'Array', 'Date', 'Map', 'Set', 'JSON'],
  go: ['String', 'Error', 'Any'],
  java: ['String', 'Object', 'Integer', 'Long', 'Double', 'Boolean', 'List', 'Map', 'Class'],
  python: ['List', 'Dict', 'Optional', 'Any', 'Dataclass', 'String', 'Object', 'None'],
  rust: ['String', 'Option', 'Vec', 'HashMap', 'Value', 'Result', 'Box'],
  csharp: ['String', 'Object', 'List', 'Dictionary', 'JsonElement', 'JsonSerializer', 'Class'],
  kotlin: ['String', 'Long', 'Double', 'Boolean', 'List', 'Map', 'JsonElement', 'Unit', 'Any'],
  swift: ['String', 'Int', 'Double', 'Bool', 'Array', 'Dictionary', 'Codable', 'Foundation'],
}

const NULLABLE_PRIMS: Record<CodegenLanguage, Record<'string' | 'integer' | 'float' | 'boolean', { base: string; nullable: string }>> = {
  typescript: {
    string: { base: 'string', nullable: 'string | null' },
    integer: { base: 'number', nullable: 'number | null' },
    float: { base: 'number', nullable: 'number | null' },
    boolean: { base: 'boolean', nullable: 'boolean | null' },
  },
  go: {
    string: { base: 'string', nullable: '*string' },
    integer: { base: 'int64', nullable: '*int64' },
    float: { base: 'float64', nullable: '*float64' },
    boolean: { base: 'bool', nullable: '*bool' },
  },
  java: {
    string: { base: 'String', nullable: 'String' },
    integer: { base: 'long', nullable: 'Long' },
    float: { base: 'double', nullable: 'Double' },
    boolean: { base: 'boolean', nullable: 'Boolean' },
  },
  python: {
    string: { base: 'str', nullable: 'Optional[str]' },
    integer: { base: 'int', nullable: 'Optional[int]' },
    float: { base: 'float', nullable: 'Optional[float]' },
    boolean: { base: 'bool', nullable: 'Optional[bool]' },
  },
  rust: {
    string: { base: 'String', nullable: 'Option<String>' },
    integer: { base: 'i64', nullable: 'Option<i64>' },
    float: { base: 'f64', nullable: 'Option<f64>' },
    boolean: { base: 'bool', nullable: 'Option<bool>' },
  },
  csharp: {
    string: { base: 'string', nullable: 'string?' },
    integer: { base: 'long', nullable: 'long?' },
    float: { base: 'double', nullable: 'double?' },
    boolean: { base: 'bool', nullable: 'bool?' },
  },
  kotlin: {
    string: { base: 'String', nullable: 'String?' },
    integer: { base: 'Long', nullable: 'Long?' },
    float: { base: 'Double', nullable: 'Double?' },
    boolean: { base: 'Boolean', nullable: 'Boolean?' },
  },
  swift: {
    string: { base: 'String', nullable: 'String?' },
    integer: { base: 'Int', nullable: 'Int?' },
    float: { base: 'Double', nullable: 'Double?' },
    boolean: { base: 'Bool', nullable: 'Bool?' },
  },
}

function newAcc(path: string): Acc {
  return { prims: new Set(), arr: null, obj: null, total: 0, path }
}

function mergeInto(acc: Acc, node: JsonNode, issues: CodegenIssue[]) {
  acc.total++
  switch (node.kind) {
    case 'string':
      acc.prims.add('string')
      return
    case 'boolean':
      acc.prims.add('boolean')
      return
    case 'null':
      acc.prims.add('null')
      return
    case 'number': {
      const isInteger = /^-?\d+$/.test(node.raw)
      acc.prims.add(isInteger ? 'integer' : 'float')
      if (isInteger) {
        const big = BigInt(node.raw)
        if (Math.abs(Number(node.raw)) > SAFE_INT) {
          issues.push({
            severity: 'warning',
            message: `${node.raw} at ${acc.path} is beyond 2^53-1, so a JavaScript-based consumer of this API sees a rounded value.`,            hint: 'If the field can hold identifiers of that size, model it as a string on both sides rather than a number.',
          })
        }
        if (big > INT64_MAX || big < INT64_MIN) {
          issues.push({
            severity: 'warning',
            message: `${node.raw} at ${acc.path} does not fit in a signed 64-bit integer.`,
            hint: 'Language types here use 64-bit integers; this value needs a string or a big-number type instead.',
          })
        }
      }
      return
    }
    case 'array': {
      if (!acc.arr) acc.arr = newAcc(`${acc.path}[]`)
      for (const item of node.items) mergeInto(acc.arr, item, issues)
      return
    }
    case 'object': {
      if (!acc.obj) acc.obj = { keys: new Map(), total: 0 }
      const obj = acc.obj
      obj.total++
      for (const member of node.members) {
        const existing = obj.keys.get(member.key)
        if (existing) {
          existing.present++
          mergeInto(existing.acc, member.value, issues)
        } else {
          const child = newAcc(`${acc.path}.${member.key}`)
          obj.keys.set(member.key, { acc: child, present: 1 })
          mergeInto(child, member.value, issues)
        }
      }
      return
    }
  }
}

/* ---------- identifiers ---------- */

function words(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
}

function pascal(input: string): string {
  const parts = words(input)
  const out = parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join('')
  if (!out) return ''
  return /^[0-9]/.test(out) ? `N${out}` : out
}

function camel(input: string): string {
  const p = pascal(input)
  return p ? p.charAt(0).toLowerCase() + p.slice(1) : ''
}

function snake(input: string): string {
  const parts = words(input).map((part) => part.toLowerCase())
  const out = parts.join('_')
  if (!out) return ''
  return /^[0-9]/.test(out) ? `n_${out}` : out
}

function singular(input: string): string {
  const lower = input.toLowerCase()
  if (lower.endsWith('ies') && input.length > 4) return `${input.slice(0, -3)}y`
  if (lower.endsWith('ses') && input.length > 4) return input.slice(0, -2)
  if (lower.endsWith('s') && !lower.endsWith('ss') && input.length > 3) return input.slice(0, -1)
  return input
}

const RESERVED_FIELDS: Record<CodegenLanguage, Set<string>> = {
  typescript: new Set(),
  go: new Set(),
  java: new Set(
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null record var yield sealed permits'.split(
      ' ',
    ),
  ),
  python: new Set(
    'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'.split(
      ' ',
    ),
  ),
  rust: new Set(
    'as break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while async await'.split(
      ' ',
    ),
  ),
  csharp: new Set(),
  kotlin: new Set(
    'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while private public protected internal abstract final open override const lateinit sealed data enum inner companion inline noinline crossinline reified suspend tailrec operator infix external annotation vararg out'.split(
      ' ',
    ),
  ),
  swift: new Set(
    'associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case catch continue default defer do else fallthrough for guard if in repeat return switch throw where while as Any false is nil self Self super throws true try'.split(
      ' ',
    ),
  ),
}

function uniqueField(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base)
    return base
  }
  let index = 2
  while (used.has(`${base}${index}`)) index++
  const next = `${base}${index}`
  used.add(next)
  return next
}

/* ---------- materialisation ---------- */

function looksLikeRecordId(obj: ObjAcc): boolean {
  if (obj.keys.size < 2) return false
  const keys = [...obj.keys.keys()]
  return keys.every((key) => /^\d+$/.test(key) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key))
}

function mergeAccInto(target: Acc, source: Acc) {
  target.total += source.total
  for (const prim of source.prims) target.prims.add(prim)
  if (source.arr) {
    if (!target.arr) target.arr = newAcc(source.arr.path)
    mergeAccInto(target.arr, source.arr)
  }
  if (source.obj) {
    if (!target.obj) target.obj = { keys: new Map(), total: 0 }
    target.obj.total += source.obj.total
    for (const [key, field] of source.obj.keys) {
      const existing = target.obj.keys.get(key)
      if (existing) {
        existing.present += field.present
        mergeAccInto(existing.acc, field.acc)
      } else {
        target.obj.keys.set(key, { acc: field.acc, present: field.present })
      }
    }
  }
}

function uniqueTypeName(hint: string, ctx: Ctx): string {
  const base = pascal(hint) || 'Root'
  const truncated = base.length > 48 ? base.slice(0, 48) : base
  const reserved = new Set(RESERVED_TYPES[ctx.language])
  let candidate = truncated
  let index = 2
  while (ctx.used.has(candidate) || reserved.has(candidate)) {
    candidate = `${truncated}${index}`
    index++
  }
  ctx.used.add(candidate)
  return candidate
}

function materialise(acc: Acc, hint: string, ctx: Ctx): Ref {
  const variants: Ref[] = []
  if (acc.obj) variants.push(materialiseObject(acc.obj, hint, ctx))
  if (acc.arr) variants.push({ k: 'array', item: materialise(acc.arr, singular(hint), ctx) })
  if (acc.prims.has('string')) variants.push({ k: 'string' })
  if (acc.prims.has('integer')) variants.push({ k: 'integer' })
  if (acc.prims.has('float')) variants.push({ k: 'float' })
  if (acc.prims.has('boolean')) variants.push({ k: 'boolean' })
  if (acc.prims.has('null')) variants.push({ k: 'null' })
  if (variants.length === 0) return { k: 'any' }
  if (variants.length === 1) return variants[0]
  return { k: 'union', refs: variants }
}

function materialiseObject(obj: ObjAcc, hint: string, ctx: Ctx): Ref {
  const known = ctx.byAcc.get(obj)
  if (known !== undefined) return { k: 'object', id: known }

  if (obj.keys.size === 0) {
    ctx.issues.push({ severity: 'info', message: `The object at ${hint || 'the root'} is empty, so no fields can be named.`, hint: 'An open dictionary is the only honest type for `{}`.' })
    return { k: 'record' }
  }

  if (looksLikeRecordId(obj)) {
    const merged = newAcc(`${hint}.*`)
    for (const field of obj.keys.values()) mergeAccInto(merged, field.acc)
    ctx.issues.push({
      severity: 'info',
      message: `The object at ${hint} is keyed by record ids, so it is modelled as a dictionary rather than a class with one field per id.`,
    })
    return { k: 'map', value: materialise(merged, singular(hint), ctx) }
  }

  const name = uniqueTypeName(hint, ctx)
  const index = ctx.objects.length
  const entry: Obj = { name, fields: [], path: hint }
  ctx.objects.push(entry)
  ctx.byAcc.set(obj, index)

  for (const [key, field] of obj.keys) {
    entry.fields.push({
      key,
      ref: materialise(field.acc, key, ctx),
      optional: field.present < obj.total,
    })
  }
  return { k: 'object', id: index }
}

/* ---------- shared rendering helpers ---------- */

function splitNull(ref: Ref): { base: Ref; nullable: boolean } {
  if (ref.k === 'null') return { base: { k: 'any' }, nullable: true }
  if (ref.k === 'union') {
    const rest = ref.refs.filter((item) => item.k !== 'null')
    const nullable = rest.length !== ref.refs.length
    if (rest.length === 0) return { base: { k: 'any' }, nullable: true }
    if (rest.length === 1) return { base: rest[0], nullable }
    return { base: { k: 'union', refs: rest }, nullable }
  }
  return { base: ref, nullable: false }
}

/* ---------- TypeScript ---------- */

function tsType(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  const { base, nullable } = splitNull(ref)
  const inner = tsBase(base, ctx, objects)
  return nullable && inner !== 'unknown' ? `${inner} | null` : inner
}

function tsBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'string'
    case 'integer':
    case 'float':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'null':
      return 'null'
    case 'any':
      return 'unknown'
    case 'record':
      return 'Record<string, unknown>'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `Record<string, ${tsType(ref.value, ctx, objects)}>`
    case 'array': {
      const item = tsType(ref.item, ctx, objects)
      return /[|]/.test(item) ? `(${item})[]` : `${item}[]`
    }
    case 'union':
      return [...new Set(ref.refs.filter((item) => item.k !== 'null').map((item) => tsBase(item, ctx, objects)))].join(' | ') || 'null'
  }
}

function tsFieldName(key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key)
}

function emitTypeScript(model: Model): string {
  const lines: string[] = []
  for (const obj of model.objects) {
    lines.push(`export interface ${obj.name} {`)
    for (const field of obj.fields) {
      const name = tsFieldName(field.key)
      const mark = field.optional ? '?' : ''
      lines.push(`  ${name}${mark}: ${tsType(field.ref, model.ctx, model.objects)}`)
    }
    lines.push('}', '')
  }
  if (model.objects.length === 0) {
    lines.unshift(`export type ${model.rootName} = ${tsType(model.rootRef, model.ctx, model.objects)}`, '')
  }
  return lines.join('\n').trimEnd() + '\n'
}

/* ---------- Go ---------- */

function goType(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  const { base, nullable } = splitNull(ref)
  const inner = goBase(base, ctx, objects)
  if (!nullable) return inner
  if (inner.startsWith('[]') || inner.startsWith('map[') || inner === 'any') return inner
  return `*${inner}`
}

function goBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'string'
    case 'integer':
      return 'int64'
    case 'float':
      return 'float64'
    case 'boolean':
      return 'bool'
    case 'null':
      return 'any'
    case 'any':
      return 'any'
    case 'record':
      return 'map[string]any'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `map[string]${goType(ref.value, ctx, objects)}`
    case 'array':
      return `[]${goType(ref.item, ctx, objects)}`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: `A field is more than one type; it is typed as \`any\`.`, hint: 'Mixed fields are the one place these structs stop being useful — fix the producer if you can.' })
      return 'any'
  }
}

function emitGo(model: Model): string {
  const blocks: string[] = ['package main', '']
  for (const obj of model.objects) {
    const used = new Set<string>()
    const rows = obj.fields.map((field) => {
      const name = uniqueField(pascal(field.key) || 'Field', used)
      let type = goType(field.ref, model.ctx, model.objects)
      if (field.optional && !type.startsWith('[]') && !type.startsWith('map[') && type !== 'any' && !type.startsWith('*')) {
        type = `*${type}`
      }
      const tag = `json:"${escapeGoTag(field.key)}${field.optional ? ',omitempty' : ''}"`
      return { name, type, tag: '`' + tag + '`' }
    })
    const nameWidth = Math.max(0, ...rows.map((row) => row.name.length))
    const typeWidth = Math.max(0, ...rows.map((row) => row.type.length))
    const body = rows
      .map((row) => `\t${row.name.padEnd(nameWidth)} ${row.type.padEnd(typeWidth)} ${row.tag}`.replace(/\s+$/, ''))
      .join('\n')
    blocks.push(`type ${obj.name} struct {`, body, '}', '')
  }
  if (model.objects.length === 0) {
    const type = goType(model.rootRef, model.ctx, model.objects)
    if (type === 'any') {
      blocks.push('// The payload has no fixed shape, so there is no named type to generate.')
    } else {
      blocks.push(`type ${model.rootName} ${type}`)
    }
  }
  return blocks.join('\n').trimEnd() + '\n'
}

function escapeGoTag(key: string): string {
  return key.replace(/[\\`"\u0000-\u001f]/g, '')
}

/* ---------- Java ---------- */

function javaType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  return javaBase(base, ctx, objects, nullable || forceNullable)
}

function javaBase(ref: Ref, ctx: Ctx, objects: Obj[], nullable: boolean): string {
  const prims = NULLABLE_PRIMS.java
  switch (ref.k) {
    case 'string':
      return 'String'
    case 'integer':
      return nullable ? prims.integer.nullable : prims.integer.base
    case 'float':
      return nullable ? prims.float.nullable : prims.float.base
    case 'boolean':
      return nullable ? prims.boolean.nullable : prims.boolean.base
    case 'null':
      return 'Object'
    case 'any':
      return 'Object'
    case 'record':
      return 'Map<String, Object>'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `Map<String, ${javaType(ref.value, ctx, objects, true)}>`
    case 'array':
      return `List<${javaType(ref.item, ctx, objects, true)}>`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type; it is typed as `Object`.', hint: 'Cast it where you read it, or fix the producer so the field is stable.' })
      return 'Object'
  }
}

function javaFieldName(key: string, used: Set<string>): string {
  let name = camel(key) || 'value'
  if (RESERVED_FIELDS.java.has(name)) name = `${name}_`
  return uniqueField(name, used)
}

function emitJava(model: Model): string {
  let anyRenamed = false
  const blocks: string[] = []
  model.objects.forEach((obj, index) => {
    const used = new Set<string>()
    const rows = obj.fields.map((field) => {
      const name = javaFieldName(field.key, used)
      const renamed = name !== field.key
      if (renamed) anyRenamed = true
      const annotation = renamed ? `    @JsonProperty("${field.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")\n` : ''
      const type = javaType(field.ref, model.ctx, model.objects, field.optional)
      return `${annotation}    public ${type} ${name};`
    })
    const keyword = index === 0 ? 'public class' : 'class'
    blocks.push(`${keyword} ${obj.name} {`, rows.join('\n'), '}', '')
  })
  if (model.objects.length === 0) blocks.push(`// ${model.rootName} maps to ${javaType(model.rootRef, model.ctx, model.objects)}; no class is generated for it.`)
  const body = blocks.join('\n')
  const imports: string[] = []
  if (anyRenamed) imports.push('import com.fasterxml.jackson.annotation.JsonProperty;')
  if (/\bList</.test(body)) imports.push('import java.util.List;')
  if (/\bMap</.test(body)) imports.push('import java.util.Map;')
  const header = imports.length ? `${imports.join('\n')}\n\n` : ''
  return (header + body).replace(/^\n+/, '').trimEnd() + '\n'
}

/* ---------- Python ---------- */

function pythonType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  const inner = pythonBase(base, ctx, objects)
  return nullable || forceNullable ? `Optional[${inner}]` : inner
}

function pythonBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'str'
    case 'integer':
      return 'int'
    case 'float':
      return 'float'
    case 'boolean':
      return 'bool'
    case 'null':
      return 'Any'
    case 'any':
      return 'Any'
    case 'record':
      return 'Dict[str, Any]'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `Dict[str, ${pythonType(ref.value, ctx, objects)}]`
    case 'array':
      return `List[${pythonType(ref.item, ctx, objects)}]`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type; it is typed as `Any`.', hint: 'A union of several shapes cannot be a dataclass field; validate it where it is read.' })
      return 'Any'
  }
}

function pythonFieldName(key: string, used: Set<string>): string {
  let name = snake(key) || 'value'
  if (RESERVED_FIELDS.python.has(name)) name = `${name}_`
  return uniqueField(name, used)
}

function emitPython(model: Model): string {
  const body: string[] = []
  for (const obj of model.objects) {
    const used = new Set<string>()
    const required: string[] = []
    const optionalFields: string[] = []
    for (const field of obj.fields) {
      const name = pythonFieldName(field.key, used)
      if (field.optional) {
        optionalFields.push(`    ${name}: ${pythonType(field.ref, model.ctx, model.objects, true)} = None`)
      } else {
        required.push(`    ${name}: ${pythonType(field.ref, model.ctx, model.objects)}`)
      }
    }
    body.push('@dataclass', `class ${obj.name}:`, [...required, ...optionalFields].join('\n') || '    pass', '')
  }
  if (model.objects.length === 0) {
    body.push(`${model.rootName} = ${pythonType(model.rootRef, model.ctx, model.objects)}`, '')
  }

  const text = body.join('\n')
  const typing: string[] = []
  if (/\bAny\b/.test(text)) typing.push('Any')
  if (/\bDict\[/.test(text)) typing.push('Dict')
  if (/\bList\[/.test(text)) typing.push('List')
  if (/\bOptional\[/.test(text)) typing.push('Optional')
  const head = ['from __future__ import annotations', '', 'from dataclasses import dataclass']
  head.push(typing.length ? `from typing import ${typing.sort().join(', ')}` : '', '')

  return [...head, ...body].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/* ---------- Rust ---------- */

function rustType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  const inner = rustBase(base, ctx, objects)
  return nullable || forceNullable ? `Option<${inner}>` : inner
}

function rustBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'String'
    case 'integer':
      return 'i64'
    case 'float':
      return 'f64'
    case 'boolean':
      return 'bool'
    case 'null':
      return 'Value'
    case 'any':
      return 'Value'
    case 'record':
      return 'HashMap<String, Value>'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `HashMap<String, ${rustType(ref.value, ctx, objects)}>`
    case 'array':
      return `Vec<${rustType(ref.item, ctx, objects)}>`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type; it is typed as `serde_json::Value`.', hint: 'Match on the Value where you read it, or split the field at the source.' })
      return 'Value'
  }
}

function rustFieldName(key: string, used: Set<string>): string {
  const raw = snake(key) || 'value'
  const escaped = RESERVED_FIELDS.rust.has(raw) ? `r#${raw}` : raw
  return uniqueField(escaped, used)
}

function emitRust(model: Model): string {
  const body: string[] = []
  for (const obj of model.objects) {
    const used = new Set<string>()
    const rows: string[] = []
    for (const field of obj.fields) {
      const name = rustFieldName(field.key, used)
      const attrs: string[] = []
      const renameNeeded = name.replace(/^r#/, '') !== field.key
      const serdeArgs: string[] = []
      if (renameNeeded) serdeArgs.push(`rename = "${field.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
      if (field.optional) {
        serdeArgs.push('default')
        serdeArgs.push('skip_serializing_if = "Option::is_none"')
      }
      if (serdeArgs.length) attrs.push(`    #[serde(${serdeArgs.join(', ')})]`)
      const type = rustType(field.ref, model.ctx, model.objects, field.optional)
      rows.push(`${attrs.join('\n')}${attrs.length ? '\n' : ''}    pub ${name}: ${type},`)
    }
    body.push('#[derive(Debug, Clone, Serialize, Deserialize)]', `pub struct ${obj.name} {`, rows.join('\n'), '}', '')
  }
  if (model.objects.length === 0) {
    body.push(`pub type ${model.rootName} = ${rustType(model.rootRef, model.ctx, model.objects)};`)
  }

  const text = body.join('\n')
  const lines: string[] = ['use serde::{Deserialize, Serialize};']
  if (/\bHashMap</.test(text)) lines.push('use std::collections::HashMap;')
  if (/\bValue\b/.test(text)) lines.push('use serde_json::Value;')
  lines.push('', ...body)
  return lines.join('\n').trimEnd() + '\n'
}

/* ---------- C# ---------- */

function csharpType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  const inner = csharpBase(base, ctx, objects)
  if (!nullable && !forceNullable) return inner
  return `${inner}?`
}

function csharpBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'string'
    case 'integer':
      return 'long'
    case 'float':
      return 'double'
    case 'boolean':
      return 'bool'
    case 'null':
      return 'JsonElement'
    case 'any':
      return 'JsonElement'
    case 'record':
      return 'Dictionary<string, JsonElement>'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `Dictionary<string, ${csharpType(ref.value, ctx, objects)}>`
    case 'array':
      return `List<${csharpType(ref.item, ctx, objects)}>`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type; it is typed as `JsonElement`.', hint: 'Read it with ValueKind where it is used, or make the producer send one shape.' })
      return 'JsonElement'
  }
}

function csharpFieldName(key: string, used: Set<string>): string {
  return uniqueField(pascal(key) || 'Value', used)
}

function emitCsharp(model: Model): string {
  const body: string[] = []
  for (const obj of model.objects) {
    const used = new Set<string>()
    const rows: string[] = []
    for (const field of obj.fields) {
      const name = csharpFieldName(field.key, used)
      const attr = name === field.key ? '' : `    [JsonPropertyName("${field.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")]\n`
      const type = csharpType(field.ref, model.ctx, model.objects, field.optional)
      const initializer = !type.endsWith('?') && type === 'string' ? ' = "";' : !type.endsWith('?') && type.startsWith('List<') ? ' = new();' : !type.endsWith('?') && type.startsWith('Dictionary<') ? ' = new();' : ''
      rows.push(`${attr}    public ${type} ${name} { get; set; }${initializer}`)
    }
    body.push(`public class ${obj.name}`, '{', rows.join('\n\n'), '}', '')
  }
  if (model.objects.length === 0) body.push(`// ${model.rootName} maps to ${csharpType(model.rootRef, model.ctx, model.objects)}; no class is generated for it.`)

  const text = body.join('\n')
  const header: string[] = []
  if (/\bList</.test(text) || /\bDictionary</.test(text)) header.push('using System.Collections.Generic;')
  if (/\bJsonElement\b/.test(text)) header.push('using System.Text.Json;')
  if (/\bJsonPropertyName\(/.test(text)) header.push('using System.Text.Json.Serialization;')
  if (header.length) header.push('')
  return [...header, ...body].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/* ---------- Kotlin ---------- */

function kotlinType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  const inner = kotlinBase(base, ctx, objects)
  return nullable || forceNullable ? `${inner}?` : inner
}

function kotlinBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'String'
    case 'integer':
      return 'Long'
    case 'float':
      return 'Double'
    case 'boolean':
      return 'Boolean'
    case 'null':
      return 'JsonElement'
    case 'any':
      return 'JsonElement'
    case 'record':
      return 'Map<String, JsonElement>'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `Map<String, ${kotlinType(ref.value, ctx, objects)}>`
    case 'array':
      return `List<${kotlinType(ref.item, ctx, objects)}>`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type; it is typed as `JsonElement`.', hint: 'Decode it once where it is used, or make the producer send one shape.' })
      return 'JsonElement'
  }
}

function kotlinFieldName(key: string, used: Set<string>): string {
  const base = camel(key) || 'value'
  const deduped = uniqueField(base, used)
  return RESERVED_FIELDS.kotlin.has(base) ? `\`${deduped}\`` : deduped
}

function emitKotlin(model: Model): string {
  const body: string[] = []
  for (const obj of model.objects) {
    const used = new Set<string>()
    const rows: string[] = []
    for (const field of obj.fields) {
      const name = kotlinFieldName(field.key, used)
      const bare = name.replace(/`/g, '')
      const annotation = bare === field.key ? '' : `    @SerialName("${field.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")\n`
      const type = kotlinType(field.ref, model.ctx, model.objects, field.optional)
      const suffix = field.optional ? ' = null' : ''
      rows.push(`${annotation}    val ${name}: ${type}${suffix},`)
    }
    body.push('@Serializable', `data class ${obj.name}(`, rows.join('\n'), ')', '')
  }
  if (model.objects.length === 0) {
    body.push(`typealias ${model.rootName} = ${kotlinType(model.rootRef, model.ctx, model.objects)}`, '')
  }

  const text = body.join('\n')
  const header = ['import kotlinx.serialization.Serializable']
  if (/\bSerialName\(/.test(text)) header.push('import kotlinx.serialization.SerialName')
  if (/\bJsonElement\b/.test(text)) header.push('import kotlinx.serialization.json.JsonElement')
  header.push('')
  return [...header, ...body].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/* ---------- Swift ---------- */

function swiftType(ref: Ref, ctx: Ctx, objects: Obj[], forceNullable = false): string {
  const { base, nullable } = splitNull(ref)
  const inner = swiftBase(base, ctx, objects)
  return nullable || forceNullable ? `${inner}?` : inner
}

function swiftBase(ref: Ref, ctx: Ctx, objects: Obj[]): string {
  switch (ref.k) {
    case 'string':
      return 'String'
    case 'integer':
      return 'Int'
    case 'float':
      return 'Double'
    case 'boolean':
      return 'Bool'
    case 'null':
      return 'JSONValue'
    case 'any':
      return 'JSONValue'
    case 'record':
      return '[String: JSONValue]'
    case 'object':
      return objects[ref.id].name
    case 'map':
      return `[String: ${swiftType(ref.value, ctx, objects)}]`
    case 'array':
      return `[${swiftType(ref.item, ctx, objects)}]`
    case 'union':
      ctx.issues.push({ severity: 'warning', message: 'A field is more than one type, so it decodes into a small `JSONValue` enum emitted below.', hint: 'Switch on the case where you read it.' })
      return 'JSONValue'
  }
}

function swiftFieldName(key: string, used: Set<string>): string {
  const base = camel(key) || 'value'
  const deduped = uniqueField(base, used)
  return RESERVED_FIELDS.swift.has(base) ? `\`${deduped}\`` : deduped
}

function emitSwift(model: Model): string {
  const body: string[] = []
  for (const obj of model.objects) {
    const used = new Set<string>()
    const props: string[] = []
    const keys: { prop: string; key: string }[] = []
    for (const field of obj.fields) {
      const name = swiftFieldName(field.key, used)
      props.push(`    let ${name}: ${swiftType(field.ref, model.ctx, model.objects, field.optional)}`)
      keys.push({ prop: name, key: field.key })
    }
    const renamed = keys.some((item) => item.prop.replace(/`/g, '') !== item.key)
    const codingKeys = renamed
      ? ['', '    enum CodingKeys: String, CodingKey {', ...keys.map((item) => `        case ${item.prop}${item.prop.replace(/`/g, '') === item.key ? '' : ` = "${item.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`}`), '    }']
      : []
    body.push(`struct ${obj.name}: Codable {`, props.join('\n'), ...codingKeys, '}', '')
  }
  if (model.objects.length === 0) {
    body.push(`typealias ${model.rootName} = ${swiftType(model.rootRef, model.ctx, model.objects)}`, '')
  }

  const text = body.join('\n')
  const blocks: string[] = ['import Foundation', '', ...body]
  if (/\bJSONValue\b/.test(text)) blocks.push(SWIFT_JSON_VALUE)
  return blocks.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

const SWIFT_JSON_VALUE = `enum JSONValue: Codable {
    case string(String)
    case number(Double)
    case bool(Bool)
    case object([String: JSONValue])
    case array([JSONValue])
    case null

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if container.decodeNil() {
            self = .null
        } else if let value = try? container.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? container.decode(Double.self) {
            self = .number(value)
        } else if let value = try? container.decode(String.self) {
            self = .string(value)
        } else if let value = try? container.decode([JSONValue].self) {
            self = .array(value)
        } else if let value = try? container.decode([String: JSONValue].self) {
            self = .object(value)
        } else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "Unsupported JSON value")
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let value): try container.encode(value)
        case .number(let value): try container.encode(value)
        case .bool(let value): try container.encode(value)
        case .object(let value): try container.encode(value)
        case .array(let value): try container.encode(value)
        case .null: try container.encodeNil()
        }
    }
}
`

/* ---------- entry point ---------- */

type Model = {
  ctx: Ctx
  objects: Obj[]
  rootRef: Ref
  rootName: string
  rootShape: 'object' | 'array' | 'scalar' | 'empty'
}

const EMITTERS: Record<CodegenLanguage, (model: Model) => string> = {
  typescript: emitTypeScript,
  go: emitGo,
  java: emitJava,
  python: emitPython,
  rust: emitRust,
  csharp: emitCsharp,
  kotlin: emitKotlin,
  swift: emitSwift,
}

export function generateCode(source: string, language: CodegenLanguage, rootNameInput: string): CodegenResult {
  const parsed = parseJson(source)
  if (!parsed.ok || !parsed.node) {
    return {
      ok: false,
      errors: (parsed.errors.length ? parsed.errors : parsed.diagnostics).slice(0, 5).map((item) => ({
        line: item.line,
        column: item.column,
        message: item.message,
        hint: item.hint,
      })),
    }
  }

  const issues: CodegenIssue[] = []
  const rootAcc = newAcc('root')
  mergeInto(rootAcc, parsed.node, issues)

  const rootName = pascal(rootNameInput) || 'Root'
  const ctx: Ctx = { language, objects: [], byAcc: new Map(), used: new Set(), issues: [] }
  const rootRef = materialise(rootAcc, rootName, ctx)
  const rootShape: Model['rootShape'] =
    parsed.node.kind === 'object'
      ? rootAcc.obj && rootAcc.obj.keys.size === 0
        ? 'empty'
        : 'object'
      : parsed.node.kind === 'array'
        ? 'array'
        : 'scalar'

  const model: Model = { ctx, objects: ctx.objects, rootRef, rootName, rootShape }
  const code = EMITTERS[language](model)

  let optionalFields = 0
  let fields = 0
  for (const obj of ctx.objects) {
    fields += obj.fields.length
    optionalFields += obj.fields.filter((field) => field.optional).length
  }

  const deduped: CodegenIssue[] = []
  const seen = new Set<string>()
  for (const issue of [...issues, ...ctx.issues]) {
    const key = `${issue.severity}|${issue.message}`
    if (seen.has(key)) continue
    seen.add(key)
    deduped.push(issue)
  }

  return {
    ok: true,
    language,
    code,
    types: ctx.objects.length,
    fields,
    optionalFields,
    rootShape,
    rootName,
    issues: deduped,
  }
}
