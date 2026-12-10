import { CategoryShell } from '@/components/layout/CategoryShell'
import { CATEGORY_COPY } from '@/lib/category-copy'
import { CATEGORIES } from '@/lib/site'
import { buildMetadata } from '@/lib/seo'

const category = CATEGORIES.find((item) => item.id === 'markup-tools')!
const copy = CATEGORY_COPY['markup-tools']

export const metadata = buildMetadata({
  title: copy.indexTitle,
  description: copy.indexDescription,
  path: category.path,
  keywords: [
    'sql formatter',
    'sql minifier',
    'sql insert to json',
    'html to markdown',
    'markdown to html',
    'html formatter',
    'css minifier',
  ],
})

export default function MarkupToolsIndex() {
  return <CategoryShell category={category} />
}
