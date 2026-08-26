'use client'

import { useEffect, useMemo, useReducer, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Button, Dialog, DialogTrigger, Modal, ModalOverlay } from 'react-aria-components'
import type { CoreLesson } from '@/modules/curriculum/domain/lesson'
import {
  canOpenCubeSection,
  DEFAULT_CUBE_LESSON_SECTION,
  canonicalLessonSectionId,
  cubeSectionForStepId,
  cubeSectionStepIds,
  getLessonSections,
  isCubeSectionComplete,
  isCubeSectionRepeatable,
  type CubeLessonSection,
  type CubeLessonSectionId,
} from '@/modules/curriculum/domain/cubeLessonJourney'
import type { LessonProgressDto } from '@/modules/learning/domain/progress'
import {
  createInitialLessonPlayerState,
  lessonPlayerReducer,
  nextLessonProgress,
  practiceCompletionMode,
} from '@/modules/learning/presentation/lessonPlayerState'
import {
  lessonSectionActionLabel,
  lessonSectionCompletionMessage,
  lessonSectionReadyMessage,
  lessonSectionRepeatMessage,
} from '@/modules/learning/presentation/learnerFeedback'
import { PracticePanel } from '@/components/geo-ai/educational/PracticePanel'
import { CubeGeometryLab } from './geometry/CubeGeometryLab'
import { CubeWorkshop } from './CubeWorkshop'
import type { CubeNetId } from '@/modules/learning/presentation/cubeNetTemplate'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { useStaticNarration } from '@/components/student/audio/useStaticNarration'
import { getCubeFormulaNarration } from '@/modules/learning/presentation/cubeFormulaNarration'
import { LessonExploreOverview } from './LessonExploreOverview'
import { LessonExamplesPracticeTabs } from './LessonExamplesPracticeTabs'
import {
  isStaffLessonViewer,
  lessonViewerRoleLabel,
} from '@/modules/learning/presentation/lessonViewerMode'
import { PracticalProjectPanel } from './practical/PracticalProjectPanel'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function sectionHref(lessonKey: string, section: CubeLessonSection, lesson: CoreLesson, assignmentId?: string | null, childTab?: 'examples' | 'practice') {
  const stepId = cubeSectionStepIds(section, lesson.steps)[0]
  const query = new URLSearchParams()
  if (stepId) query.set('step', stepId)
  query.set('section', canonicalLessonSectionId(section.id) ?? section.id)
  if (section.id === 'examples-practice' && childTab) query.set('tab', childTab)
  if (assignmentId) query.set('assignment', assignmentId)
  return `/learn/${lessonKey}${query.size > 0 ? `?${query.toString()}` : ''}`
}

export function CubeLessonPlayer({
  lesson,
  requestedStepId,
  requestedSectionId,
  requestedTabId,
  assignmentId,
  user,
}: {
  lesson: CoreLesson
  requestedStepId?: string | null
  requestedSectionId?: string | null
  requestedTabId?: string | null
  assignmentId?: string | null
  user?: LearningUser | null
}) {
  const staffPreview = isStaffLessonViewer(user?.role)
  const canPreviewAllSections = PREVIEW_MODE || staffPreview
  const viewerRoleLabel = lessonViewerRoleLabel(user?.role)
  const learnerName = user?.role === 'student' ? user.name : null
  const lessonSections = getLessonSections(lesson.key)
  const requestedSection = cubeSectionForStepId(requestedStepId, lessonSections, requestedSectionId)
  const requestedExamplesPracticeTab: 'examples' | 'practice' = requestedTabId === 'practice'
    || requestedSectionId === 'practice'
    || requestedStepId?.endsWith(':practice')
    ? 'practice'
    : 'examples'
  const initialSection = !canPreviewAllSections && requestedSection.progressDomain === 'practical'
    ? cubeSectionForStepId(requestedStepId, lessonSections)
    : requestedSection
  const [state, dispatch] = useReducer(
    lessonPlayerReducer,
    createInitialLessonPlayerState(lesson.steps, requestedStepId, PREVIEW_MODE || staffPreview),
  )
  const [activeSectionId, setActiveSectionId] = useState<CubeLessonSectionId>(() => (
    initialSection.id
  ))
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [mobileSheetSnap, setMobileSheetSnap] = useState<'peek' | 'reading' | 'full'>(() => (
    initialSection.id === 'explore' ? 'peek' : 'reading'
  ))
  const [completedExampleIds, setCompletedExampleIds] = useState<string[]>([])
  const [formulaMode, setFormulaMode] = useState<'area' | 'volume'>('area')
  const [areaStage, setAreaStage] = useState<'closed' | 'net' | 'strip'>('closed')
  const [experimentProgress, setExperimentProgress] = useState(0.15)
  const [workshopFolded, setWorkshopFolded] = useState(false)
  const [workshopNetId, setWorkshopNetId] = useState<CubeNetId>('cross')
  const activeSection = lessonSections.find((section) => section.id === activeSectionId)
    ?? DEFAULT_CUBE_LESSON_SECTION
  const requiredSections = lessonSections.filter((section) => !section.optional && section.progressDomain !== 'practical')
  const completedRequiredSections = requiredSections.filter((section) => (
    isCubeSectionComplete(section, lesson.steps, state.completedStepIds)
  )).length
  const percent = Math.round((completedRequiredSections / requiredSections.length) * 100)
  const sectionIndex = lessonSections.findIndex((section) => section.id === activeSection.id)
  const sectionCount = lessonSections.length
  const practicalSection = activeSection.progressDomain === 'practical'
  const experimentFrame = useMemo(() => {
    if (!lesson.experiment) return null
    return [...lesson.experiment.frames].reverse().find((frame) => frame.time <= experimentProgress)
      ?? lesson.experiment.frames[0]
  }, [experimentProgress, lesson.experiment])

  useEffect(() => {
    if (!practiceOpen) return
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [practiceOpen])

  useEffect(() => {
    setMobileSheetSnap(activeSectionId === 'explore' ? 'peek' : 'reading')
  }, [activeSectionId])

  useEffect(() => {
    if (PREVIEW_MODE || staffPreview) return
    const query = new URLSearchParams({ lessonKey: lesson.key })
    if (assignmentId) query.set('assignmentId', assignmentId)
    let cancelled = false
    fetch(`/api/student/progress?${query.toString()}`, { cache: 'no-store' })
      .then(async (response) => ({ ok: response.ok, data: await response.json().catch(() => ({})) }))
      .then(({ ok, data }) => {
        if (cancelled || !ok || !data.progress) return
        const progress = data.progress as LessonProgressDto
        dispatch({
          type: 'hydrate',
          currentStepId: progress.currentStepId,
          completedStepIds: progress.completedStepIds,
        })
        const requestedSection = requestedSectionId || requestedStepId
          ? cubeSectionForStepId(requestedStepId, lessonSections, requestedSectionId)
          : null
        const canOpenRequested = requestedSection && canOpenCubeSection(
          requestedSection,
          lesson.steps,
          progress.completedStepIds,
          lessonSections,
        )
        const nextSection = canOpenRequested
          ? requestedSection
          : cubeSectionForStepId(progress.currentStepId, lessonSections)
        setActiveSectionId(nextSection.id)
        if ((requestedSectionId || requestedStepId) && nextSection.id !== requestedSection?.id) {
          window.history.replaceState(null, '', sectionHref(lesson.key, nextSection, lesson, assignmentId))
        }
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [staffPreview, assignmentId, lesson.key, lesson.steps, lessonSections, requestedSectionId, requestedStepId])

  function goToSection(section: CubeLessonSection) {
    if (!canPreviewAllSections && !canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections)) return
    setActiveSectionId(section.id)
    window.history.replaceState(null, '', sectionHref(lesson.key, section, lesson, assignmentId))
  }

  function changeExamplesPracticeTab(tab: 'examples' | 'practice') {
    const url = new URL(window.location.href)
    url.searchParams.set('section', 'examples-practice')
    url.searchParams.set('tab', tab)
    window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`)
  }

  async function persistProgress(currentStepId: string, completedStepIds: string[]) {
    if (PREVIEW_MODE || staffPreview) return { currentStepId, completedStepIds }
    const response = await fetch('/api/student/progress', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonKey: lesson.key,
        assignmentId: assignmentId ?? null,
        lessonRevision: lesson.revision,
        currentStepId,
        completedStepIds,
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error ?? 'Chưa lưu được tiến độ.')
    const progress = data.progress as LessonProgressDto
    return { currentStepId: progress.currentStepId, completedStepIds: progress.completedStepIds }
  }

  async function completeSection(section: CubeLessonSection) {
    if (section.id === 'examples-practice') {
      if (canPreviewAllSections) {
        setPracticeOpen(true)
        return
      }
      const examplesStep = lesson.steps.find((step) => step.kind === 'examples')
      const examplesViewed = lesson.examples.every((example) => !example.required || completedExampleIds.includes(example.id))
      if (!examplesViewed) return
      if (examplesStep && !state.completedStepIds.includes(examplesStep.id)) {
        dispatch({ type: 'save-started' })
        try {
          const next = nextLessonProgress({ steps: lesson.steps, completedStepIds: state.completedStepIds, currentStepId: examplesStep.id })
          if (!next) throw new Error('Thứ tự phần học chưa hợp lệ. Hãy tải lại trang.')
          const saved = await persistProgress(next.currentStepId, next.completedStepIds)
          dispatch({ type: 'save-succeeded', currentStepId: saved.currentStepId, completedStepIds: saved.completedStepIds, preview: PREVIEW_MODE, message: 'Đã ghi nhận phần ví dụ. Em có thể mở bài trắc nghiệm.' })
          setPracticeOpen(true)
        } catch (reason) {
          dispatch({ type: 'save-failed', message: reason instanceof Error ? reason.message : 'Chưa lưu được phần ví dụ.' })
        }
        return
      }
      setPracticeOpen(true)
      return
    }
    if (section.optional) return
    if (canPreviewAllSections) {
      const nextSection = lessonSections[sectionIndex + 1]
      if (nextSection) goToSection(nextSection)
      return
    }

    if (isCubeSectionComplete(section, lesson.steps, state.completedStepIds)) {
      const frontier = cubeSectionForStepId(state.currentStepId, lessonSections)
      goToSection(frontier)
      return
    }

    dispatch({ type: 'save-started' })
    let completedStepIds = [...state.completedStepIds]
    let currentStepId = state.currentStepId

    try {
      for (const stepId of cubeSectionStepIds(section, lesson.steps)) {
        if (completedStepIds.includes(stepId)) continue
        const next = nextLessonProgress({ steps: lesson.steps, completedStepIds, currentStepId: stepId })
        if (!next) throw new Error('Thứ tự phần học chưa hợp lệ. Hãy tải lại trang.')
        const saved = await persistProgress(next.currentStepId, next.completedStepIds)
        completedStepIds = saved.completedStepIds
        currentStepId = saved.currentStepId
      }
      dispatch({
        type: 'save-succeeded',
        currentStepId,
        completedStepIds,
        preview: PREVIEW_MODE,
        message: lessonSectionCompletionMessage(activeSection.label, learnerName),
      })
      const nextSection = cubeSectionForStepId(currentStepId, lessonSections)
      setActiveSectionId(nextSection.id)
      window.history.replaceState(null, '', sectionHref(lesson.key, nextSection, lesson, assignmentId))
    } catch (reason) {
      dispatch({
        type: 'save-failed',
        message: reason instanceof Error ? reason.message : 'Chưa lưu được tiến độ.',
      })
    }
  }

  async function completePracticeSection() {
    const basicBuildSection = lessonSections.find((section) => section.id === 'basic-build')
    const continueToPractical = () => {
      if (!basicBuildSection) return
      setActiveSectionId(basicBuildSection.id)
      window.history.replaceState(null, '', sectionHref(lesson.key, basicBuildSection, lesson, assignmentId))
    }
    if (canPreviewAllSections) {
      continueToPractical()
      return
    }
    const practiceStep = lesson.steps.find((step) => step.kind === 'practice')
    const completionMode = practiceCompletionMode(practiceStep?.id, state.completedStepIds)
    if (completionMode === 'unavailable') return
    if (completionMode === 'already-complete') {
      continueToPractical()
      return
    }
    if (!practiceStep) return
    const next = nextLessonProgress({
      steps: lesson.steps,
      completedStepIds: state.completedStepIds,
      currentStepId: practiceStep.id,
    })
    if (!next) return

    dispatch({ type: 'save-started' })
    try {
      const saved = await persistProgress(next.currentStepId, next.completedStepIds)
      dispatch({
        type: 'save-succeeded',
        currentStepId: saved.currentStepId,
        completedStepIds: saved.completedStepIds,
        preview: PREVIEW_MODE,
        message: lessonSectionCompletionMessage('Bài tập', learnerName),
      })
      continueToPractical()
    } catch (reason) {
      dispatch({
        type: 'save-failed',
        message: reason instanceof Error ? reason.message : 'Chưa lưu được tiến độ hoàn thành.',
      })
    }
  }

  if (practiceOpen) {
    return (
      <main id="main-content" className="student-practice-shell">
        <div className="student-practice-topbar">
          <div>
            <span>Phần 4/{sectionCount} · Bài tập</span>
            <h1>{lesson.shortTitle}</h1>
          </div>
          <button type="button" onClick={() => setPracticeOpen(false)}>Quay lại bài học</button>
        </div>
        <PracticePanel
          shape="cube"
          onClose={() => setPracticeOpen(false)}
          onAssessmentSubmitted={completePracticeSection}
          viewerMode={staffPreview}
        />
      </main>
    )
  }

  const sectionComplete = isCubeSectionComplete(activeSection, lesson.steps, state.completedStepIds)
  const sectionRepeatable = isCubeSectionRepeatable(activeSection)
  const examplesReady = canPreviewAllSections || sectionComplete || activeSection.id !== 'examples-practice' || lesson.examples.every((example) => (
    !example.required || completedExampleIds.includes(example.id)
  ))

  return (
    <main id="main-content" className="student-lesson-shell">
      <header className="student-mobile-lesson-bar">
          <Link href="/dashboard" aria-label="Quay lại Hôm nay học gì">←</Link>
        <div>
          <small>Phần {sectionIndex + 1}/{sectionCount} · {activeSection.label}</small>
          <b>{lesson.shortTitle}</b>
        </div>
        <DialogTrigger>
          <Button className="student-mobile-outline-trigger" aria-label="Mở mục lục bài học">•••</Button>
          <ModalOverlay isDismissable className="student-mobile-outline-overlay">
            <Modal className="student-mobile-outline-modal">
              <Dialog aria-label="Mục lục bài học" className="student-mobile-outline-dialog">
                {({ close }) => (
                  <div>
                    <header><span /><div><small>Tiến trình bài học</small><h2>{sectionCount} phần học tập</h2></div><Button onPress={close} aria-label="Đóng mục lục">×</Button></header>
                    <nav aria-label="Các phần của bài học">
                      {lessonSections.map((section, index) => {
                        const complete = isCubeSectionComplete(section, lesson.steps, state.completedStepIds)
                        const active = section.id === activeSection.id
                        const enabled = canPreviewAllSections || canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections)
                        return (
                          <button
                            key={section.id}
                            type="button"
                            className={active ? 'is-active' : complete ? 'is-complete' : ''}
                            disabled={!enabled}
                            onClick={() => { goToSection(section); close() }}
                          >
                            <span>{complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
                            <span><b>{section.label}</b><small>{section.optional ? 'Mở rộng tự chọn' : section.instruction}</small></span>
                            <i aria-hidden="true">→</i>
                          </button>
                        )
                      })}
                    </nav>
                  </div>
                )}
              </Dialog>
            </Modal>
          </ModalOverlay>
        </DialogTrigger>
        <div className="student-mobile-lesson-progress" aria-label={staffPreview ? `${viewerRoleLabel} đang xem toàn bộ bài` : `Đã hoàn thành ${percent}%`}><span><i style={{ width: staffPreview ? '100%' : `${percent}%` }} /></span><b>{staffPreview ? 'Toàn bài' : `${percent}%`}</b></div>
      </header>

      <header className="student-lesson-heading">
        <div>
          <Link href="/dashboard">Toán 7 / Hình khối trong thực tiễn</Link>
          <h1>{lesson.shortTitle}</h1>
        </div>
        <div className={`student-progress-summary ${staffPreview ? 'is-admin-preview' : ''}`} aria-label={staffPreview ? `${viewerRoleLabel} đang xem toàn bộ bài` : `Đã hoàn thành ${percent}% bài học lý thuyết`}>
          <span><i style={{ width: staffPreview ? '100%' : `${percent}%` }} /></span>
          <b>{staffPreview ? 'Toàn bài' : `${percent}%`}</b>
          <small>{staffPreview ? `${viewerRoleLabel} được xem toàn bộ bài; tiến độ và kết quả không được lưu.` : state.saveMessage ?? 'Tiến độ lý thuyết được lưu sau mỗi phần'}</small>
        </div>
      </header>

      <nav className="student-step-nav" aria-label={`${sectionCount} phần của bài học`}>
        {lessonSections.map((section, index) => {
          const complete = isCubeSectionComplete(section, lesson.steps, state.completedStepIds)
          const active = section.id === activeSection.id
          const enabled = canPreviewAllSections || canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections)
          return (
            <button
              key={section.id}
              type="button"
              className={active ? 'is-active' : complete ? 'is-complete' : section.optional ? 'is-optional' : ''}
              disabled={!enabled}
              aria-current={active ? 'step' : undefined}
              onClick={() => goToSection(section)}
            >
              <span>{complete ? '✓' : index + 1}</span>
              <b>{section.label}</b>
              {section.optional && <small>tự chọn</small>}
            </button>
          )
        })}
      </nav>

      <div className="student-lesson-grid">
        <section className="student-mobile-mission" aria-label="Nhiệm vụ của phần hiện tại">
          <div>
            <span>Phần {sectionIndex + 1}/{sectionCount} · {activeSection.label}</span>
            <strong>{activeSection.instruction}</strong>
          </div>
          <a href="#student-task-sheet">Xem nhiệm vụ</a>
        </section>

        {!practicalSection && <div className="student-lab-column">
          <CubeGeometryLab
            lesson={lesson}
            sectionId={activeSection.id}
            formulaMode={formulaMode}
            areaStage={areaStage}
            experimentProgress={experimentProgress}
            workshopFolded={workshopFolded}
            workshopNetId={workshopNetId}
          />
        </div>}

        <motion.article
          id="student-task-sheet"
          className="student-task-sheet"
          key={activeSection.id}
          data-snap={mobileSheetSnap}
          animate={{ borderTopLeftRadius: mobileSheetSnap === 'full' ? 0 : 24, borderTopRightRadius: mobileSheetSnap === 'full' ? 0 : 24 }}
          transition={{ type: 'spring', stiffness: 390, damping: 40 }}
        >
          <div className="student-task-sheet-grabber">
            <button
              type="button"
              onClick={() => setMobileSheetSnap((current) => current === 'peek' ? 'reading' : current === 'reading' ? 'full' : 'peek')}
              aria-label="Đổi độ mở bảng nhiệm vụ"
            >
              <span aria-hidden="true" />
              <small>{mobileSheetSnap === 'peek' ? 'Mở nội dung' : mobileSheetSnap === 'reading' ? 'Mở toàn màn hình' : 'Thu gọn'}</small>
            </button>
            <div role="group" aria-label="Độ mở bảng nhiệm vụ">
              {(['peek', 'reading', 'full'] as const).map((snap) => (
                <button key={snap} type="button" className={mobileSheetSnap === snap ? 'is-active' : ''} aria-pressed={mobileSheetSnap === snap} onClick={() => setMobileSheetSnap(snap)} aria-label={snap === 'peek' ? 'Ưu tiên xem mô hình' : snap === 'reading' ? 'Cân bằng mô hình và nội dung' : 'Ưu tiên đọc nội dung'}>
                  {snap === 'peek' ? 'Mô hình' : snap === 'reading' ? 'Cân bằng' : 'Nội dung'}
                </button>
              ))}
            </div>
          </div>
          <div className="student-task-scroll">
            {activeSection.id !== 'explore' && <>
              <div className="student-task-number">
                <span>Phần {String(sectionIndex + 1).padStart(2, '0')}</span>
                <b>{activeSection.optional ? 'Mở rộng tự chọn' : activeSection.label}</b>
              </div>
              <h2>{activeSection.title}</h2>
              <p className="student-task-prompt">{activeSection.prompt}</p>
              <p className="student-task-instruction">{activeSection.instruction}</p>
            </>}

            {practicalSection
              ? <PracticalProjectPanel lessonKey={lesson.key} sectionId={activeSection.id} assignmentId={assignmentId} viewerMode={staffPreview} />
              : <CubeSectionContent
              lesson={lesson}
              sectionId={activeSection.id}
              formulaMode={formulaMode}
              onFormulaModeChange={setFormulaMode}
              areaStage={areaStage}
              onAreaStageChange={setAreaStage}
              experimentProgress={experimentProgress}
              onExperimentProgress={setExperimentProgress}
              experimentNarration={experimentFrame?.narration ?? null}
              experimentFormula={experimentFrame?.showFormula ?? null}
              completedExampleIds={completedExampleIds}
              onCompleteExample={(exampleId) => setCompletedExampleIds((current) => (
                current.includes(exampleId) ? current : [...current, exampleId]
              ))}
              onOpenPractice={() => void completeSection(activeSection)}
              practiceReady={examplesReady}
              practicePending={state.saveState === 'saving'}
              initialExamplesPracticeTab={requestedExamplesPracticeTab}
              onExamplesPracticeTabChange={changeExamplesPracticeTab}
              workshopFolded={workshopFolded}
              onWorkshopFoldedChange={setWorkshopFolded}
              workshopNetId={workshopNetId}
              onWorkshopNetIdChange={setWorkshopNetId}
            />}
          </div>

          {!activeSection.optional && !practicalSection && activeSection.id !== 'examples-practice' && (
            <div className="student-task-footer">
              <span aria-live="polite" className={`save-${state.saveState}`}>
                {staffPreview
                  ? `${viewerRoleLabel}: không lưu tiến độ`
                  : sectionComplete && sectionRepeatable
                    ? lessonSectionRepeatMessage(activeSection.id)
                    : state.saveState === 'saving'
                      ? 'Đang lưu...'
                      : state.saveState === 'error'
                        ? state.saveMessage
                        : (state.saveState === 'saved' || state.saveState === 'preview') && state.saveMessage
                          ? state.saveMessage
                          : lessonSectionReadyMessage({
                              sectionId: activeSection.id,
                              learnerName,
                              completedExamples: completedExampleIds.length,
                              totalExamples: lesson.examples.length,
                            })}
              </span>
              <button
                type="button"
                disabled={state.saveState === 'saving' || !examplesReady || (!staffPreview && sectionComplete && !sectionRepeatable)}
                onClick={() => void completeSection(activeSection)}
              >
                {staffPreview
                  ? 'Xem phần tiếp theo'
                  : lessonSectionActionLabel(activeSection.id, sectionComplete)}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </motion.article>
      </div>
    </main>
  )
}

function CubeSectionContent({
  lesson,
  sectionId,
  formulaMode,
  onFormulaModeChange,
  areaStage,
  onAreaStageChange,
  experimentProgress,
  onExperimentProgress,
  experimentNarration,
  experimentFormula,
  completedExampleIds,
  onCompleteExample,
  onOpenPractice,
  practiceReady,
  practicePending,
  initialExamplesPracticeTab,
  onExamplesPracticeTabChange,
  workshopFolded,
  onWorkshopFoldedChange,
  workshopNetId,
  onWorkshopNetIdChange,
}: {
  lesson: CoreLesson
  sectionId: CubeLessonSectionId
  formulaMode: 'area' | 'volume'
  onFormulaModeChange: (value: 'area' | 'volume') => void
  areaStage: 'closed' | 'net' | 'strip'
  onAreaStageChange: (value: 'closed' | 'net' | 'strip') => void
  experimentProgress: number
  onExperimentProgress: (value: number) => void
  experimentNarration: string | null
  experimentFormula: string | null
  completedExampleIds: string[]
  onCompleteExample: (exampleId: string) => void
  onOpenPractice: () => void
  practiceReady: boolean
  practicePending: boolean
  initialExamplesPracticeTab: 'examples' | 'practice'
  onExamplesPracticeTabChange: (tab: 'examples' | 'practice') => void
  workshopFolded: boolean
  onWorkshopFoldedChange: (value: boolean) => void
  workshopNetId: CubeNetId
  onWorkshopNetIdChange: (value: CubeNetId) => void
}) {
  if (sectionId === 'explore') return <CubeExploreContent />
  if (sectionId === 'formula-discovery') {
    return (
      <CubeFormulaDiscovery
        mode={formulaMode}
        onModeChange={onFormulaModeChange}
        areaStage={areaStage}
        onAreaStageChange={onAreaStageChange}
        experimentProgress={experimentProgress}
        onExperimentProgress={onExperimentProgress}
        experimentNarration={experimentNarration}
        experimentFormula={experimentFormula}
      />
    )
  }
  if (sectionId === 'formula-memory') return <CubeFormulaMemory lesson={lesson} />
  if (sectionId === 'examples-practice') {
    return <CubeExamplesPracticeTabs examples={lesson.examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} initialTab={initialExamplesPracticeTab} onTabChange={onExamplesPracticeTabChange} />
  }
  if (sectionId === 'basic-build' || sectionId === 'workshop') {
    return (
      <CubeWorkshop
        folded={workshopFolded}
        onFoldedChange={onWorkshopFoldedChange}
        netId={workshopNetId}
        onNetIdChange={onWorkshopNetIdChange}
      />
    )
  }
  return (
    <div className="student-practice-preview">
      <strong>10 câu kiến thức · chấm điểm sau khi nộp</strong>
      <p>Mỗi lượt học nhận một bộ câu khác nhau. Sau khi nộp, em xem được đáp án, giải thích và phần luyện bù theo lỗi sai.</p>
    </div>
  )
}

function CubeExamplesPracticeTabs({ examples, completedExampleIds, onCompleteExample, onOpenPractice, practiceReady, practicePending, initialTab, onTabChange }: { examples: CoreLesson['examples']; completedExampleIds: string[]; onCompleteExample: (id: string) => void; onOpenPractice: () => void; practiceReady: boolean; practicePending: boolean; initialTab: 'examples' | 'practice'; onTabChange: (tab: 'examples' | 'practice') => void }) {
  return <LessonExamplesPracticeTabs examplesPanel={<GuidedExampleReader examples={examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} />} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} initialTab={initialTab} onTabChange={onTabChange} />
}

function CubeExploreContent() {
  return (
    <LessonExploreOverview
      heading="QUAN SÁT HÌNH VÀ KHÁM PHÁ CÁC YẾU TỐ CỦA HÌNH LẬP PHƯƠNG"
      definition="Hình lập phương là hình hộp chữ nhật có ba kích thước bằng nhau."
      interactionPrompt="Hãy kích vào các đỉnh, cạnh, đường chéo và mặt của hình lập phương. Em có thể xoay, phóng to, thu nhỏ mô hình để quan sát hình từ nhiều góc độ khác nhau."
      summarySlotId="student-geometry-summary-slot-cube"
    />
  )
}

function CubeFormulaDiscovery({
  mode,
  onModeChange,
  areaStage,
  onAreaStageChange,
  experimentProgress,
  onExperimentProgress,
  experimentNarration,
  experimentFormula,
}: {
  mode: 'area' | 'volume'
  onModeChange: (value: 'area' | 'volume') => void
  areaStage: 'closed' | 'net' | 'strip'
  onAreaStageChange: (value: 'closed' | 'net' | 'strip') => void
  experimentProgress: number
  onExperimentProgress: (value: number) => void
  experimentNarration: string | null
  experimentFormula: string | null
}) {
  const narration = useStaticNarration()
  const formulaNarration = getCubeFormulaNarration(mode === 'area' ? 'lateral-area' : 'volume')

  return (
    <div className="cube-formula-discovery">
      <p className="cube-formula-intro">Hãy kích chuột vào lần lượt các bước dưới đây để tìm ra công thức tính diện tích xung quanh và thể tích của hình lập phương.</p>
      <div className="cube-formula-tabs" role="tablist" aria-label="Hai thí nghiệm hình thành công thức">
        <button
          id="formula-cube-area-tab"
          type="button"
          role="tab"
          aria-selected={mode === 'area'}
          aria-controls="formula-cube-area-panel"
          tabIndex={mode === 'area' ? 0 : -1}
          onClick={() => onModeChange('area')}
          onKeyDown={(event) => {
            if (!['ArrowRight', 'ArrowDown', 'End'].includes(event.key)) return
            event.preventDefault()
            onModeChange('volume')
            event.currentTarget.nextElementSibling instanceof HTMLElement && event.currentTarget.nextElementSibling.focus()
          }}
        >Diện tích xung quanh</button>
        <button
          id="formula-cube-volume-tab"
          type="button"
          role="tab"
          aria-selected={mode === 'volume'}
          aria-controls="formula-cube-volume-panel"
          tabIndex={mode === 'volume' ? 0 : -1}
          onClick={() => onModeChange('volume')}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowUp', 'Home'].includes(event.key)) return
            event.preventDefault()
            onModeChange('area')
            event.currentTarget.previousElementSibling instanceof HTMLElement && event.currentTarget.previousElementSibling.focus()
          }}
        >Thể tích</button>
      </div>
      {mode === 'area' ? (
        <div id="formula-cube-area-panel" className="cube-area-lab" role="tabpanel" aria-labelledby="formula-cube-area-tab" tabIndex={0}>
          <div className="cube-stage-buttons">
            {([
              ['closed', '1. Khối 3D'],
              ['net', '2. Trải 6 mặt'],
              ['strip', '3. Tách 2 đáy'],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={areaStage === value} onClick={() => onAreaStageChange(value)}>{label}</button>
            ))}
          </div>
          <ol>
            <li><span>Bước 1.</span> Trải phẳng hình lập phương thành 6 mặt vuông: 4 mặt bên và 2 mặt đáy.</li>
            <li><span>Bước 2.</span> Tách hai mặt đáy, bốn mặt bên tạo thành dải hình chữ nhật dài 4a và rộng a.</li>
            <li><b><span>Bước 3.</span> Diện tích dải đó là 4a × a, nên Sxq = 4a².</b></li>
          </ol>
          <div className="cube-derived-formula">
            <span>4a × a</span><strong>Sxq = 4a²</strong>
            <FormulaAudioButton
              label="diện tích xung quanh"
              playbackState={narration.playbackState}
              onPlay={() => void narration.playOnDemand(formulaNarration.audioSrc)}
            />
          </div>
        </div>
      ) : (
        <div id="formula-cube-volume-panel" className="student-experiment-control" role="tabpanel" aria-labelledby="formula-cube-volume-tab" tabIndex={0}>
          <label>
            <span>Xếp các lớp khối đơn vị</span>
            <input type="range" min="0.05" max="1" step="0.05" value={experimentProgress} onChange={(event) => onExperimentProgress(Number(event.target.value))} />
          </label>
          <p>{experimentNarration ?? 'Mỗi lớp có a × a khối đơn vị.'}</p>
          <div className="cube-volume-reasoning">
            <span>Mỗi lớp: a × a = a²</span>
            <span>Số lớp: a</span>
          </div>
          <div className="cube-volume-formula">
            <strong>{(experimentFormula ?? 'V = a³').replaceAll('\\times', '×').replaceAll('^2', '²').replaceAll('^3', '³')}</strong>
            <FormulaAudioButton
              label="thể tích"
              playbackState={narration.playbackState}
              onPlay={() => void narration.playOnDemand(formulaNarration.audioSrc)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function CubeFormulaMemory({ lesson }: { lesson: CoreLesson }) {
  const narration = useStaticNarration()
  const orderedIds = ['lateral-area', 'volume', 'face-area', 'total-area']
  const formulas = orderedIds.flatMap((id) => {
    const formula = lesson.formulas.find((item) => item.id === id)
    return formula ? [formula] : []
  })
  return (
    <div className="cube-memory">
      <div className="student-formula-stack">
        {formulas.map((formula, index) => (
          <section key={formula.id} className={index < 2 ? 'is-main' : ''}>
            <span>{formula.label}</span>
            <strong>{formula.plainText}</strong>
            <p>{formula.description}</p>
            <FormulaAudioButton
              label={formula.label.toLowerCase()}
              playbackState={narration.playbackState}
              onPlay={() => void narration.playOnDemand(getCubeFormulaNarration(formula.id).audioSrc)}
            />
          </section>
        ))}
      </div>
      <div className="cube-unit-note">
        <p><b>a</b> là độ dài một cạnh của hình lập phương.</p>
        <p><b>Diện tích</b> dùng đơn vị vuông: cm², dm², m².</p>
        <p><b>Thể tích</b> dùng đơn vị khối: cm³, dm³, m³.</p>
        <p>Trước khi tính, mọi kích thước phải đổi về <b>cùng một đơn vị dài</b>.</p>
      </div>
    </div>
  )
}

function FormulaAudioButton({
  label,
  playbackState,
  onPlay,
}: {
  label: string
  playbackState: 'idle' | 'loading' | 'playing' | 'unavailable'
  onPlay: () => void
}) {
  return (
    <button
      type="button"
      className="cube-formula-audio"
      onClick={onPlay}
      aria-label={`Nghe đọc công thức ${label}`}
    >
      <span aria-hidden="true">{playbackState === 'playing' ? '◼' : '▶'}</span>
      {playbackState === 'loading' ? 'Đang mở...' : 'Nghe công thức'}
    </button>
  )
}

function GuidedExampleReader({
  examples,
  completedExampleIds,
  onCompleteExample,
}: {
  examples: CoreLesson['examples']
  completedExampleIds: string[]
  onCompleteExample: (exampleId: string) => void
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const example = examples[activeIndex]
  if (!example) return null
  return (
    <div className="student-guided-examples">
      <div className="student-example-pagination" aria-label="Ba ví dụ của bài học">
        {examples.map((item, index) => (
          <button key={item.id} type="button" className={index === activeIndex ? 'is-active' : completedExampleIds.includes(item.id) ? 'is-complete' : ''} onClick={() => setActiveIndex(index)}>
            {completedExampleIds.includes(item.id) ? '✓' : index + 1}
          </button>
        ))}
      </div>
      <GuidedExampleCard
        key={example.id}
        index={activeIndex + 1}
        example={example}
        complete={completedExampleIds.includes(example.id)}
        onComplete={() => onCompleteExample(example.id)}
        onNext={activeIndex < examples.length - 1 ? () => setActiveIndex((value) => value + 1) : undefined}
      />
    </div>
  )
}

function GuidedExampleCard({
  example,
  index,
  complete,
  onComplete,
  onNext,
}: {
  example: CoreLesson['examples'][number]
  index: number
  complete: boolean
  onComplete: () => void
  onNext?: () => void
}) {
  const [hintCount, setHintCount] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const [formulaChosen, setFormulaChosen] = useState(false)
  const hints = example.hints ?? []
  const solutionSteps = example.solutionSteps ?? []

  function revealSolution() {
    setShowSolution(true)
    onComplete()
  }

  return (
    <section className={`student-example-card ${complete ? 'is-complete' : ''}`}>
      <header><span>Ví dụ {String(index).padStart(2, '0')}</span><b>{complete ? 'Đã xem' : 'Cốt lõi'}</b></header>
      <h3>{example.title}</h3>
      <p>{example.learningGoal ?? example.description}</p>
      <div className="student-example-question">
        <small>Tình huống</small>
        <p>{example.prompt}</p>
        {example.question && <strong>{example.question}</strong>}
      </div>
      {example.visualAsset && <figure className="student-example-visual"><img src={example.visualAsset} alt={`Hình minh họa cho ${example.title}`} loading="lazy" /><figcaption>Hình minh họa theo đề bài</figcaption></figure>}
      <div className="student-example-formula-choice">
        <span>Bước 1 · Chọn công thức cần dùng</span>
        <button type="button" aria-pressed={formulaChosen} onClick={() => setFormulaChosen(true)}>Em đã chọn công thức</button>
      </div>
      {formulaChosen && hintCount > 0 && (
        <div className="student-example-hints" aria-live="polite">
          {hints.slice(0, hintCount).map((hint, hintIndex) => <p key={hint}><span>Gợi ý {hintIndex + 1}</span>{hint}</p>)}
        </div>
      )}
      {showSolution && (
        <div className="student-example-solution">
          <small>Lời giải từng bước</small>
          <ol>{solutionSteps.map((item) => <li key={item}>{item}</li>)}</ol>
          {example.takeaway && <p><b>Điều cần nhớ:</b> {example.takeaway}</p>}
        </div>
      )}
      <footer>
        {formulaChosen && !showSolution && hintCount < hints.length && <button type="button" onClick={() => setHintCount((value) => value + 1)}>Mở gợi ý{hintCount > 0 ? ' tiếp' : ''}</button>}
        <button type="button" className="is-primary" disabled={!formulaChosen} onClick={revealSolution}>{showSolution ? 'Đã xem lời giải' : 'Xem lời giải từng bước'}</button>
        {showSolution && onNext && <button type="button" onClick={onNext}>Sang ví dụ tiếp →</button>}
      </footer>
    </section>
  )
}
