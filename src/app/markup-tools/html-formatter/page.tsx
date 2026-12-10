import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { HtmlFormatterWorkspace } from '@/components/workspaces/html-formatter'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['html-formatter']

export const metadata = toolMetadata(tool)

export default function HtmlFormatterPage() {
  return <ToolShell tool={tool} workspace={<HtmlFormatterWorkspace />} />
}
