'use client'

import * as React from 'react'
import { InputPane, OptionsBar, OutputPane, ResultBanner, StatGrid, bytesOf } from '@/components/tool/panes'
import { htmlToMarkdown, markdownToHtml } from '@/lib/tools/markup'

export type MarkdownDirection = 'html-to-markdown' | 'markdown-to-html'

const HTML_SAMPLE = `<article class="post">
  <h1>Weekly Release Notes</h1>
  <p>
    Version <strong>2.4</strong> ships three changes:
  </p>
  <ul>
    <li>Faster <code>export()</code> calls</li>
    <li>A new <a href="https://example.com/changelog?from=2.3&amp;to=2.4">changelog</a></li>
    <li>Fixes for <em>timezone</em> handling</li>
  </ul>
  <blockquote>
    <p>Upgrade before <strong>March 1</strong> to keep webhooks working.</p>
  </blockquote>
  <table>
    <thead>
      <tr><th>Plan</th><th>Requests</th></tr>
    </thead>
    <tbody>
      <tr><td>Free</td><td>1,000</td></tr>
      <tr><td>Pro</td><td>50,000</td></tr>
    </tbody>
  </table>
  <pre><code class="language-bash">npm install fmt-tools@2.4.0</code></pre>
  <p><img src="/img/webhook.png" alt="Webhook settings" /> Set the URL before you upgrade.</p>
</article>`

const MARKDOWN_SAMPLE = `# Weekly Release Notes

Version **2.4** ships three changes:

- Faster \`export()\` calls
- A new [changelog](https://example.com/changelog?from=2.3&to=2.4)
- Fixes for *timezone* handling

> Upgrade before **March 1** to keep webhooks working.

| Plan | Requests |
| --- | ---: |
| Free | 1,000 |
| Pro | 50,000 |

\`\`\`bash
npm install fmt-tools@2.4.0
\`\`\`

The <strong>raw HTML</strong> in this source is escaped, not passed through.`

export function MarkdownWorkspace({ direction }: { direction: MarkdownDirection }) {
  const isHtmlToMarkdown = direction === 'html-to-markdown'
  const sample = isHtmlToMarkdown ? HTML_SAMPLE : MARKDOWN_SAMPLE
  const [input, setInput] = React.useState(sample)

  const md = React.useMemo(() => (isHtmlToMarkdown && input.trim() ? htmlToMarkdown(input) : null), [input, isHtmlToMarkdown])
  const html = React.useMemo(() => (!isHtmlToMarkdown && input.trim() ? markdownToHtml(input) : null), [input, isHtmlToMarkdown])

  const output = md ? md.markdown : html ? html.html : ''
  const errors = md?.errors ?? html?.errors ?? []

  const inputBytes = bytesOf(input)
  const outputBytes = bytesOf(output)
  const bigger = outputBytes >= inputBytes
  const firstError = errors[0]

  return (
    <div className="space-y-4">
      <OptionsBar className="sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0 lg:col-span-2">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">
            {isHtmlToMarkdown ? 'What it converts' : 'What it renders'}
          </p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            {isHtmlToMarkdown ? (
              <>
                Headings, paragraphs, lists, blockquotes, tables, fenced code, links and images. Text inside{' '}
                <code className="font-mono text-slate-800">script</code>, <code className="font-mono text-slate-800">style</code> and{' '}
                <code className="font-mono text-slate-800">head</code> is dropped; comments are dropped.
              </>
            ) : (
              <>
                ATX headings, paragraphs, lists, blockquotes, GFM tables, fenced code, links and images, with emphasis and strikethrough. The
                result is an HTML fragment, not a full document.
              </>
            )}
          </p>
        </div>
        <div className="min-w-0 lg:col-span-2">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">
            {isHtmlToMarkdown ? 'Where it stops' : 'Escaping rules'}
          </p>
          <p className="mt-1.5 text-[0.8125rem] leading-snug text-slate-600">
            {isHtmlToMarkdown ? (
              <>
                A table without a <code className="font-mono text-slate-800">&lt;th&gt;</code> row gets an empty header row. Line breaks inside a
                cell become spaces. Mismatched tags are not repaired.
              </>
            ) : (
              <>
                Raw HTML in the source is escaped and shown as text, never passed through. <code className="font-mono text-slate-800">javascript:</code>{' '}
                and <code className="font-mono text-slate-800">vbscript:</code> links keep their text but lose the link.
              </>
            )}
          </p>
        </div>
      </OptionsBar>

      <div className="grid gap-4 lg:grid-cols-2">
        <InputPane
          label={isHtmlToMarkdown ? 'HTML input' : 'Markdown input'}
          value={input}
          onChange={setInput}
          error={errors.length > 0}
          onSample={() => setInput(sample)}
          onFile={(content) => setInput(content)}
          placeholder={isHtmlToMarkdown ? 'Paste an HTML fragment or a whole page…' : 'Paste Markdown, or the body of a README…'}
          stats={[
            { label: 'Bytes', value: String(inputBytes) },
            { label: 'Lines', value: String(input ? input.split('\n').length : 0) },
          ]}
        />
        <OutputPane
          label={isHtmlToMarkdown ? 'Markdown output' : 'HTML output'}
          value={output}
          filename={isHtmlToMarkdown ? 'converted.md' : 'fragment.html'}
          mime={isHtmlToMarkdown ? 'text/markdown;charset=utf-8' : 'text/html;charset=utf-8'}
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

      {(md?.ok || html?.ok) && output ? (
        <ResultBanner
          tone="good"
          title={isHtmlToMarkdown ? `Converted to ${output.split('\n').length} lines of Markdown` : `Rendered ${output.split('\n').length} lines of HTML`}
          detail={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                {inputBytes} B → {outputBytes} B ({bigger ? '+' : ''}
                {outputBytes - inputBytes} B)
              </span>
              <span>{isHtmlToMarkdown ? 'Raw HTML tags become Markdown constructs' : 'Raw HTML is escaped as text'}</span>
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
            { label: 'Size change', value: `${bigger ? '+' : ''}${outputBytes - inputBytes} B` },
            { label: 'Lines out', value: String(output.split('\n').length) },
            { label: 'Issues', value: String(errors.length) },
          ]}
        />
      ) : null}

      <p className="text-xs leading-relaxed text-slate-500">
        The conversion runs on the text in this tab. Nothing is uploaded, and the page makes no network request to convert the document.
      </p>
    </div>
  )
}
