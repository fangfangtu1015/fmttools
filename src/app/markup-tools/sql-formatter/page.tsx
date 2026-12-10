import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { SqlWorkspace } from '@/components/workspaces/sql'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['sql-formatter']

export const metadata = toolMetadata(tool)

export default function SqlFormatterPage() {
  return <ToolShell tool={tool} workspace={<SqlWorkspace mode="format" />} />
}
