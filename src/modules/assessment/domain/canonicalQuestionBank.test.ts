import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_CANONICAL_QUESTIONS, CANONICAL_QUESTION_BANKS, questionToSeedRow } from './canonicalQuestionBank'
import { QUESTION_BANK_1800_BLUEPRINT } from './expandedQuestionBank'
import type { QuestionDifficulty, QuestionVisualType } from './question'
import legacyTaxonomy from '../../../../data/legacy-question-taxonomy-2026-11-03.json'

const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']
const VISUAL_TYPES: QuestionVisualType[] = ['text', 'svg', 'photo', 'mixed']

function firstVietnameseNumber(value: string) {
  const match = value.match(/-?[\d.]+(?:,\d+)?/)
  return match ? Number(match[0].replaceAll('.', '').replace(',', '.')) : Number.NaN
}

describe('canonical question bank', () => {
  it('keeps reviewed Loai and Dang for every published legacy question', () => {
    const published = ALL_CANONICAL_QUESTIONS.filter((question) => !question.isAiGenerated)
    expect(published).toHaveLength(169)
    expect(Object.keys(legacyTaxonomy).sort()).toEqual(published.map((question) => question.canonicalKey).sort())
    for (const question of published) {
      const row = questionToSeedRow(question)
      const spec = JSON.parse(row.answerSpec!) as { teacherLevel: string; teacherCategory: string; teacherForm: string }
      expect(['nhận biết', 'thông hiểu', 'vận dụng']).toContain(spec.teacherLevel)
      expect(['elements', 'surface_area', 'volume']).toContain(spec.teacherCategory)
      expect(spec.teacherForm).toBeTruthy()
    }
    const mixed = questionToSeedRow(published.find((question) => question.id === 'question-cylinder-185')!)
    expect(JSON.parse(mixed.answerSpec!).teacherForm).toBe('Tổng hợp diện tích xung quanh và thể tích')
  })

  it('publishes the complete 1,800-question blueprint for all nine shapes', () => {
    expect(ALL_CANONICAL_QUESTIONS).toHaveLength(1800)
    expect(new Set(ALL_CANONICAL_QUESTIONS.map((question) => question.prompt)).size).toBe(1800)

    for (const questions of Object.values(CANONICAL_QUESTION_BANKS)) {
      expect(questions).toHaveLength(200)
      expect(questions.filter((question) => question.difficulty === 'easy')).toHaveLength(80)
      expect(questions.filter((question) => question.difficulty === 'medium')).toHaveLength(80)
      expect(questions.filter((question) => question.difficulty === 'hard')).toHaveLength(40)
      expect(questions.filter((question) => question.type === 'choice')).toHaveLength(150)
      expect(questions.filter((question) => question.type === 'choice_blank')).toHaveLength(50)
      expect(new Set(questions.map((question) => question.prompt)).size).toBe(200)
      expect(new Set(questions.map((question) => question.variantFamilyId)).size).toBeGreaterThanOrEqual(140)

      for (const difficulty of DIFFICULTIES) {
        expect(questions.filter((question) => question.difficulty === difficulty && question.type === 'choice_blank')).toHaveLength(QUESTION_BANK_1800_BLUEPRINT.blankTargets[difficulty])
        for (const visualType of VISUAL_TYPES) {
          expect(questions.filter((question) => question.difficulty === difficulty && question.visualType === visualType)).toHaveLength(QUESTION_BANK_1800_BLUEPRINT.visualTargets[difficulty][visualType])
        }
      }

      for (const [practiceTopicCode, targets] of Object.entries(QUESTION_BANK_1800_BLUEPRINT.competencyTargets)) {
        for (const difficulty of DIFFICULTIES) {
          expect(questions.filter((question) => question.practiceTopicCode === practiceTopicCode && question.difficulty === difficulty)).toHaveLength(targets[difficulty])
        }
      }

      const photoAssets = new Set<string>()
      const svgScenes = new Set<string>()
      for (const question of questions) {
        const options = question.options as string[]
        const renderedText = [question.prompt, question.answer, question.explanation ?? '', ...options]
        expect(options).toHaveLength(4)
        expect(new Set(options.map((option) => option.trim().toLocaleLowerCase('vi-VN'))).size).toBe(4)
        expect(options).toContain(question.answer)
        expect(question.explanation?.trim()).toBeTruthy()
        for (const value of renderedText) {
          expect(value).not.toMatch(/[\u0000-\u001f]/)
          expect(value).not.toMatch(/\$[^$]*(?<!\\)(?:pi|sqrt|frac|times)[^$]*\$/)
        }
        expect(question.prompt).not.toMatch(/scene-\d+|\$M_|Xét mô hình \d+\.\d+|Với mô hình ký hiệu|Ở góc quan sát \d+/i)
        expect(question.subtopicCode).toMatch(/^[a-z0-9-]+$/)
        expect(question.answerSpec?.optionDiagnostics).toBeTypeOf('object')
        const verification = question.answerSpec?.verification as { expectedNumber?: unknown; tolerance?: unknown } | undefined
        if (typeof verification?.expectedNumber === 'number') {
          expect(firstVietnameseNumber(question.answer)).toBeCloseTo(verification.expectedNumber, typeof verification.tolerance === 'number' && verification.tolerance < 0.01 ? 8 : 2)
        }
        if (question.type === 'choice_blank') expect(question.prompt.match(/\[\[blank\]\]/g)).toHaveLength(1)
        if (question.type === 'choice') expect(question.prompt).not.toContain('[[blank]]')
        if (question.visualType === 'photo' && typeof question.assetSpec?.src === 'string') {
          photoAssets.add(question.assetSpec.src)
          if (question.assetSpec.objectSlug) {
            const objectLabel = String(question.assetSpec.alt ?? '').split(' được dùng')[0]!
            expect(question.prompt.toLocaleLowerCase('vi-VN')).toContain(objectLabel.toLocaleLowerCase('vi-VN'))
          }
        }
        if (question.visualType === 'mixed' && Array.isArray(question.assetSpec?.items)) {
          for (const item of question.assetSpec.items as Array<Record<string, unknown>>) if (typeof item.src === 'string') photoAssets.add(item.src)
        }
        if (question.visualType === 'svg') svgScenes.add(String(question.assetSpec?.scene ?? question.assetSpec?.src ?? question.assetSpec?.kind))
      }
      expect(photoAssets.size).toBeGreaterThanOrEqual(24)
      expect(svgScenes.size).toBeGreaterThanOrEqual(30)
    }
  })

  it('keeps every referenced project asset available', () => {
    for (const question of ALL_CANONICAL_QUESTIONS) {
      const paths: string[] = []
      if (typeof question.assetSpec?.src === 'string') paths.push(question.assetSpec.src)
      if (Array.isArray(question.assetSpec?.items)) {
        for (const item of question.assetSpec.items as Array<Record<string, unknown>>) if (typeof item.src === 'string') paths.push(item.src)
      }
      for (const publicPath of paths) {
        expect(existsSync(join(process.cwd(), 'public', publicPath.replace(/^\//, ''))), publicPath).toBe(true)
      }
    }
  })

  it('uses formula-specific feedback instead of unrelated shape advice', () => {
    const question = CANONICAL_QUESTION_BANKS.cube.find((item) => {
      const options = item.options
      return item.answer === '$V=a^3$'
        && Array.isArray(options)
        && options.some((option) => typeof option === 'string' && option === '$V=6a^2$')
    })
    expect(question).toBeDefined()

    const options = question!.options!.filter((option): option is string => typeof option === 'string')
    const optionIndex = options.indexOf('$V=6a^2$')
    const optionDiagnostics = question!.answerSpec?.optionDiagnostics as Record<
      string,
      { misconceptionCode: string; feedback: string }
    > | undefined
    const diagnostic = optionDiagnostics?.[`option-${optionIndex + 1}`]
    expect(diagnostic?.misconceptionCode).toBe('area_volume_formula_confusion')
    expect(diagnostic?.feedback).not.toContain('hình chóp')
  })
})
