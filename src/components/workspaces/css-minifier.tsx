'use client'

import * as React from 'react'
import { InputPane, OptionsBar, OutputPane, ResultBanner, StatGrid, bytesOf } from '@/components/tool/panes'
import { minifyCss } from '@/lib/tools/css'

const SAMPLE = `/*!
 * Theme: midnight
 * (license header kept on purpose)
 */
@media screen and (min-width: 600px) {
  .card, .panel > h2 {
    color: #ffffff;
    margin: 0 auto;
    background: url("img/header.png") no-repeat;
    font: 16px / 1.5 "Helvetica Neue", sans-serif;
  }

  .card::before {
    content: "a  ;  b";
    transform: translate(-50%, -50%) scale(1.1);
    width: calc(100% - 2rem);
  }
}

/* plain comments are removed */
a:hover { color: red; }
a :hover { color: blue; }
`

export function CssMinifierWorkspace() {
  const [input, setInput] = React.useState(SAMPLE)

  const result = React.useMemo(() => (input.trim() ? minifyCss(input) : null), [input])
  const output = result?.ok ? result.output : ''
  const errors = result?.errors ?? []
  const inputBytes = bytesOf(input)
  const outputBytes = bytesOf(output)
  const savedPercent = inputBytes > 0 ? Math.round(((inputBytes - outputBytes) / inputBytes) * 100) : 0
  const firstError = errors[0]

  return (
    <div className="space-y-4">
      <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0 lg:col-span-2">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What is removed</p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            Comments, indentation, newlines, the space after a colon, and the last <code className="font-mono text-slate-800">;</code> before{' '}
            <code className="font-mono text-slate-800">{'}'}</code>. Runs of whitespace collapse to one space.
          </p>
        </div>
        <div className="min-w-0 lg:col-span-2">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">What is never rewritten</p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            Values, numbers, units, colours, quotes and <code className="font-mono text-slate-800">url()</code> contents are printed exactly as
            written. A space before a colon is also kept — <code className="font-mono text-slate-800">a :hover</code> is not{' '}
            <code className="font-mono text-slate-800">a:hover</code>.
          </p>
        </div>
      </OptionsBar>

      <div className="grid gap-4 lg:grid-cols-2">
        <InputPane
          label="CSS input"
          value={input}
          onChange={setInput}
          error={errors.length > 0}
          onSample={() => setInput(SAMPLE)}
          onFile={(content) => setInput(content)}
          placeholder="Paste a stylesheet, a component block or the whole bundle…"
          stats={[
            { label: 'Bytes', value: String(inputBytes) },
            { label: 'Lines', value: String(input ? input.split('\n').length : 0) },
          ]}
        />
        <OutputPane
          label="Minified CSS"
          value={output}
          filename="styles.min.css"
          mime="text/css;charset=utf-8"
          error={
            firstError
              ? `Line ${firstError.line}: ${firstError.message}${errors.length > 1 ? ` (${errors.length - 1} more)` : ''}`
              : undefined
          }
          stats={[
            { label: 'Bytes', value: String(outputBytes), tone: output ? 'good' : 'default' },
            { label: 'Saved', value: `${savedPercent}%` },
          ]}
        >
          {output}
        </OutputPane>
      </div>

      {result?.ok && output ? (
        <ResultBanner
          tone="good"
          title={`${savedPercent}% smaller — ${inputBytes} B down to ${outputBytes} B`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                {result.commentsRemoved} comment{result.commentsRemoved === 1 ? '' : 's'} removed
              </span>
              <span>
                <code className="font-mono">/*! … */</code> license comments kept
              </span>
              <span>Values untouched</span>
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
            { label: 'Input bytes', value: String(inputBytes) },
            { label: 'Output bytes', value: String(outputBytes) },
            { label: 'Bytes saved', value: `${inputBytes - outputBytes} B` },
            { label: 'Saving', value: `${savedPercent}%` },
            { label: 'Comments removed', value: String(result?.commentsRemoved ?? 0) },
            { label: 'Output lines', value: String(output.split('\n').length) },
          ]}
        />
      ) : null}

      <p className="text-xs leading-relaxed text-slate-500">
        Minification happens in this tab. The stylesheet is not uploaded, and nothing is fetched to process it.
      </p>
    </div>
  )
}
