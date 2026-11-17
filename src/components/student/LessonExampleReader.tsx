'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { GuidedExample } from '@/modules/curriculum/domain/lesson'
import { LessonMathText } from '@/components/learning/LessonMath'

export function LessonExampleReader({
  examples,
  completedExampleIds,
  onCompleteExample,
  activeExampleIndex,
  onActiveExampleIndexChange,
  hideImage = false,
}: {
  examples: GuidedExample[]
  completedExampleIds: string[]
  onCompleteExample: (id: string) => void
  activeExampleIndex?: number
  onActiveExampleIndexChange?: (index: number) => void
  hideImage?: boolean
}) {
  const [localActiveIndex, setLocalActiveIndex] = useState(0)
  const activeIndex = activeExampleIndex ?? localActiveIndex
  const [showSolution, setShowSolution] = useState(false)
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null)
  const imageTriggerRef = useRef<HTMLButtonElement>(null)
  const closeImageRef = useRef<HTMLButtonElement>(null)
  const example = examples[activeIndex]

  useEffect(() => {
    if (!zoomedImage) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeImageRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomedImage(null)
      if (event.key === 'Tab') {
        event.preventDefault()
        closeImageRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      imageTriggerRef.current?.focus()
    }
  }, [zoomedImage])

  if (!example) return null
  const imageSrc = example.visualAsset
  const imageAlt = `Hình minh họa cho ${example.title}`
  const changeExample = (index: number) => {
    setLocalActiveIndex(index)
    onActiveExampleIndexChange?.(index)
    setShowSolution(false)
    setZoomedImage(null)
  }

  return (
    <div className="student-guided-examples">
      <div className="student-example-pagination" aria-label="Các ví dụ của bài học">
        {examples.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={index === activeIndex ? 'is-active' : completedExampleIds.includes(item.id) ? 'is-complete' : ''}
            aria-label={`Mở ví dụ ${index + 1}: ${item.title}`}
            aria-current={index === activeIndex ? 'true' : undefined}
            onClick={() => changeExample(index)}
          >
            {completedExampleIds.includes(item.id) ? '✓' : index + 1}
          </button>
        ))}
      </div>
      <section className="student-example-card">
        <header><span>Ví dụ {String(activeIndex + 1).padStart(2, '0')}</span></header>
        <div className="student-example-question is-plain"><p><LessonMathText text={example.prompt} /></p>{example.question && !example.prompt.includes(example.question) && <strong><LessonMathText text={example.question} /></strong>}</div>
        {imageSrc && !hideImage && <figure className="student-example-visual is-unframed">
          <button
            ref={imageTriggerRef}
            type="button"
            className="student-example-image-trigger"
            aria-label={`Phóng to hình minh họa cho ${example.title}`}
            onClick={() => setZoomedImage({ src: imageSrc, alt: imageAlt })}
          >
            <img src={imageSrc} alt={imageAlt} loading="lazy" />
            <span>Phóng to hình</span>
          </button>
        </figure>}
        {showSolution && (
          <div className="student-example-solution">
            <small>Đáp án</small>
            <ol>{(example.solutionSteps ?? []).map((step) => <li key={step}><LessonMathText text={step} /></li>)}</ol>
            {example.takeaway && <p><b>Điều cần nhớ:</b> {example.takeaway}</p>}
          </div>
        )}
        <footer>
          <button
            type="button"
            className="is-primary"
            aria-expanded={showSolution}
            onClick={() => {
              if (!showSolution) onCompleteExample(example.id)
              setShowSolution((isOpen) => !isOpen)
            }}
          >
            {showSolution ? 'Thu gọn đáp án' : 'Xem lời giải'}
          </button>
          {showSolution && activeIndex < examples.length - 1 && <button type="button" onClick={() => changeExample(activeIndex + 1)}>Sang ví dụ tiếp →</button>}
        </footer>
      </section>
      {zoomedImage && createPortal(
        <div
          className="student-example-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Hình ví dụ phóng to"
          onClick={(event) => { if (event.target === event.currentTarget) setZoomedImage(null) }}
        >
          <button ref={closeImageRef} type="button" aria-label="Đóng hình phóng to" onClick={() => setZoomedImage(null)}>×</button>
          <img src={zoomedImage.src} alt={zoomedImage.alt} />
        </div>,
        document.body,
      )}
    </div>
  )
}
