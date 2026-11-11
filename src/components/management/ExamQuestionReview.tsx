'use client'

import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'
import { MathPrompt, MathSpan } from '@/components/geo-ai/educational/MathPrompt'
import { teacherCategoryLabel } from '@/modules/assessment/domain/teacherDocxTaxonomy'
import type { AssessmentQuestion } from '@/modules/assessment/domain/question'
import { parseMatchingAnswer } from '@/lib/geo-ai/practice/matching'

export function ExamQuestionReview({ questions }: { questions: AssessmentQuestion[] }) {
  return <div className="management-exam-questions">
    {questions.map((question, index) => {
      const level = question.answerSpec?.teacherLevel
      const category = question.answerSpec?.teacherCategory
      const form = question.answerSpec?.teacherForm
      const options = question.type === 'matching' ? null : question.options as string[] | undefined
      const matching = question.type === 'matching' ? parseMatchingAnswer(question.answer) : null
      return <article key={question.id}>
        <header><strong>Câu {index + 1}</strong><span>{typeof level === 'string' ? level : 'Chưa phân loại'}{typeof category === 'string' ? ` · ${typeof form === 'string' ? form : teacherCategoryLabel(question.shapeKey ?? '', category)}` : ''}</span></header>
        <MathPrompt text={question.prompt} />
        <QuestionAssetFigure assetSpec={question.assetSpec} />
        {Array.isArray(options) && <ol type="A">{options.map((option, optionIndex) => <li key={optionIndex} className={option === question.answer ? 'is-answer' : ''}><span>{String.fromCharCode(65 + optionIndex)}.</span> <MathSpan text={option} /></li>)}</ol>}
        {matching && <div className="management-exam-matching">{Object.entries(matching).map(([left, right]) => <p key={left}><MathSpan text={left} /> → <MathSpan text={right} /></p>)}</div>}
        <div className="management-exam-solution"><strong>Đáp án: </strong>{matching ? 'Các cặp ghép đúng ở trên' : <MathSpan text={question.answer} />}{question.explanation && <div><strong>Lời giải: </strong><MathPrompt text={question.explanation} /></div>}</div>
      </article>
    })}
  </div>
}
