import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { REAL_OBJECT_ASSET_MANIFEST } from '../src/modules/assessment/domain/expandedQuestionBank'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = join(root, 'config/imagegen/question-bank-1800-prompts.jsonl')
const SHAPE_PROMPTS: Record<string, string> = {
  cube: 'cube', rectangular_prism: 'rectangular prism', triangular_prism: 'right triangular prism',
  quadrilateral_prism: 'right quadrilateral prism', triangular_pyramid: 'regular tetrahedron: a triangular pyramid with exactly four triangular faces, exactly four vertices, a triangular base, and no square or quadrilateral face',
  square_pyramid: 'regular square pyramid', cylinder: 'right circular cylinder', cone: 'right circular cone', sphere: 'sphere',
}

const rows = REAL_OBJECT_ASSET_MANIFEST.map((asset) => ({
  out: `${asset.shapeKey}--${asset.slug}.png`,
  size: '1024x1024',
  prompt: [
    'Use case: product-mockup.',
    'Asset type: Vietnamese secondary-school geometry question-bank reference photo.',
    `Create ${asset.promptSubject} whose overall form is unmistakably a ${SHAPE_PROMPTS[asset.shapeKey]}. Show exactly one primary object.`,
    'Centered three-quarter view, full object visible, warm-white seamless studio background, realistic materials, soft grounded shadow, high-fidelity photorealistic catalog photography.',
    'Keep the silhouette geometrically coherent and easy for a student aged 12-15 to recognize.',
    'No readable text, numbers, mathematical labels, dimension arrows, formula, logo, trademark, watermark, people, hands, extra objects, collage, duplicate object, impossible edges, warped circles, or distorted perspective.',
  ].join(' '),
}))

await mkdir(dirname(manifestPath), { recursive: true })
await writeFile(manifestPath, `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`, 'utf8')
console.log(`Wrote ${rows.length} ImageGen prompts to ${manifestPath}`)
