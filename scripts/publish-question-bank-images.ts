import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { REAL_OBJECT_ASSET_MANIFEST } from '../src/modules/assessment/domain/expandedQuestionBank'

const root = process.cwd()
const sourceDir = join(root, 'output/imagegen/question-bank-1800')
let published = 0
const missing: string[] = []

for (const asset of REAL_OBJECT_ASSET_MANIFEST) {
  const source = join(sourceDir, `${asset.shapeKey}--${asset.slug}.png`)
  if (!existsSync(source)) {
    missing.push(source)
    continue
  }
  const targetDir = join(root, 'public/question-bank/real-objects', asset.shapeKey)
  const target = join(targetDir, `${asset.slug}.webp`)
  await mkdir(targetDir, { recursive: true })
  execFileSync('cwebp', ['-quiet', '-q', '84', '-resize', '960', '960', source, '-o', target])
  published += 1
}

if (missing.length > 0) {
  throw new Error(`Missing ${missing.length} generated PNG files. First missing file: ${missing[0]}`)
}
console.log(`Published ${published} optimized WebP assets to public/question-bank/real-objects.`)
