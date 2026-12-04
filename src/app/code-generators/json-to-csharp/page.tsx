import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { JsonToCodeWorkspace } from '@/components/workspaces/json-to-code'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['json-to-csharp']

export const metadata = toolMetadata(tool)

export default function JsonToCsharpPage() {
  return <ToolShell tool={tool} workspace={<JsonToCodeWorkspace language="csharp" />} />
}
