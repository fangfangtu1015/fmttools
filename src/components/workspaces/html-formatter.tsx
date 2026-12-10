'use client'

import * as React from 'react'
import { InputPane, OptionsBar, OutputPane, ResultBanner, StatGrid, bytesOf } from '@/components/tool/panes'
import { Field, Segmented } from '@/components/tool/controls'
import { formatHtml } from '@/lib/tools/markup'

const SAMPLE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice #1042</title>
</head>
<body>
<main class="invoice">
<h1>Invoice #1042</h1>
<p>Due <strong>2026-01-15</strong>. Questions? <a href="mailto:billing@example.com">billing@example.com</a></p>
<ul><li>Design retainer</li><li>Hosting, annual</li></ul>
<pre><code class="language-json">{"total": 4800}</code></pre>
</main>
</body>
</html>`

export function HtmlFormatterWorkspace() {
  const [input, setInput] = React.useState(SAMPLE)
  const [indent, setIndent] = React.useState<'2' | '4' | 'tab'>('2')

  const indentSize = indent === 'tab' ? 'tab' : indent === '4' ? 4 : 2

  const result = React.useMemo(() => {
    if (!input.trim()) return null
    return formatHtml(input, { indentSize })
  }, [input, indentSize])

  const output = result?.ok ? result.output : ''
  const errors = result?.errors ?? []
  const inputBytes = bytesOf(input)
  const outputBytes = bytesOf(output)
  const firstError = errors[0]

  return (
    <div className="space-y-4">
      <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Indent" htmlFor="html-indent">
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
        <div className="min-w-0 lg:col-span-3">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What moves and what stays</p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            Block-level elements get their own line and indentation; inline content stays on one line. Tag text, attribute order and quoting are
            reproduced character for character. The contents of{' '}
            <code className="font-mono text-slate-800">pre</code>, <code className="font-mono text-slate-800">textarea</code>,{' '}
            <code className="font-mono text-slate-800">script</code> and <code className="font-mono text-slate-800">style</code> are left exactly as
            written.
          </p>
        </div>
      </OptionsBar>

      <div className="grid gap-4 lg:grid-cols-2">
        <InputPane
          label="HTML input"
          value={input}
          onChange={setInput}
          error={errors.length > 0}
          onSample={() => setInput(SAMPLE)}
          onFile={(content) => setInput(content)}
          placeholder="Paste HTML, minified or already indented…"
          stats={[
            { label: 'Bytes', value: String(inputBytes) },
            { label: 'Lines', value: String(input ? input.split('\n').length : 0) },
          ]}
        />
        <OutputPane
          label="Formatted HTML"
          value={output}
          filename="formatted.html"
          mime="text/html;charset=utf-8"
          error={
            firstError
              ? `Line ${firstError.line}: ${firstError.message}${errors.length > 1 ? ` (${errors.length - 1} more)` : ''}`
              : undefined
          }
          stats={[
            { label: 'Bytes', value: String(outputBytes), tone: output ? 'good' : 'default' },
            { label: 'Lines', value: String(output ? output.split('\n').length : 0) },
          ]}
        >
          {output}
        </OutputPane>
      </div>

      {result?.ok && output ? (
        <ResultBanner
          tone="good"
          title={`Formatted ${result.tagCount} tag${result.tagCount === 1 ? '' : 's'} into ${output.split('\n').length} lines`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                {inputBytes} B → {outputBytes} B
              </span>
              <span>Indent: {indent === 'tab' ? '1 tab' : `${indent} spaces`}</span>
              <span>No tags added, removed or reordered</span>
            </div>
          }
        />
      ) : null}

      {errors.length > 0 ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3">
          <h2 className="text-[0.8125rem] font-bold uppercase tracking-wider text-rose-900">Issues</h2>
          <ul className="mt-2 space-y-1.5">
            {errors.slice(0, 8).map((issue, index) => (
              <li key={`${issue.message}-${index}`} className="text-[0.8125rem] leading-relaxed text-rose-900">
                Line {issue.line}: {issue.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {output ? (
        <StatGrid
          items={[
            { label: 'Tags read', value: String(result?.tagCount ?? 0) },
            { label: 'Output lines', value: String(output.split('\n').length) },
            { label: 'Input bytes', value: String(inputBytes) },
            { label: 'Output bytes', value: String(outputBytes) },
            { label: 'Size change', value: `${outputBytes - inputBytes >= 0 ? '+' : ''}${outputBytes - inputBytes} B` },
            { label: 'Issues', value: String(errors.length) },
          ]}
        />
      ) : null}

      <p className="text-xs leading-relaxed text-slate-500">
        The formatter reads the text in this tab only. Nothing is uploaded, and mismatched nesting is reproduced as written rather than repaired.
      </p>
    </div>
  )
}
