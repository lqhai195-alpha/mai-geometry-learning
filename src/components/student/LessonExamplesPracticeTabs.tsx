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
}: {
  examplesPanel: ReactNode
  onOpenPractice: () => void
  initialTab?: LessonChildTab
  onTabChange?: (tab: LessonChildTab) => void
  practiceReady?: boolean
  practicePending?: boolean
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
        <div className="student-practice-tab-panel">
          <span>10 câu theo chủ đề hình khối</span>
          <h3>Luyện tập ngay sau khi xem ví dụ</h3>
          <p>{practiceReady
            ? 'Em có thể chọn một bộ câu hỏi ngẫu nhiên, làm không giới hạn số lần và xem lời giải sau khi nộp.'
            : 'Hãy xem đủ các ví dụ bắt buộc ở tab Ví dụ minh họa trước khi mở bài luyện tập.'}</p>
          <button
            type="button"
            className="is-primary"
            disabled={!practiceReady || practicePending}
            onClick={onOpenPractice}
          >
            {practicePending ? 'Đang lưu phần ví dụ...' : 'Mở bài luyện tập'} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  )
}
