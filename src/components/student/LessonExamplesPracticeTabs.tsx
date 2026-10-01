'use client'

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

type LessonChildTab = 'examples' | 'practice'

export function LessonExamplesPracticeTabs({
  examplesPanel,
  onOpenPractice,
  initialTab = 'examples',
  onTabChange,
  practiceReady = true,
  practicePending = false,
  learnerName,
}: {
  examplesPanel: ReactNode
  onOpenPractice: () => void
  initialTab?: LessonChildTab
  onTabChange?: (tab: LessonChildTab) => void
  practiceReady?: boolean
  practicePending?: boolean
  learnerName?: string | null
}) {
  const [activeTab, setActiveTab] = useState<LessonChildTab>(initialTab)
  const instanceId = useId().replaceAll(':', '')
  const tabRefs = useRef<Record<LessonChildTab, HTMLButtonElement | null>>({ examples: null, practice: null })

  const selectTab = (tab: LessonChildTab, moveFocus = false) => {
    setActiveTab(tab)
    onTabChange?.(tab)
    if (moveFocus) tabRefs.current[tab]?.focus()
  }

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: LessonChildTab) => {
    const next = event.key === 'ArrowRight'
      ? current === 'examples' ? 'practice' : 'examples'
      : event.key === 'ArrowLeft'
        ? current === 'practice' ? 'examples' : 'practice'
        : event.key === 'Home'
          ? 'examples'
          : event.key === 'End'
            ? 'practice'
            : null
    if (!next) return
    event.preventDefault()
    selectTab(next, true)
  }

  const examplesTabId = `${instanceId}-examples-tab`
  const examplesPanelId = `${instanceId}-examples-panel`
  const practiceTabId = `${instanceId}-practice-tab`
  const practicePanelId = `${instanceId}-practice-panel`

  return (
    <div className="student-example-practice-tabs">
      <div className="student-example-practice-tablist" role="tablist" aria-label="Ví dụ và luyện tập">
        <button
          ref={(element) => { tabRefs.current.examples = element }}
          id={examplesTabId}
          type="button"
          role="tab"
          aria-selected={activeTab === 'examples'}
          aria-controls={examplesPanelId}
          tabIndex={activeTab === 'examples' ? 0 : -1}
          onClick={() => selectTab('examples')}
          onKeyDown={(event) => onTabKeyDown(event, 'examples')}
        >
          VÍ DỤ MINH HỌA
        </button>
        <button
          ref={(element) => { tabRefs.current.practice = element }}
          id={practiceTabId}
          type="button"
          role="tab"
          aria-selected={activeTab === 'practice'}
          aria-controls={practicePanelId}
          tabIndex={activeTab === 'practice' ? 0 : -1}
          onClick={() => selectTab('practice')}
          onKeyDown={(event) => onTabKeyDown(event, 'practice')}
        >
          LUYỆN TẬP
        </button>
      </div>

      <div
        id={examplesPanelId}
        role="tabpanel"
        aria-labelledby={examplesTabId}
        tabIndex={0}
        hidden={activeTab !== 'examples'}
      >
        {examplesPanel}
      </div>
      <div
        id={practicePanelId}
        role="tabpanel"
        aria-labelledby={practiceTabId}
        tabIndex={0}
        hidden={activeTab !== 'practice'}
      >
        <LessonPracticePanel onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} learnerName={learnerName} />
      </div>
    </div>
  )
}

export function LessonPracticePanel({
  onOpenPractice,
  practiceReady = true,
  practicePending = false,
  learnerName,
}: {
  onOpenPractice: () => void
  practiceReady?: boolean
  practicePending?: boolean
  learnerName?: string | null
}) {
  const headingId = useId()

  return (
    <section className="student-practice-tab-panel" aria-labelledby={headingId}>
      <header className="student-practice-intro">
        <h2 id={headingId}>3 bước giúp <span>{learnerName?.trim() || 'em'}</span> cải thiện kiến thức</h2>
      </header>
      <ol className="student-practice-steps">
        <li><span aria-hidden="true">01</span><p>Trả lời 10 câu trắc nghiệm trong vòng 15 phút</p></li>
        <li><span aria-hidden="true">02</span><p>Xem đáp án và giải thích câu trả lời</p></li>
        <li><span aria-hidden="true">03</span><p>Kiểm tra phần còn yếu và tiếp tục luyện tập</p></li>
      </ol>
      <div className="student-practice-actions">
        {!practiceReady && <p role="status">Hãy xem đủ các ví dụ bắt buộc trước khi bắt đầu luyện tập.</p>}
        <button type="button" className="student-practice-start" disabled={!practiceReady || practicePending} onClick={onOpenPractice}>
          {practicePending ? 'Đang lưu phần ví dụ...' : 'Bắt đầu luyện tập'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  )
}
