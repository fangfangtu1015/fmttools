import { ToolShell, toolMetadata } from '@/components/layout/ToolShell'
import { JsonToCodeWorkspace } from '@/components/workspaces/json-to-code'
import { TOOL_BY_SLUG } from '@/lib/site'

const tool = TOOL_BY_SLUG['json-to-python']

export const metadata = toolMetadata(tool)

export default function JsonToPythonPage() {
  return <ToolShell tool={tool} workspace={<JsonToCodeWorkspace language="python" />} />
}
