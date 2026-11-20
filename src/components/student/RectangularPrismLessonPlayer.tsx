'use client'

import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Button, Dialog, DialogTrigger, Modal, ModalOverlay } from 'react-aria-components'
import type { CoreLesson } from '@/modules/curriculum/domain/lesson'
import {
  canOpenCubeSection,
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
import { createInitialLessonPlayerState, lessonPlayerReducer, nextLessonProgress, practiceCompletionMode } from '@/modules/learning/presentation/lessonPlayerState'
import {
  lessonSectionActionLabel,
  lessonSectionCompletionMessage,
  lessonSectionReadyMessage,
  lessonSectionRepeatMessage,
} from '@/modules/learning/presentation/learnerFeedback'
import { PracticePanel } from '@/components/geo-ai/educational/PracticePanel'
import { CubeGeometryLab } from './geometry/CubeGeometryLab'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { useStaticNarration } from './audio/useStaticNarration'
import { getLessonFormulaNarration } from '@/modules/learning/presentation/formulaNarrationRegistry'
import { getInteractiveLessonProfile } from '@/modules/learning/presentation/interactiveLessonProfile'
import { LessonExploreOverview } from './LessonExploreOverview'
import { LessonExampleReader } from './LessonExampleReader'
import { LessonExamplesPracticeTabs, LessonPracticePanel } from './LessonExamplesPracticeTabs'
import {
  isStaffLessonViewer,
  lessonViewerRoleLabel,
} from '@/modules/learning/presentation/lessonViewerMode'
import { PracticalProjectPanel } from './practical/PracticalProjectPanel'
import { RealWorldProblemPanel } from './RealWorldProblemPanel'
import { lessonBandLabel, lessonSectionInstruction, lessonSectionPrompt } from './lessonPresentation'
import { LessonExample3D } from './LessonExample3D'
import { LessonMath, LessonMathText } from '@/components/learning/LessonMath'
import { useActiveLessonNavScroll } from './useActiveLessonNavScroll'
import { AiTutorChat } from './AiTutorChat'
import { AreaUnfoldScene, type AreaUnfoldShape } from './AreaUnfoldScene'
import {
  getVolumePourContent,
  pourStatus,
  VolumePourScene,
  useVolumePourExperiment,
  type PourContent,
  type VolumePourExperiment,
} from './VolumePourExperiment'
import pourStyles from './VolumePourExperiment.module.css'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function sectionHref(lesson: CoreLesson, section: CubeLessonSection, assignmentId?: string | null, childTab?: 'examples' | 'practice') {
  const stepId = cubeSectionStepIds(section, lesson.steps)[0]
  const query = new URLSearchParams()
  if (stepId) query.set('step', stepId)
  query.set('section', section.id === 'examples' || section.id === 'practice' ? section.id : canonicalLessonSectionId(section.id) ?? section.id)
  if (section.id === 'examples-practice' && childTab) query.set('tab', childTab)
  if (assignmentId) query.set('assignment', assignmentId)
  return `/learn/${lesson.key}${query.size ? `?${query.toString()}` : ''}`
}

export function PolyhedronLessonPlayer({
  lesson,
  requestedStepId,
  requestedSectionId,
  requestedTabId,
  assignmentId,
  user,
  aiTutorEnabled = false,
}: {
  lesson: CoreLesson
  requestedStepId?: string | null
  requestedSectionId?: string | null
  requestedTabId?: string | null
  assignmentId?: string | null
  user?: LearningUser | null
  aiTutorEnabled?: boolean
}) {
  const profile = getInteractiveLessonProfile(lesson.key)
  if (!profile) throw new Error(`Missing interactive presentation profile for ${lesson.key}.`)
  const staffPreview = isStaffLessonViewer(user?.role)
  const canPreviewAllSections = PREVIEW_MODE || staffPreview
  const viewerRoleLabel = lessonViewerRoleLabel(user?.role)
  const learnerName = user?.role === 'student' ? user.name : null
  const lessonSections = getLessonSections(lesson.key)
  const resolvedRequestedSectionId = requestedSectionId === 'examples-practice' || requestedSectionId === 'exercises'
    ? requestedSectionId === 'exercises' || requestedTabId === 'practice' || requestedStepId?.endsWith(':practice') ? 'practice' : 'examples'
    : requestedSectionId
  const requestedSection = cubeSectionForStepId(requestedStepId, lessonSections, resolvedRequestedSectionId)
  const requestedExamplesPracticeTab: 'examples' | 'practice' = requestedTabId === 'practice'
    || requestedSectionId === 'practice'
    || requestedStepId?.endsWith(':practice')
    ? 'practice'
    : 'examples'
  const [state, dispatch] = useReducer(
    lessonPlayerReducer,
    createInitialLessonPlayerState(lesson.steps, requestedStepId, true),
  )
  const [activeSectionId, setActiveSectionId] = useState<CubeLessonSectionId>(() => requestedSection.id)
  const stepNavRef = useActiveLessonNavScroll(activeSectionId)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [mobileSheetSnap, setMobileSheetSnap] = useState<'peek' | 'reading' | 'full'>(() => (
    requestedSection.id === 'explore' ? 'peek' : 'reading'
  ))
  const [completedExampleIds, setCompletedExampleIds] = useState<string[]>([])
  const [activeExampleIndex, setActiveExampleIndex] = useState(0)
  const [formulaMode, setFormulaMode] = useState<'area' | 'volume'>('area')
  const [areaStage, setAreaStage] = useState<'closed' | 'net' | 'strip'>('closed')
  const [experimentProgress, setExperimentProgress] = useState(
    lesson.key === 'rectangular_prism'
      ? 1
      : profile.volumeVisualization === 'one-third-comparison'
      ? 1
      : profile.volumeVisualization === 'two-thirds-comparison' ? 0 : 0.15,
  )
  const activeSection = lessonSections.find((section) => section.id === activeSectionId) ?? lessonSections[0]!
  const pourContent = getVolumePourContent(lesson.key)
  const pourVolume = Boolean(pourContent) && activeSection.id === 'formula-discovery' && formulaMode === 'volume'
  const areaUnfoldShape: AreaUnfoldShape | null = lesson.key === 'triangular_pyramid' || lesson.key === 'square_pyramid' || lesson.key === 'cone'
    ? lesson.key
    : null
  const pouring = useVolumePourExperiment(pourVolume, lesson.key)
  const requiredSections = lessonSections.filter((section) => !section.optional && section.progressDomain !== 'practical')
  const completedRequiredSections = requiredSections.filter((section) => isCubeSectionComplete(section, lesson.steps, state.completedStepIds)).length
  const percent = Math.round((completedRequiredSections / requiredSections.length) * 100)
  const sectionIndex = lessonSections.findIndex((section) => section.id === activeSection.id)
  const sectionCount = lessonSections.length
  const practicalSection = activeSection.progressDomain === 'practical'
  const practiceSection = activeSection.id === 'practice'
  const example3D = activeSection.id === 'examples'
    ? lesson.examples[activeExampleIndex]
    : null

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
        dispatch({ type: 'hydrate', currentStepId: progress.currentStepId, completedStepIds: progress.completedStepIds })
        const requestedAfterHydration = resolvedRequestedSectionId || requestedStepId
          ? cubeSectionForStepId(requestedStepId, lessonSections, resolvedRequestedSectionId)
          : null
        const nextSection = requestedAfterHydration && canOpenCubeSection(requestedAfterHydration, lesson.steps, progress.completedStepIds, lessonSections)
          ? requestedAfterHydration
          : cubeSectionForStepId(progress.currentStepId, lessonSections)
        setActiveSectionId(nextSection.id)
        if (requestedAfterHydration && nextSection.id !== requestedAfterHydration.id) {
          window.history.replaceState(null, '', sectionHref(lesson, nextSection, assignmentId))
        }
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [staffPreview, assignmentId, lesson.key, lessonSections, resolvedRequestedSectionId, requestedStepId])

  function goToSection(section: CubeLessonSection) {
    if (!canPreviewAllSections && !canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections)) return
    setActiveSectionId(section.id)
    window.history.replaceState(null, '', sectionHref(lesson, section, assignmentId))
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
      body: JSON.stringify({ lessonKey: lesson.key, assignmentId: assignmentId ?? null, lessonRevision: lesson.revision, currentStepId, completedStepIds }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error ?? 'Chưa lưu được tiến độ.')
    const progress = data.progress as LessonProgressDto
    return { currentStepId: progress.currentStepId, completedStepIds: progress.completedStepIds }
  }

  async function completeSection(section: CubeLessonSection) {
    if (section.id === 'practice') {
      setPracticeOpen(true)
      return
    }
    if (section.id === 'examples-practice') {
      setPracticeOpen(true)
      return
    }
    if (section.optional) return
    if (section.id === 'examples' && !canPreviewAllSections && lesson.examples.some((example) => example.required && !completedExampleIds.includes(example.id))) return
    if (canPreviewAllSections) {
      const next = lessonSections[sectionIndex + 1]
      if (next) goToSection(next)
      return
    }
    if (isCubeSectionComplete(section, lesson.steps, state.completedStepIds)) return
    dispatch({ type: 'save-started' })
    let completedStepIds = [...state.completedStepIds]
    let currentStepId = state.currentStepId
    try {
      for (const stepId of cubeSectionStepIds(section, lesson.steps)) {
        if (completedStepIds.includes(stepId)) continue
        const next = nextLessonProgress({ steps: lesson.steps, completedStepIds, currentStepId: stepId })
        if (!next) throw new Error('Bước học không hợp lệ. Hãy tải lại trang.')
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
      const nextSection = section.id === 'examples'
        ? lessonSections[sectionIndex + 1]!
        : cubeSectionForStepId(currentStepId, lessonSections)
      setActiveSectionId(nextSection.id)
      window.history.replaceState(null, '', sectionHref(lesson, nextSection, assignmentId))
    } catch (reason) {
      dispatch({ type: 'save-failed', message: reason instanceof Error ? reason.message : 'Chưa lưu được tiến độ.' })
    }
  }

  async function completePracticeSection() {
    const practiceIndex = lessonSections.findIndex((section) => section.id === 'practice' || section.id === 'examples-practice')
    const workshopSection = lessonSections[practiceIndex + 1]
    const continueToWorkshop = () => {
      if (!workshopSection) return
      setActiveSectionId(workshopSection.id)
      window.history.replaceState(null, '', sectionHref(lesson, workshopSection, assignmentId))
    }
    if (canPreviewAllSections) {
      continueToWorkshop()
      return
    }
    const practiceStep = lesson.steps.find((step) => step.kind === 'practice')
    const completionMode = practiceCompletionMode(practiceStep?.id, state.completedStepIds)
    if (completionMode === 'unavailable') return
    if (completionMode === 'already-complete') {
      continueToWorkshop()
      return
    }
    if (!practiceStep) return
    const next = nextLessonProgress({ steps: lesson.steps, completedStepIds: state.completedStepIds, currentStepId: practiceStep.id })
    if (!next) return
    const saved = await persistProgress(next.currentStepId, next.completedStepIds)
    dispatch({
      type: 'save-succeeded',
      currentStepId: saved.currentStepId,
      completedStepIds: saved.completedStepIds,
      preview: PREVIEW_MODE,
      message: lessonSectionCompletionMessage('Bài tập', learnerName),
    })
    continueToWorkshop()
  }

  if (practiceOpen) {
    return (
      <main id="main-content" className="student-practice-shell">
        <div className="student-practice-topbar"><div><h1>Chủ đề Luyện tập: {lesson.title}</h1><p>Em có 15 phút. Hết giờ, bài tự nộp và chấm điểm theo các câu đã trả lời.</p></div><button type="button" onClick={() => setPracticeOpen(false)}>Quay lại bài học</button></div>
        <PracticePanel shape={profile.key} onClose={() => setPracticeOpen(false)} onAssessmentSubmitted={completePracticeSection} viewerMode={staffPreview} />
      </main>
    )
  }

  const sectionComplete = isCubeSectionComplete(activeSection, lesson.steps, state.completedStepIds)
  const sectionRepeatable = isCubeSectionRepeatable(activeSection)
  const examplesReady = canPreviewAllSections || sectionComplete || activeSection.id !== 'examples' || lesson.examples.every((example) => !example.required || completedExampleIds.includes(example.id))
  const hideSectionIntroCopy = activeSection.id === 'formula-discovery' || activeSection.id === 'formula-memory'
  const compactExamplesIntro = activeSection.id === 'examples'
  const hideRoutineFooterCopy = (hideSectionIntroCopy || activeSection.id === 'examples' || activeSection.id === 'explore') && state.saveState !== 'saving' && state.saveState !== 'error'

  return (
    <main id="main-content" className={`student-lesson-shell ${practicalSection ? 'is-practical-project' : ''} ${practiceSection ? 'is-practice-intro' : ''}`}>
      <header className="student-mobile-lesson-bar">
          <Link href="/dashboard" aria-label="Quay lại Hôm nay học gì">←</Link>
        <div>
          <small>Phần {sectionIndex + 1}/{sectionCount} · {activeSection.label}</small>
          <b>{lesson.shortTitle}</b>
        </div>
        <DialogTrigger>
          <Button id={`${lesson.key}-mobile-outline-trigger`} className="student-mobile-outline-trigger" aria-label="Mở mục lục bài học">•••</Button>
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
                            <span><b>{section.label}</b><small>{section.optional ? 'Mở rộng tự chọn' : lessonSectionInstruction(lesson, section)}</small></span>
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

      <header className="student-lesson-heading"><div><Link href="/dashboard">{lessonBandLabel(lesson)} / Hình khối trong thực tiễn</Link><h1>{lesson.shortTitle}</h1></div><div className={`student-progress-summary ${staffPreview ? 'is-admin-preview' : ''}`} aria-label={staffPreview ? `${viewerRoleLabel} đang xem toàn bộ bài` : `Đã hoàn thành ${percent}% bài học`}><span><i style={{ width: staffPreview ? '100%' : `${percent}%` }} /></span><b>{staffPreview ? 'Toàn bài' : `${percent}%`}</b><small>{staffPreview ? `${viewerRoleLabel} xem toàn bộ bài; không lưu tiến độ.` : state.saveMessage ?? 'Tiến độ được lưu sau mỗi phần'}</small></div></header>
      <nav ref={stepNavRef} className="student-step-nav" style={{ '--student-step-count': sectionCount } as CSSProperties} aria-label={`${sectionCount} phần của bài học`}>{lessonSections.map((section, index) => { const complete = isCubeSectionComplete(section, lesson.steps, state.completedStepIds); const active = section.id === activeSection.id; const enabled = canPreviewAllSections || canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections); return <button key={section.id} type="button" className={active ? 'is-active' : complete ? 'is-complete' : section.optional ? 'is-optional' : ''} disabled={!enabled} aria-current={active ? 'step' : undefined} onClick={() => goToSection(section)}><span>{complete ? '✓' : index + 1}</span><b>{section.label}</b>{section.optional && <small>tự chọn</small>}</button> })}</nav>
      <div className={`student-lesson-grid ${activeSection.id === 'explore' ? 'is-explore' : ''} ${practicalSection ? 'is-practical-project' : ''} ${practiceSection ? 'is-practice-intro' : ''}`}>
        <section className="student-mobile-mission"><div><span>Phần {sectionIndex + 1}/{sectionCount} · {activeSection.label}</span><strong>{activeSection.id === 'explore' ? `Quan sát, xoay và gọi tên các thành phần của ${lesson.title.toLowerCase()}.` : lessonSectionInstruction(lesson, activeSection)}</strong></div><a href="#student-task-sheet">Xem nhiệm vụ</a></section>
        {!practicalSection && !practiceSection && <div className="student-lab-column">{example3D
          ? <LessonExample3D lesson={lesson} example={example3D} />
          : pourVolume && pourContent
            ? <VolumePourScene snapshot={pouring.snapshot} content={pourContent} />
            : areaUnfoldShape && activeSection.id === 'formula-discovery' && formulaMode === 'area'
              ? <AreaUnfoldScene shape={areaUnfoldShape} stage={areaStage} />
            : <CubeGeometryLab lesson={lesson} sectionId={activeSection.id} formulaMode={formulaMode} areaStage={areaStage} experimentProgress={experimentProgress} workshopFolded={false} workshopNetId="cross" />
        }</div>}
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
            {!practicalSection && !practiceSection && activeSection.id !== 'explore' && <>
              <div className="student-task-number"><span>Phần {String(sectionIndex + 1).padStart(2, '0')}</span><b>{activeSection.optional ? 'Mở rộng tự chọn' : activeSection.label}</b></div>
              {!compactExamplesIntro && <h2>{activeSection.title}</h2>}
              {!hideSectionIntroCopy && <p className="student-task-prompt">{lessonSectionPrompt(lesson, activeSection)}</p>}
              {!hideSectionIntroCopy && !compactExamplesIntro && <p className="student-task-instruction">{lessonSectionInstruction(lesson, activeSection)}</p>}
            </>}
            {practicalSection
              ? activeSection.id === 'real-world-problem'
                ? <RealWorldProblemPanel lessonKey={lesson.key} assignmentId={assignmentId} viewerRole={user?.role} />
                : <PracticalProjectPanel lessonKey={lesson.key} sectionId={activeSection.id} assignmentId={assignmentId} viewerMode={staffPreview} studentName={learnerName} />
              : <PolyhedronSectionContent lesson={lesson} sectionId={activeSection.id} formulaMode={formulaMode} onFormulaModeChange={setFormulaMode} areaStage={areaStage} onAreaStageChange={setAreaStage} experimentProgress={experimentProgress} onExperimentProgress={setExperimentProgress} pouring={pouring} completedExampleIds={completedExampleIds} onCompleteExample={(id) => setCompletedExampleIds((ids) => ids.includes(id) ? ids : [...ids, id])} activeExampleIndex={activeExampleIndex} onActiveExampleIndexChange={setActiveExampleIndex} onOpenPractice={() => void completeSection(activeSection)} practiceReady={examplesReady} practicePending={state.saveState === 'saving'} learnerName={learnerName} initialExamplesPracticeTab={requestedExamplesPracticeTab} onExamplesPracticeTabChange={changeExamplesPracticeTab} />}
          </div>

          {activeSection.id !== 'basic-build' && activeSection.id !== 'workshop' && activeSection.id !== 'examples-practice' && activeSection.id !== 'practice' && !practicalSection && (
            <footer className="student-task-footer">
              {!hideRoutineFooterCopy && <span aria-live="polite" className={`save-${state.saveState}`}>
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
              </span>}
              <button type="button" disabled={state.saveState === 'saving' || !examplesReady || (!staffPreview && sectionComplete && !sectionRepeatable)} onClick={() => void completeSection(activeSection)}>
                {staffPreview
                  ? 'Xem phần tiếp theo'
                  : lessonSectionActionLabel(activeSection.id, sectionComplete)}
                <span aria-hidden="true">→</span>
              </button>
            </footer>
          )}
        </motion.article>
      </div>
      {aiTutorEnabled && user && <AiTutorChat lessonKey={lesson.key} lessonTitle={lesson.shortTitle} sectionId={activeSection.id} sectionTitle={activeSection.title} />}
    </main>
  )
}

function PolyhedronSectionContent({ lesson, sectionId, formulaMode, onFormulaModeChange, areaStage, onAreaStageChange, experimentProgress, onExperimentProgress, pouring, completedExampleIds, onCompleteExample, activeExampleIndex, onActiveExampleIndexChange, onOpenPractice, practiceReady, practicePending, learnerName, initialExamplesPracticeTab, onExamplesPracticeTabChange }: { lesson: CoreLesson; sectionId: CubeLessonSectionId; formulaMode: 'area' | 'volume'; onFormulaModeChange: (value: 'area' | 'volume') => void; areaStage: 'closed' | 'net' | 'strip'; onAreaStageChange: (value: 'closed' | 'net' | 'strip') => void; experimentProgress: number; onExperimentProgress: (value: number) => void; pouring: VolumePourExperiment; completedExampleIds: string[]; onCompleteExample: (id: string) => void; activeExampleIndex: number; onActiveExampleIndexChange: (index: number) => void; onOpenPractice: () => void; practiceReady: boolean; practicePending: boolean; learnerName: string | null; initialExamplesPracticeTab: 'examples' | 'practice'; onExamplesPracticeTabChange: (tab: 'examples' | 'practice') => void }) {
  const narration = useStaticNarration()
  const profile = getInteractiveLessonProfile(lesson.key)
  if (!profile) return null
  const pourContent = getVolumePourContent(lesson.key)

  if (sectionId === 'explore') {
    return (
      <LessonExploreOverview
        heading={`Quan sát hình và khám phá các yếu tố của ${lesson.title.toLowerCase()}`}
        definition={profile.definition}
        interactionPrompt={`Hãy kích vào các đỉnh, cạnh, đường chéo và mặt của ${lesson.title.toLowerCase()}. Em có thể xoay, phóng to, thu nhỏ mô hình để quan sát hình từ nhiều góc độ khác nhau.`}
        summarySlotId={`student-geometry-summary-slot-${lesson.key}`}
      />
    )
  }
  if (sectionId === 'formula-discovery') {
    const pourCount = Math.max(1, Math.min(3, Math.round(experimentProgress)))
    const defaultStageLabels = ['1. Khối 3D', '2. Trải 6 mặt', '3. Tách 2 đáy'] as const
    const stageLabels = profile.areaStageLabels ?? defaultStageLabels
    const comparisonSource = profile.family === 'cone' ? 'hình nón' : 'hình chóp'
    const comparisonTarget = profile.family === 'cone' ? 'hình trụ' : 'lăng trụ'
    const sphereComparison = profile.volumeVisualization === 'two-thirds-comparison'
    const volumeControlLabel = lesson.key === 'rectangular_prism'
      ? 'Dùng thanh trượt dưới đây để xem mô phỏng:'
      : profile.volumeVisualization === 'one-third-comparison'
      ? `Số lần đổ ${comparisonSource} vào ${comparisonTarget}`
      : sphereComparison
        ? 'Nhấc hình cầu ra khỏi cốc hình trụ'
      : profile.volumeVisualization === 'continuous-fill'
        ? 'Mức nước trong hình trụ'
        : 'Xếp các lớp song song với đáy'
    const sphereWaterThirds = (3 - 2 * experimentProgress).toFixed(experimentProgress === 0 || experimentProgress === 1 ? 0 : 1)
    const formulaTabPrefix = `formula-${lesson.key}`

    return (
      <div className="cube-formula-discovery">
        <div className="cube-formula-tabs" role="tablist" aria-label={`Hình thành công thức ${lesson.title.toLowerCase()}`}>
          <button
            id={`${formulaTabPrefix}-area-tab`}
            type="button"
            role="tab"
            aria-selected={formulaMode === 'area'}
            aria-controls={`${formulaTabPrefix}-area-panel`}
            tabIndex={formulaMode === 'area' ? 0 : -1}
            onClick={() => onFormulaModeChange('area')}
            onKeyDown={(event) => {
              if (!['ArrowRight', 'ArrowDown', 'End'].includes(event.key)) return
              event.preventDefault()
              onFormulaModeChange('volume')
              event.currentTarget.nextElementSibling instanceof HTMLElement && event.currentTarget.nextElementSibling.focus()
            }}
          >
            {profile.areaTabLabel ?? 'Diện tích xung quanh'}
          </button>
          <button
            id={`${formulaTabPrefix}-volume-tab`}
            type="button"
            role="tab"
            aria-selected={formulaMode === 'volume'}
            aria-controls={`${formulaTabPrefix}-volume-panel`}
            tabIndex={formulaMode === 'volume' ? 0 : -1}
            onClick={() => onFormulaModeChange('volume')}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowUp', 'Home'].includes(event.key)) return
              event.preventDefault()
              onFormulaModeChange('area')
              event.currentTarget.previousElementSibling instanceof HTMLElement && event.currentTarget.previousElementSibling.focus()
            }}
          >Thể tích</button>
        </div>
        {formulaMode === 'area' ? (
          <div id={`${formulaTabPrefix}-area-panel`} className={`cube-area-lab${lesson.key === 'rectangular_prism' ? ' rectangular-prism-area-lab' : ''}${lesson.key === 'sphere' ? ' sphere-area-lab' : ''}`} role="tabpanel" aria-labelledby={`${formulaTabPrefix}-area-tab`} tabIndex={0}>
            {lesson.key !== 'sphere' && <p className="cube-formula-intro">Hãy kích chuột lần lượt vào các bước dưới đây để tìm ra công thức tính diện tích xung quanh của {lesson.title.toLowerCase()}.</p>}
            {profile.supportsAreaUnfolding && (
              <div className="cube-stage-buttons">
                {([['closed', stageLabels[0]], ['net', stageLabels[1]], ['strip', stageLabels[2]]] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={areaStage === value} onClick={() => onAreaStageChange(value)}>{label}</button>
                ))}
              </div>
            )}
            {lesson.key === 'rectangular_prism' ? (
              <div className="rectangular-prism-area-explanation">
                <p><LessonMathText text={profile.areaSteps.join(' ')} /></p>
                <div className="rectangular-prism-area-conclusion">
                  <strong><LessonMath text={profile.areaFormula} /></strong>
                  <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId="lateral-area" />
                </div>
              </div>
            ) : <ol>{profile.areaSteps.map((step, index) => <li key={step}><span>{lesson.key === 'sphere' ? `B${index + 1}:` : `Bước ${index + 1}.`}</span> <LessonMathText text={step} /></li>)}</ol>}
            {lesson.key === 'sphere' ? <div className="sphere-area-conclusion">
              <p><LessonMathText text={profile.areaReasoning} /></p>
              <strong><LessonMath text={profile.areaFormula} /></strong>
              <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId={profile.areaFormulaId ?? 'surface-area'} />
            </div> : lesson.key !== 'rectangular_prism' && <div className="cube-derived-formula">
              <span><LessonMathText text={profile.areaReasoning} /></span>
              <strong><LessonMath text={profile.areaFormula} /></strong>
              <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId={profile.areaFormulaId ?? 'lateral-area'} />
            </div>}
            {lesson.key === 'sphere' && <p className="sphere-area-definitions">Trong đó, <b>S</b>: diện tích mặt cầu; <b>R</b>: bán kính mặt cầu.</p>}
          </div>
        ) : pourContent ? (
          <VolumePourPanel content={pourContent} pouring={pouring} narration={narration} tabPrefix={formulaTabPrefix} />
        ) : (
          <div id={`${formulaTabPrefix}-volume-panel`} className="student-experiment-control" role="tabpanel" aria-labelledby={`${formulaTabPrefix}-volume-tab`} tabIndex={0}>
            <label>
              <span>{volumeControlLabel}</span>
              <input
                type="range"
                min={profile.volumeVisualization === 'one-third-comparison' ? 1 : sphereComparison ? 0 : 0.05}
                max={profile.volumeVisualization === 'one-third-comparison' ? 3 : 1}
                step={profile.volumeVisualization === 'one-third-comparison' ? 1 : 0.05}
                value={experimentProgress}
                onChange={(event) => onExperimentProgress(Number(event.target.value))}
              />
            </label>
            {sphereComparison && <SphereVolumeComparison progress={experimentProgress} />}
            <p><LessonMathText text={profile.volumeDescription} /></p>
            {lesson.key === 'rectangular_prism' && (
              <p className="rectangular-prism-volume-conclusion">Vậy công thức tính thể tích hình hộp chữ nhật là:</p>
            )}
            {lesson.key !== 'rectangular_prism' && <div className="cube-volume-reasoning">
              <span>
                {profile.volumeVisualization === 'one-third-comparison'
                  ? <LessonMathText text={`${pourCount} lần đổ = ${pourCount}/3 thể tích ${comparisonTarget}`} />
                  : <LessonMathText text={sphereComparison ? `Mực nước: ${sphereWaterThirds}/3 chiều cao cốc` : profile.volumeReasoning[0]} />}
              </span>
              <span>
                {profile.volumeVisualization === 'one-third-comparison' && pourCount === 3
                  ? `Ba ${comparisonSource} làm đầy một ${comparisonTarget} cùng đáy, cùng chiều cao.`
                  : <LessonMathText text={sphereComparison && experimentProgress >= 0.95 ? 'Hình cầu chiếm 2/3 thể tích hình trụ ngoại tiếp.' : profile.volumeReasoning[1]} />}
              </span>
            </div>}
            <div className="cube-volume-formula">
              <strong><LessonMath text={profile.volumeFormula} /></strong>
              <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId="volume" />
            </div>
          </div>
        )}
      </div>
    )
  }
  if (sectionId === 'formula-memory') return <div className="cube-memory"><div className="student-formula-stack">{lesson.formulas.map((formula, index) => <section key={formula.id} className={index < 2 ? 'is-main' : ''}><span>{formula.label}</span><strong><LessonMath text={formula.plainText} latex={formula.latex} /></strong><p>{formula.description}</p><FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId={formula.id} /></section>)}</div><div className="cube-unit-note">{profile.memoryNotes.map((note) => <p key={note}>{note}</p>)}</div></div>
  if (sectionId === 'examples') return <LessonExampleReader examples={lesson.examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} activeExampleIndex={activeExampleIndex} onActiveExampleIndexChange={onActiveExampleIndexChange} hideImage />
  if (sectionId === 'practice') return <LessonPracticePanel onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} learnerName={learnerName} />
  if (sectionId === 'examples-practice') return <ExamplesPracticeTabs examples={lesson.examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} learnerName={learnerName} initialTab={initialExamplesPracticeTab} onTabChange={onExamplesPracticeTabChange} />
  if (sectionId === 'basic-build' || sectionId === 'workshop') return <div className="student-practice-preview"><strong>Thực hành mở rộng</strong><p>{profile.workshopText}</p></div>
  return <div className="student-practice-preview"><strong>10 câu kiến thức · chấm điểm sau khi nộp</strong><p>Mỗi lượt học nhận một bộ câu khác nhau. Sau khi nộp, em xem điểm, đáp án và lời giải từng câu.</p></div>
}

function VolumePourPanel({ content, pouring, narration, tabPrefix }: {
  content: PourContent
  pouring: VolumePourExperiment
  narration: ReturnType<typeof useStaticNarration>
  tabPrefix: string
}) {
  const { snapshot, running, reducedMotion, started } = pouring
  const finished = snapshot.phase === 'done'
  const level = snapshot.completed === 1 ? 'h/3' : snapshot.completed === 2 ? '2h/3' : 'h'

  return (
    <div id={`${tabPrefix}-volume-panel`} className={pourStyles.panel} role="tabpanel" aria-labelledby={`${tabPrefix}-volume-tab`} tabIndex={0}>
      <p className={pourStyles.intro}>So sánh {content.sourceName.toLowerCase()} với {content.receiverName.toLowerCase()}. {content.baseAreaNote} Quan sát ba lần rót để tìm quan hệ thể tích.</p>
      <div className={pourStyles.controls} role="group" aria-label="Điều khiển thí nghiệm rót nước">
        <button type="button" onClick={pouring.start} disabled={finished || (started && !reducedMotion)}>{reducedMotion && started ? 'Lượt tiếp theo' : 'Bắt đầu'}</button>
        <button type="button" onClick={running ? pouring.pause : pouring.resume} disabled={!started || finished || reducedMotion}>{running ? 'Tạm dừng' : 'Tiếp tục'}</button>
        <button type="button" onClick={pouring.reset}>Làm lại</button>
      </div>
      <p className={pourStyles.status} role="status" aria-live="polite"><LessonMathText text={pourStatus(snapshot, content)} /></p>
      <div className={pourStyles.milestones} aria-label="Mức nước sau từng lần rót">
        {([1, 2, 3] as const).map((step) => (
          <div key={step} className={snapshot.completed >= step ? pourStyles.reached : ''}>
            <span>Lần {step}</span><strong><LessonMath text={`${step}/3`} /></strong><small><LessonMathText text={step === 1 ? 'h/3' : step === 2 ? '2h/3' : 'h'} /></small>
          </div>
        ))}
      </div>
      {snapshot.completed > 0 && <div className="cube-volume-reasoning">
        <span><LessonMathText text={`${snapshot.completed} lần rót = ${snapshot.completed}/3 thể tích ${content.receiverShort}.`} /></span>
        <span><LessonMathText text={`Mực nước trong ${content.receiverShort} cao ${level}.`} /></span>
      </div>}
      {finished ? (
        <div className={pourStyles.conclusion}>
          <p>Ba lần rót làm đầy {content.receiverShort}: 3 × {content.sourceVolume} = {content.receiverVolume}, mà {content.receiverVolume} = {content.receiverFormula}.</p>
          <div className="cube-volume-formula">
            <strong><LessonMath text={content.formula} /></strong>
            <FormulaListenButton narration={narration} lessonKey={content.key} formulaId="volume" />
          </div>
        </div>
      ) : <p className={pourStyles.prompt}>Công thức thể tích sẽ hiện sau khi hoàn tất lần rót thứ ba.</p>}
      <p className={pourStyles.note}>Đây là mô phỏng quy đổi thể tích, không thay thế chứng minh hình học.</p>
    </div>
  )
}

function ExamplesPracticeTabs({ examples, completedExampleIds, onCompleteExample, onOpenPractice, practiceReady, practicePending, learnerName, initialTab, onTabChange }: { examples: CoreLesson['examples']; completedExampleIds: string[]; onCompleteExample: (id: string) => void; onOpenPractice: () => void; practiceReady: boolean; practicePending: boolean; learnerName: string | null; initialTab: 'examples' | 'practice'; onTabChange: (tab: 'examples' | 'practice') => void }) {
  return <LessonExamplesPracticeTabs examplesPanel={<LessonExampleReader examples={examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} />} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} learnerName={learnerName} initialTab={initialTab} onTabChange={onTabChange} />
}

function SphereVolumeComparison({ progress }: { progress: number }) {
  const clamped = Math.max(0, Math.min(1, progress))
  const waterHeight = 100 - clamped * (200 / 3)
  return (
    <div className="sphere-volume-comparison" aria-label="Mô phỏng nhấc hình cầu khỏi cốc hình trụ">
      <div className="sphere-volume-vessel">
        <span className="sphere-volume-water" style={{ height: `${waterHeight}%` }} />
        <span className="sphere-volume-ball" style={{ transform: `translateY(${-clamped * 7.2}rem)` }} />
        <i>2R</i>
      </div>
      <div className="sphere-volume-scale" aria-hidden="true">
        <span>Đầy</span>
        <span><LessonMath text="2/3" /></span>
        <span><LessonMath text="1/3" /></span>
      </div>
      <div className="sphere-volume-caption">
        <b><LessonMathText text={clamped >= 0.95 ? 'Còn 1/3 cốc nước' : 'Kéo thanh để nhấc hình cầu'} /></b>
        <small><LessonMathText text="Phần hình cầu chiếm đúng 2/3 thể tích hình trụ ngoại tiếp." /></small>
      </div>
    </div>
  )
}

function FormulaListenButton({ narration, lessonKey, formulaId }: { narration: ReturnType<typeof useStaticNarration>; lessonKey: CoreLesson['key']; formulaId: string }) {
  const entry = getLessonFormulaNarration(lessonKey, formulaId)
  if (!entry) return null
  return <button type="button" className="cube-formula-audio" onClick={() => void narration.playOnDemand(entry.audioSrc)} aria-label={`Nghe công thức ${formulaId === 'lateral-area' ? 'diện tích xung quanh' : formulaId === 'volume' ? 'thể tích' : formulaId}`}><span aria-hidden="true">{narration.playbackState === 'playing' ? '◼' : '▶'}</span>{narration.playbackState === 'loading' ? 'Đang mở...' : 'Nghe công thức'}</button>
}
