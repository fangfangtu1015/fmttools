import { CategoryShell } from '@/components/layout/CategoryShell'
import { CATEGORY_COPY } from '@/lib/category-copy'
import { CATEGORIES } from '@/lib/site'
import { buildMetadata } from '@/lib/seo'

const category = CATEGORIES.find((item) => item.id === 'code-generators')!
const copy = CATEGORY_COPY['code-generators']

export const metadata = buildMetadata({
  title: copy.indexTitle,
  description: copy.indexDescription,
  path: category.path,
  keywords: [
    'json to typescript',
    'json to go struct',
    'json to java class',
    'json to python dataclass',
    'json to rust struct',
    'json to c# class',
    'json to kotlin data class',
    'json to swift struct',
  ],
})

export default function CodeGeneratorsIndex() {
  return <CategoryShell category={category} />
}
