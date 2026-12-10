import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { MarkdownWorkspace } from '@/components/workspaces/markdown'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['html-to-markdown']

export const metadata = toolMetadata(tool)

export default function HtmlToMarkdownPage() {
  return <ToolShell tool={tool} workspace={<MarkdownWorkspace direction="html-to-markdown" />} />
}
