'use client'

import * as React from 'react'
import { InputPane, OptionsBar, OutputPane, ResultBanner, StatGrid, bytesOf } from '@/components/tool/panes'
import { Field } from '@/components/tool/controls'
import { generateCode, type CodegenLanguage } from '@/lib/tools/codegen'
import { parseJson } from '@/lib/tools/json'

const SAMPLE = `{
  "id": "usr_8f3a91",
  "name": "Anne Ås",
  "email": "anne@example.com",
  "verified": true,
  "avatarUrl": null,
  "roles": ["admin", "editor"],
  "profile": {
    "locale": "nb-NO",
    "timezone": "Europe/Oslo",
    "joinedAt": "2024-03-01T10:15:00Z"
  },
  "projects": [
    { "slug": "atlas", "stars": 128, "private": false },
    { "slug": "beacon", "private": true }
  ],
  "sessions": {
    "18f4c1a2-3b4d-4e5f-8a90-1b2c3d4e5f60": { "device": "iPhone 15", "lastSeen": "2026-11-30T08:12:00Z" },
    "28a5d2b3-4c5e-4f60-9b01-2c3d4e5f6a71": { "device": "MacBook Pro", "lastSeen": "2026-12-01T18:40:00Z" }
  }
}`

const META: Record<CodegenLanguage, { label: string; filename: string }> = {
  typescript: { label: 'TypeScript', filename: 'types.ts' },
  go: { label: 'Go', filename: 'models.go' },
  java: { label: 'Java', filename: 'Models.java' },
  python: { label: 'Python', filename: 'models.py' },
  rust: { label: 'Rust', filename: 'models.rs' },
  csharp: { label: 'C#', filename: 'Models.cs' },
  kotlin: { label: 'Kotlin', filename: 'Models.kt' },
  swift: { label: 'Swift', filename: 'Models.swift' },
}

export function JsonToCodeWorkspace({ language }: { language: CodegenLanguage }) {
  const meta = META[language]
  const [input, setInput] = React.useState(SAMPLE)
  const [rootName, setRootName] = React.useState('User')

  const parsed = React.useMemo(() => (input.trim() ? parseJson(input) : null), [input])
  const result = React.useMemo(() => {
    if (!input.trim()) return null
    return generateCode(input, language, rootName)
  }, [input, language, rootName])

  const code = result?.ok ? result.code : ''
  const warnings = result?.ok ? result.issues.filter((issue) => issue.severity === 'warning').length : 0
  const filename = language === 'java' && result?.ok ? `${result.rootName}.java` : meta.filename

  const banner = (() => {
    if (!result?.ok) return null
    if (result.rootShape === 'object') {
      return `Generated ${result.types} type declaration(s) covering ${result.fields} field(s)`
    }
    if (result.rootShape === 'array') {
      return result.types > 0
        ? `The root is a JSON array — ${result.rootName} describes one item of that array`
        : 'The root is a JSON array of plain values, so the output is a single type alias'
    }
    if (result.rootShape === 'empty') return 'The payload is an empty object, so the output is an open dictionary type'
    return 'The payload is a single value, so the output is a type alias rather than a class'
  })()

  return (
    <div className="space-y-4">
      <OptionsBar className="sm:grid-cols-2">
        <Field label="Root type name" hint="Used for the top-level class or alias. Changing it renames only that type." htmlFor="codegen-root-name">
          <input
            id="codegen-root-name"
            type="text"
            value={rootName}
            maxLength={48}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(event) => setRootName(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          />
        </Field>
        <div className="min-w-0">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">How types are named</p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            Nested objects take their key (<code className="font-mono text-slate-800">profile</code> →{' '}
            <code className="font-mono text-slate-800">Profile</code>); arrays take the singular (
            <code className="font-mono text-slate-800">projects</code> → <code className="font-mono text-slate-800">Project</code>
            ). Name collisions get a numeric suffix.
          </p>
        </div>
      </OptionsBar>

      <div className="grid gap-4 lg:grid-cols-2">
        <InputPane
          label="JSON input"
          ariaLabel="JSON input"
          value={input}
          onChange={setInput}
          error={Boolean(parsed) && !parsed?.ok}
          onSample={() => setInput(SAMPLE)}
          onFile={(content) => setInput(content)}
          placeholder="Paste an object, an array of objects, or a single JSON document…"
          stats={[
            { label: 'Bytes', value: String(bytesOf(input)) },
            { label: 'Parses', value: parsed?.ok ? 'yes' : 'no', tone: parsed?.ok ? 'good' : 'bad' },
          ]}
        />
        <OutputPane
          label={`${meta.label} output`}
          value={code}
          filename={filename}
          stats={[
            { label: 'Types', value: result?.ok ? String(result.types) : '—' },
            { label: 'Fields', value: result?.ok ? String(result.fields) : '—' },
            { label: 'Optional', value: result?.ok ? String(result.optionalFields) : '—' },
          ]}
        >
          {code}
        </OutputPane>
      </div>

      {result?.ok && banner ? (
        <ResultBanner
          tone={warnings > 0 ? 'warn' : 'good'}
          title={banner}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>Optional fields: {result.optionalFields} (absent from some records)</span>
              <span>Root name: {result.rootName}</span>
              <span>Warnings: {warnings}</span>
            </div>
          }
        />
      ) : null}

      {!parsed?.ok && input.trim() ? (
        <ResultBanner
          tone="bad"
          title="The input is not valid JSON"
          detail={
            parsed
              ? `First error at line ${parsed.errors[0]?.line}, column ${parsed.errors[0]?.column}: ${parsed.errors[0]?.message}`
              : undefined
          }
        />
      ) : null}

      {result?.ok && result.issues.length > 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-3.5">
          <h2 className="text-[0.8125rem] font-bold uppercase tracking-wider text-slate-600">What the model had to decide</h2>
          <ul className="mt-2 space-y-2">
            {result.issues.slice(0, 20).map((issue, index) => (
              <li key={`${issue.message}-${index}`} className="text-[0.8125rem] leading-relaxed text-slate-700">
                <span
                  className={
                    issue.severity === 'warning'
                      ? 'mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[0.625rem] font-bold uppercase text-amber-800'
                      : 'mr-1.5 rounded bg-sky-100 px-1.5 py-0.5 text-[0.625rem] font-bold uppercase text-sky-800'
                  }
                >
                  {issue.severity}
                </span>
                {issue.message}
                {issue.hint ? <span className="block pl-1 text-xs text-slate-500">{issue.hint}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {result?.ok ? (
        <StatGrid
          items={[
            { label: 'Types', value: String(result.types) },
            { label: 'Fields', value: String(result.fields) },
            { label: 'Optional fields', value: String(result.optionalFields), note: 'Absent from at least one record' },
            { label: 'Root shape', value: result.rootShape },
            { label: 'Output bytes', value: String(bytesOf(result.code)) },
            { label: 'Output lines', value: String(result.code.trimEnd().split('\n').length) },
            { label: 'Input bytes', value: String(bytesOf(input)) },
            { label: 'Warnings', value: String(warnings) },
          ]}
        />
      ) : null}
    </div>
  )
}
