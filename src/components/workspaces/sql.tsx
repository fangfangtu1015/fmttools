'use client'

import * as React from 'react'
import { InputPane, OptionsBar, OutputPane, ResultBanner, StatGrid, bytesOf } from '@/components/tool/panes'
import { Field, Segmented } from '@/components/tool/controls'
import { formatSql, minifySql, sqlToJson, type KeywordCase } from '@/lib/tools/sql'

export type SqlMode = 'format' | 'minify' | 'to-json'

const SAMPLES: Record<SqlMode, string> = {
  format: `select u.id, u.email, count(o.id) as orders,
  case when u.active then 'yes' else 'no' end as status
from users u
left join orders o on o.user_id = u.id and o.deleted_at is null
where u.created_at > '2024-01-01' and u.country in ('NO', 'SE')
  or u.vip = true
group by u.id, u.email
order by orders desc
limit 10;`,
  minify: `-- Weekly report query
SELECT
  o.id,
  o.customer_id,
  o.total
FROM orders AS o
WHERE o.created_at >= '2026-01-01'
  AND o.total > 0
  /* keep totals positive */
ORDER BY o.total DESC;`,
  'to-json': `INSERT INTO users (id, name, active, balance, nickname) VALUES
  (1, 'O''Brien', TRUE, -12.5, NULL),
  (2, 'Zoë', FALSE, 1000, 'z'),
  (3, 'Ada', TRUE, 42, 'ada');

INSERT INTO tags (id, label) VALUES (1, 'admin'), (2, 'beta');`,
}

const LABELS: Record<SqlMode, { input: string; output: string; filename: string; mime: string; placeholder: string }> = {
  format: {
    input: 'SQL input',
    output: 'Formatted SQL',
    filename: 'formatted.sql',
    mime: 'application/sql;charset=utf-8',
    placeholder: 'Paste a SELECT, INSERT, UPDATE or any other statement…',
  },
  minify: {
    input: 'SQL input',
    output: 'Minified SQL',
    filename: 'minified.sql',
    mime: 'application/sql;charset=utf-8',
    placeholder: 'Paste a query with comments and indentation to strip…',
  },
  'to-json': {
    input: 'INSERT statements',
    output: 'JSON output',
    filename: 'data.json',
    mime: 'application/json;charset=utf-8',
    placeholder: 'INSERT INTO t (a, b) VALUES (1, 2), (3, 4);',
  },
}

export function SqlWorkspace({ mode }: { mode: SqlMode }) {
  const labels = LABELS[mode]
  const [input, setInput] = React.useState(SAMPLES[mode])
  const [keywordCase, setKeywordCase] = React.useState<KeywordCase>('upper')
  const [indent, setIndent] = React.useState<'2' | '4' | 'tab'>('2')

  const indentSize = indent === 'tab' ? 'tab' : indent === '4' ? 4 : 2

  const formatted = React.useMemo(() => {
    if (mode !== 'format' || !input.trim()) return null
    return formatSql(input, { keywordCase, indentSize })
  }, [mode, input, keywordCase, indentSize])

  const minified = React.useMemo(() => {
    if (mode !== 'minify' || !input.trim()) return null
    return minifySql(input)
  }, [mode, input])

  const converted = React.useMemo(() => {
    if (mode !== 'to-json' || !input.trim()) return null
    return sqlToJson(input)
  }, [mode, input])

  const output =
    mode === 'format' ? (formatted?.ok ? formatted.output : '') : mode === 'minify' ? (minified?.ok ? minified.output : '') : converted?.ok ? converted.json : ''

  const errors = mode === 'format' ? formatted?.errors ?? [] : mode === 'minify' ? minified?.errors ?? [] : converted?.errors ?? []
  const warnings = mode === 'to-json' ? converted?.warnings ?? [] : []

  const inputBytes = bytesOf(input)
  const outputBytes = bytesOf(output)
  const savedPercent = inputBytes > 0 ? Math.round(((inputBytes - outputBytes) / inputBytes) * 100) : 0

  const firstError = errors[0]
  const showError = Boolean(input.trim()) && errors.length > 0
  const showWarnings = Boolean(converted?.ok) && warnings.length > 0

  return (
    <div className="space-y-4">
      {mode === 'format' ? (
        <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Keyword case" htmlFor="sql-keyword-case">
            <Segmented
              legend="Keyword case"
              value={keywordCase}
              onChange={(value) => setKeywordCase(value as KeywordCase)}
              options={[
                { value: 'upper', label: 'UPPER' },
                { value: 'lower', label: 'lower' },
                { value: 'preserve', label: 'As written' },
              ]}
            />
          </Field>
          <Field label="Indent" htmlFor="sql-indent">
            <Segmented
              legend="Indent size"
              value={indent}
              onChange={(value) => setIndent(value as '2' | '4' | 'tab')}
              options={[
                { value: '2', label: '2 spaces' },
                { value: '4', label: '4 spaces' },
                { value: 'tab', label: 'Tab' },
              ]}
            />
          </Field>
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What changes</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              Keywords, clause breaks and indentation. String contents, quoted identifiers, comments and numeric literals are printed exactly as
              written.
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What does not</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              The formatter re-indents tokens; it does not validate SQL or execute it. Unbalanced quotes are reported, but a statement can be
              perfectly indented and still be invalid.
            </p>
          </div>
        </OptionsBar>
      ) : null}

      {mode === 'to-json' ? (
        <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 lg:col-span-2">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">Accepted statements</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              <code className="font-mono text-slate-800">INSERT INTO table (columns) VALUES (…)</code> with any number of rows, for one table or
              several. A column list is required — without it there are no JSON keys to name.
            </p>
          </div>
          <div className="min-w-0 lg:col-span-2">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">Rejected values</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              Expressions, function calls, hex literals and leading zeros are reported with their line instead of guessed. Numbers are copied into
              the JSON as written, so <code className="font-mono text-slate-800">1e3</code> stays <code className="font-mono text-slate-800">1e3</code>.
            </p>
          </div>
        </OptionsBar>
      ) : null}

      {mode === 'minify' ? (
        <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 lg:col-span-2">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What is removed</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              <code className="font-mono text-slate-800">--</code> line comments, <code className="font-mono text-slate-800">/* … */</code> block
              comments, and every run of whitespace that is not needed to separate two tokens.
            </p>
          </div>
          <div className="min-w-0 lg:col-span-2">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What survives</p>
            <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
              String literals (including ones that contain <code className="font-mono text-slate-800">--</code>), quoted identifiers and MySQL{' '}
              <code className="font-mono text-slate-800">/*! … */</code> executable comments, which change how the server runs the query.
            </p>
          </div>
        </OptionsBar>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <InputPane
          label={labels.input}
          value={input}
          onChange={setInput}
          error={showError}
          onSample={() => setInput(SAMPLES[mode])}
          onFile={(content) => setInput(content)}
          placeholder={labels.placeholder}
          stats={[
            { label: 'Bytes', value: String(inputBytes) },
            { label: 'Lines', value: String(input ? input.split('\n').length : 0) },
          ]}
        />
        <OutputPane
          label={labels.output}
          value={output}
          filename={labels.filename}
          mime={labels.mime}
          error={
            showError
              ? `${firstError ? `Line ${firstError.line}: ${firstError.message}` : 'The input could not be read.'}${
                  errors.length > 1 ? ` (${errors.length - 1} more issue${errors.length > 2 ? 's' : ''})` : ''
                }`
              : undefined
          }
          stats={[
            { label: 'Bytes', value: String(outputBytes), tone: output ? 'good' : 'default' },
            { label: 'Lines', value: String(output ? output.split('\n').length : 0) },
          ]}
        >
          {mode === 'to-json' ? undefined : output}
        </OutputPane>
      </div>

      {mode === 'format' && formatted?.ok ? (
        <ResultBanner
          tone="good"
          title={`Formatted ${output.split('\n').length} line${output.split('\n').length === 1 ? '' : 's'}`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>Keywords: {keywordCase === 'preserve' ? 'left as written' : keywordCase}</span>
              <span>Indent: {indent === 'tab' ? '1 tab' : `${indent} spaces`}</span>
              <span>Input {inputBytes} B → output {outputBytes} B</span>
            </div>
          }
        />
      ) : null}

      {mode === 'minify' && minified?.ok ? (
        <ResultBanner
          tone="good"
          title={`Removed ${minified.commentsRemoved} comment${minified.commentsRemoved === 1 ? '' : 's'} — ${savedPercent}% smaller`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                {inputBytes} B → {outputBytes} B
              </span>
              <span>Strings and /*! hints preserved</span>
            </div>
          }
        />
      ) : null}

      {mode === 'to-json' && converted?.ok ? (
        <ResultBanner
          tone={warnings.length > 0 ? 'warn' : 'good'}
          title={`Converted ${converted.rows} row${converted.rows === 1 ? '' : 's'} across ${converted.tables
            .map((table) => `${table.name} (${table.rows})`)
            .join(', ')}`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>{converted.tables.length === 1 ? 'One table becomes a JSON array' : 'Several tables become an object keyed by table name'}</span>
              <span>Warnings: {warnings.length}</span>
            </div>
          }
        />
      ) : null}

      {showWarnings ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
          <h2 className="text-[0.8125rem] font-bold uppercase tracking-wider text-amber-900">Warnings</h2>
          <ul className="mt-2 space-y-1.5">
            {warnings.map((warning, index) => (
              <li key={`${warning.message}-${index}`} className="text-[0.8125rem] leading-relaxed text-amber-900">
                Line {warning.line}: {warning.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {output ? (
        <StatGrid
          items={
            mode === 'to-json'
              ? [
                  { label: 'Tables', value: String(converted?.tables.length ?? 0) },
                  { label: 'Rows', value: String(converted?.rows ?? 0) },
                  { label: 'Input bytes', value: String(inputBytes) },
                  { label: 'Output bytes', value: String(outputBytes) },
                  { label: 'Warnings', value: String(warnings.length) },
                  { label: 'Output lines', value: String(output.split('\n').length) },
                ]
              : [
                  { label: 'Input bytes', value: String(inputBytes) },
                  { label: 'Output bytes', value: String(outputBytes) },
                  {
                    label: mode === 'minify' ? 'Bytes saved' : 'Size change',
                    value:
                      mode === 'minify'
                        ? `${inputBytes - outputBytes} B (${savedPercent}%)`
                        : `${outputBytes - inputBytes >= 0 ? '+' : ''}${outputBytes - inputBytes} B`,
                  },
                  { label: 'Output lines', value: String(output.split('\n').length) },
                  ...(mode === 'minify' ? [{ label: 'Comments removed', value: String(minified?.commentsRemoved ?? 0) }] : []),
                  { label: 'Issues', value: String(errors.length) },
                ]
          }
        />
      ) : null}

      <p className="text-xs leading-relaxed text-slate-500">
        Everything runs in this tab. The statements you paste are not uploaded, and the page makes no request to format or convert them.
      </p>
    </div>
  )
}
