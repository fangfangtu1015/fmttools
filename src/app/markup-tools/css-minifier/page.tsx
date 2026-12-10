import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { CssMinifierWorkspace } from '@/components/workspaces/css-minifier'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['css-minifier']

export const metadata = toolMetadata(tool)

export default function CssMinifierPage() {
  return <ToolShell tool={tool} workspace={<CssMinifierWorkspace />} />
}
