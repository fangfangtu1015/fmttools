import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { SqlWorkspace } from '@/components/workspaces/sql'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['sql-to-json']

export const metadata = toolMetadata(tool)

export default function SqlToJsonPage() {
  return <ToolShell tool={tool} workspace={<SqlWorkspace mode="to-json" />} />
}
