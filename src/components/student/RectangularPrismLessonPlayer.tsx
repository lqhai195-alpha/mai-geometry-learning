'use client'

import { useEffect, useReducer, useState } from 'react'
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
import { LessonExamplesPracticeTabs } from './LessonExamplesPracticeTabs'
import { WorkedExampleGeometry } from './WorkedExampleGeometry'
import {
  isStaffLessonViewer,
  lessonViewerRoleLabel,
} from '@/modules/learning/presentation/lessonViewerMode'
import { PracticalProjectPanel } from './practical/PracticalProjectPanel'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function sectionHref(lesson: CoreLesson, section: CubeLessonSection, assignmentId?: string | null, childTab?: 'examples' | 'practice') {
  const stepId = cubeSectionStepIds(section, lesson.steps)[0]
  const query = new URLSearchParams()
  if (stepId) query.set('step', stepId)
  query.set('section', canonicalLessonSectionId(section.id) ?? section.id)
  if (section.id === 'examples-practice' && childTab) query.set('tab', childTab)
  if (assignmentId) query.set('assignment', assignmentId)
  return `/learn/${lesson.key}${query.size ? `?${query.toString()}` : ''}`
}

function lessonSectionInstruction(lesson: CoreLesson, section: CubeLessonSection): string {
  const profile = getInteractiveLessonProfile(lesson.key)
  if (section.id === 'explore') {
    return profile?.exploreInstruction
      ?? `Nhận diện các thành phần của ${lesson.title.toLowerCase()}.`
  }
  if (section.id === 'formula-memory') {
    if (profile?.family === 'pyramid') {
      return 'Phân biệt nửa chu vi đáy p, trung đoạn d và chiều cao h; chú ý đúng đơn vị đo.'
    }
    if (profile?.family === 'cylinder') {
      return 'Phân biệt bán kính R, chu vi đáy 2πR và chiều cao h; chú ý đúng đơn vị đo.'
    }
    if (profile?.family === 'cone') {
      return 'Phân biệt bán kính R, chiều cao h và đường sinh l; chú ý đúng công thức và đơn vị đo.'
    }
    if (profile?.family === 'sphere') {
      return 'Phân biệt mặt cầu với hình cầu, bán kính R với đường kính 2R; chú ý đúng số mũ và đơn vị đo.'
    }
    return 'Phân biệt diện tích xung quanh, diện tích toàn phần và thể tích; chú ý đúng đơn vị đo.'
  }
  if (section.id === 'formula-discovery' && profile?.family === 'sphere') {
    return 'Đi lần lượt qua thí nghiệm diện tích mặt cầu và thí nghiệm thể tích.'
  }
  if (section.id === 'basic-build' || section.id === 'workshop') {
    return 'Đây là phần mở rộng tự chọn, không bắt buộc để hoàn thành bài lý thuyết.'
  }
  return section.instruction.replace('hình lập phương', lesson.title.toLowerCase())
}

function lessonSectionPrompt(lesson: CoreLesson, section: CubeLessonSection): string {
  if (section.id === 'explore') {
    return `Xoay mô hình và nhận biết các thành phần của ${lesson.title.toLowerCase()}.`
  }
  if (section.id === 'formula-discovery') {
    const family = getInteractiveLessonProfile(lesson.key)?.family
    if (family === 'pyramid') {
      return 'Tự hình thành công thức từ các mặt bên và thí nghiệm so sánh với lăng trụ cùng đáy.'
    }
    if (family === 'cylinder') {
      return 'Trải mặt xung quanh thành hình chữ nhật và quan sát các lớp tròn xếp theo chiều cao.'
    }
    if (family === 'cone') {
      return 'Trải mặt xung quanh thành hình quạt và so sánh ba lần đổ hình nón với hình trụ cùng đáy, cùng chiều cao.'
    }
    if (family === 'sphere') {
      return 'So sánh diện tích mặt cầu với hình tròn bán kính 2R và thể tích hình cầu với hình trụ ngoại tiếp.'
    }
    return 'Tự hình thành công thức từ các mặt bên và các lớp cắt song song với đáy.'
  }
  if (section.id === 'formula-memory') {
    return 'Chốt công thức, ý nghĩa của từng đại lượng và cách ghi đúng đơn vị đo.'
  }
  if (section.id === 'basic-build' || section.id === 'workshop') {
    return 'Dựng mô hình bằng bìa, đo các kích thước rồi kiểm chứng công thức.'
  }
  return section.prompt.replace('hình lập phương', lesson.title.toLowerCase())
}

function lessonBandLabel(lesson: CoreLesson): string {
  if (lesson.band === 'grade-8') return 'Toán 8'
  if (lesson.band === 'grade-9') return 'Toán 9'
  return 'Toán 7'
}

export function PolyhedronLessonPlayer({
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
  const profile = getInteractiveLessonProfile(lesson.key)
  if (!profile) throw new Error(`Missing interactive presentation profile for ${lesson.key}.`)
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
  const [activeSectionId, setActiveSectionId] = useState<CubeLessonSectionId>(() => initialSection.id)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [mobileSheetSnap, setMobileSheetSnap] = useState<'peek' | 'reading' | 'full'>(() => (
    initialSection.id === 'explore' ? 'peek' : 'reading'
  ))
  const [completedExampleIds, setCompletedExampleIds] = useState<string[]>([])
  const [formulaMode, setFormulaMode] = useState<'area' | 'volume'>('area')
  const [areaStage, setAreaStage] = useState<'closed' | 'net' | 'strip'>('closed')
  const [experimentProgress, setExperimentProgress] = useState(
    profile.volumeVisualization === 'one-third-comparison'
      ? 1
      : profile.volumeVisualization === 'two-thirds-comparison' ? 0 : 0.15,
  )
  const activeSection = lessonSections.find((section) => section.id === activeSectionId) ?? lessonSections[0]!
  const requiredSections = lessonSections.filter((section) => !section.optional && section.progressDomain !== 'practical')
  const completedRequiredSections = requiredSections.filter((section) => isCubeSectionComplete(section, lesson.steps, state.completedStepIds)).length
  const percent = Math.round((completedRequiredSections / requiredSections.length) * 100)
  const sectionIndex = lessonSections.findIndex((section) => section.id === activeSection.id)
  const sectionCount = lessonSections.length
  const practicalSection = activeSection.progressDomain === 'practical'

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
        const requestedAfterHydration = cubeSectionForStepId(progress.currentStepId, lessonSections, requestedSectionId)
        const nextSection = requestedSectionId && canOpenCubeSection(requestedAfterHydration, lesson.steps, progress.completedStepIds, lessonSections)
          ? requestedAfterHydration
          : cubeSectionForStepId(progress.currentStepId, lessonSections)
        setActiveSectionId(nextSection.id)
        if (requestedSectionId && nextSection.id !== requestedSectionId) {
          window.history.replaceState(null, '', sectionHref(lesson, nextSection, assignmentId))
        }
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [staffPreview, assignmentId, lesson.key, lessonSections, requestedSectionId])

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
    if (section.id === 'examples-practice') {
      if (canPreviewAllSections) { setPracticeOpen(true); return }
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
      window.history.replaceState(null, '', sectionHref(lesson, nextSection, assignmentId))
    } catch (reason) {
      dispatch({ type: 'save-failed', message: reason instanceof Error ? reason.message : 'Chưa lưu được tiến độ.' })
    }
  }

  async function completePracticeSection() {
    const practiceIndex = lessonSections.findIndex((section) => section.id === 'examples-practice')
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
        <div className="student-practice-topbar"><div><span>Phần 4/{sectionCount} · Bài tập</span><h1>{lesson.shortTitle}</h1></div><button type="button" onClick={() => setPracticeOpen(false)}>Quay lại bài học</button></div>
        <PracticePanel shape={profile.key} onClose={() => setPracticeOpen(false)} onAssessmentSubmitted={completePracticeSection} viewerMode={staffPreview} />
      </main>
    )
  }

  const sectionComplete = isCubeSectionComplete(activeSection, lesson.steps, state.completedStepIds)
  const sectionRepeatable = isCubeSectionRepeatable(activeSection)
  const examplesReady = canPreviewAllSections || sectionComplete || activeSection.id !== 'examples-practice' || lesson.examples.every((example) => !example.required || completedExampleIds.includes(example.id))

  return (
    <main id="main-content" className={`student-lesson-shell ${practicalSection ? 'is-practical-project' : ''}`}>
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
      <nav className="student-step-nav" aria-label={`${sectionCount} phần của bài học`}>{lessonSections.map((section, index) => { const complete = isCubeSectionComplete(section, lesson.steps, state.completedStepIds); const active = section.id === activeSection.id; const enabled = canPreviewAllSections || canOpenCubeSection(section, lesson.steps, state.completedStepIds, lessonSections); return <button key={section.id} type="button" className={active ? 'is-active' : complete ? 'is-complete' : section.optional ? 'is-optional' : ''} disabled={!enabled} aria-current={active ? 'step' : undefined} onClick={() => goToSection(section)}><span>{complete ? '✓' : index + 1}</span><b>{section.label}</b>{section.optional && <small>tự chọn</small>}</button> })}</nav>
      <div className={`student-lesson-grid ${practicalSection ? 'is-practical-project' : ''}`}>
        <section className="student-mobile-mission"><div><span>Phần {sectionIndex + 1}/{sectionCount} · {activeSection.label}</span><strong>{activeSection.id === 'explore' ? `Quan sát, xoay và gọi tên các thành phần của ${lesson.title.toLowerCase()}.` : lessonSectionInstruction(lesson, activeSection)}</strong></div><a href="#student-task-sheet">Xem nhiệm vụ</a></section>
        {!practicalSection && <div className="student-lab-column"><CubeGeometryLab lesson={lesson} sectionId={activeSection.id} formulaMode={formulaMode} areaStage={areaStage} experimentProgress={experimentProgress} workshopFolded={false} workshopNetId="cross" /></div>}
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
            {!practicalSection && activeSection.id !== 'explore' && <>
              <div className="student-task-number"><span>Phần {String(sectionIndex + 1).padStart(2, '0')}</span><b>{activeSection.optional ? 'Mở rộng tự chọn' : activeSection.label}</b></div>
            <h2>{activeSection.title}</h2>
              <p className="student-task-prompt">{lessonSectionPrompt(lesson, activeSection)}</p>
              <p className="student-task-instruction">{lessonSectionInstruction(lesson, activeSection)}</p>
            </>}
            {practicalSection
              ? <PracticalProjectPanel lessonKey={lesson.key} sectionId={activeSection.id} assignmentId={assignmentId} viewerMode={staffPreview} />
              : <PolyhedronSectionContent lesson={lesson} sectionId={activeSection.id} formulaMode={formulaMode} onFormulaModeChange={setFormulaMode} areaStage={areaStage} onAreaStageChange={setAreaStage} experimentProgress={experimentProgress} onExperimentProgress={setExperimentProgress} completedExampleIds={completedExampleIds} onCompleteExample={(id) => setCompletedExampleIds((ids) => ids.includes(id) ? ids : [...ids, id])} onOpenPractice={() => void completeSection(activeSection)} practiceReady={examplesReady} practicePending={state.saveState === 'saving'} initialExamplesPracticeTab={requestedExamplesPracticeTab} onExamplesPracticeTabChange={changeExamplesPracticeTab} />}
          </div>

          {activeSection.id !== 'workshop' && activeSection.id !== 'examples-practice' && !practicalSection && (
            <footer className="student-task-footer">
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
    </main>
  )
}

function PolyhedronSectionContent({ lesson, sectionId, formulaMode, onFormulaModeChange, areaStage, onAreaStageChange, experimentProgress, onExperimentProgress, completedExampleIds, onCompleteExample, onOpenPractice, practiceReady, practicePending, initialExamplesPracticeTab, onExamplesPracticeTabChange }: { lesson: CoreLesson; sectionId: CubeLessonSectionId; formulaMode: 'area' | 'volume'; onFormulaModeChange: (value: 'area' | 'volume') => void; areaStage: 'closed' | 'net' | 'strip'; onAreaStageChange: (value: 'closed' | 'net' | 'strip') => void; experimentProgress: number; onExperimentProgress: (value: number) => void; completedExampleIds: string[]; onCompleteExample: (id: string) => void; onOpenPractice: () => void; practiceReady: boolean; practicePending: boolean; initialExamplesPracticeTab: 'examples' | 'practice'; onExamplesPracticeTabChange: (tab: 'examples' | 'practice') => void }) {
  const narration = useStaticNarration()
  const profile = getInteractiveLessonProfile(lesson.key)
  if (!profile) return null

  if (sectionId === 'explore') {
    return (
      <LessonExploreOverview
        heading={`QUAN SÁT HÌNH VÀ KHÁM PHÁ CÁC YẾU TỐ CỦA ${lesson.title.toUpperCase()}`}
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
    const volumeControlLabel = profile.volumeVisualization === 'one-third-comparison'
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
        <p className="cube-formula-intro">Hãy kích chuột vào lần lượt các bước dưới đây để tìm ra công thức tính diện tích xung quanh và thể tích của {lesson.title.toLowerCase()}.</p>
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
          <div id={`${formulaTabPrefix}-area-panel`} className="cube-area-lab" role="tabpanel" aria-labelledby={`${formulaTabPrefix}-area-tab`} tabIndex={0}>
            {profile.supportsAreaUnfolding && (
              <div className="cube-stage-buttons">
                {([['closed', stageLabels[0]], ['net', stageLabels[1]], ['strip', stageLabels[2]]] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={areaStage === value} onClick={() => onAreaStageChange(value)}>{label}</button>
                ))}
              </div>
            )}
            <ol>{profile.areaSteps.map((step, index) => <li key={step}>{index === profile.areaSteps.length - 1 ? <b><span>Bước {index + 1}.</span> {step}</b> : <><span>Bước {index + 1}.</span> {step}</>}</li>)}</ol>
            {lesson.key === 'rectangular_prism' && <div className="rectangular-prism-net-summary" aria-label="Cấu tạo bản khai triển hình hộp chữ nhật">
              <span>2 mặt a × b</span><span>2 mặt a × c</span><span>2 mặt b × c</span>
              <b>Dải bốn mặt bên: dài 2(a + b), rộng c</b>
            </div>}
            <div className="cube-derived-formula">
              <span>{profile.areaReasoning}</span>
              <strong>{profile.areaFormula}</strong>
              <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId={profile.areaFormulaId ?? 'lateral-area'} />
            </div>
          </div>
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
            <p>{profile.volumeDescription}</p>
            <div className="cube-volume-reasoning">
              <span>
                {profile.volumeVisualization === 'one-third-comparison'
                  ? `${pourCount} lần đổ = ${pourCount}/3 thể tích ${comparisonTarget}`
                  : sphereComparison ? `Mực nước: ${sphereWaterThirds}/3 chiều cao cốc` : profile.volumeReasoning[0]}
              </span>
              <span>
                {profile.volumeVisualization === 'one-third-comparison' && pourCount === 3
                  ? `Ba ${comparisonSource} làm đầy một ${comparisonTarget} cùng đáy, cùng chiều cao.`
                  : sphereComparison && experimentProgress >= 0.95 ? 'Hình cầu chiếm 2/3 thể tích hình trụ ngoại tiếp.' : profile.volumeReasoning[1]}
              </span>
            </div>
            <div className="cube-volume-formula">
              <strong>{profile.volumeFormula}</strong>
              <FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId="volume" />
            </div>
          </div>
        )}
      </div>
    )
  }
  if (sectionId === 'formula-memory') return <div className="cube-memory"><div className="student-formula-stack">{lesson.formulas.map((formula, index) => <section key={formula.id} className={index < 2 ? 'is-main' : ''}><span>{formula.label}</span><strong>{formula.plainText}</strong><p>{formula.description}</p><FormulaListenButton narration={narration} lessonKey={lesson.key} formulaId={formula.id} /></section>)}{lesson.key === 'rectangular_prism' && <section className="is-main"><span>Diện tích toàn phần</span><strong>Stp = 2(ab + ac + bc)</strong><p>Bằng diện tích xung quanh cộng diện tích hai mặt đáy: Stp = Sxq + 2ab.</p></section>}</div><div className="cube-unit-note">{profile.memoryNotes.map((note) => <p key={note}>{note}</p>)}</div></div>
  if (sectionId === 'examples-practice') return <ExamplesPracticeTabs lesson={lesson} examples={lesson.examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} initialTab={initialExamplesPracticeTab} onTabChange={onExamplesPracticeTabChange} />
  if (sectionId === 'workshop') return <div className="student-practice-preview"><strong>Thực hành mở rộng</strong><p>{profile.workshopText}</p></div>
  return <div className="student-practice-preview"><strong>10 câu kiến thức · chấm điểm sau khi nộp</strong><p>Mỗi lượt học nhận một bộ câu khác nhau. Sau khi nộp, em xem điểm, đáp án và lời giải từng câu.</p></div>
}

function ExamplesPracticeTabs({ lesson, examples, completedExampleIds, onCompleteExample, onOpenPractice, practiceReady, practicePending, initialTab, onTabChange }: { lesson: CoreLesson; examples: CoreLesson['examples']; completedExampleIds: string[]; onCompleteExample: (id: string) => void; onOpenPractice: () => void; practiceReady: boolean; practicePending: boolean; initialTab: 'examples' | 'practice'; onTabChange: (tab: 'examples' | 'practice') => void }) {
  return <LessonExamplesPracticeTabs examplesPanel={<PrismExampleReader lesson={lesson} examples={examples} completedExampleIds={completedExampleIds} onCompleteExample={onCompleteExample} />} onOpenPractice={onOpenPractice} practiceReady={practiceReady} practicePending={practicePending} initialTab={initialTab} onTabChange={onTabChange} />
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
        <span>2/3</span>
        <span>1/3</span>
      </div>
      <div className="sphere-volume-caption">
        <b>{clamped >= 0.95 ? 'Còn 1/3 cốc nước' : 'Kéo thanh để nhấc hình cầu'}</b>
        <small>Phần hình cầu chiếm đúng 2/3 thể tích hình trụ ngoại tiếp.</small>
      </div>
    </div>
  )
}

function FormulaListenButton({ narration, lessonKey, formulaId }: { narration: ReturnType<typeof useStaticNarration>; lessonKey: CoreLesson['key']; formulaId: string }) {
  const entry = getLessonFormulaNarration(lessonKey, formulaId)
  if (!entry) return null
  return <button type="button" className="cube-formula-audio" onClick={() => void narration.playOnDemand(entry.audioSrc)} aria-label={`Nghe đọc công thức ${formulaId}`}><span aria-hidden="true">{narration.playbackState === 'playing' ? '◼' : '▶'}</span>{narration.playbackState === 'loading' ? 'Đang mở...' : 'Nghe công thức'}</button>
}

function PrismExampleReader({ lesson, examples, completedExampleIds, onCompleteExample }: { lesson: CoreLesson; examples: CoreLesson['examples']; completedExampleIds: string[]; onCompleteExample: (id: string) => void }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const example = examples[activeIndex]
  const [showSolution, setShowSolution] = useState(false)
  if (!example) return null
  return <div className="student-guided-examples"><div className="student-example-pagination" aria-label="Các ví dụ của bài học">{examples.map((item, index) => <button key={item.id} type="button" className={index === activeIndex ? 'is-active' : completedExampleIds.includes(item.id) ? 'is-complete' : ''} aria-label={`Mở ví dụ ${index + 1}: ${item.title}`} aria-current={index === activeIndex ? 'true' : undefined} onClick={() => { setActiveIndex(index); setShowSolution(false) }}>{completedExampleIds.includes(item.id) ? '✓' : index + 1}</button>)}</div><section className={`student-example-card ${completedExampleIds.includes(example.id) ? 'is-complete' : ''}`}><header><span>Ví dụ {String(activeIndex + 1).padStart(2, '0')}</span><b>{completedExampleIds.includes(example.id) ? 'Đã xem' : 'Cốt lõi'}</b></header><h3>{example.title}</h3><p>{example.learningGoal ?? example.description}</p><div className="student-example-question"><small>Tình huống</small><p>{example.prompt}</p>{example.question && <strong>{example.question}</strong>}</div><WorkedExampleGeometry lesson={lesson} example={example} />{example.visualAsset && <figure className="student-example-visual"><img src={example.visualAsset} alt={`Vật thể thực tế minh họa cho ${example.title}`} loading="lazy" /><figcaption>Vật thể thực tế trong tình huống</figcaption></figure>}{showSolution && <div className="student-example-solution"><small>Lời giải từng bước</small><ol>{(example.solutionSteps ?? []).map((step) => <li key={step}>{step}</li>)}</ol>{example.takeaway && <p><b>Điều cần nhớ:</b> {example.takeaway}</p>}</div>}<footer><button type="button" className="is-primary" onClick={() => { setShowSolution(true); onCompleteExample(example.id) }}>{showSolution ? 'Đã xem lời giải' : 'Xem lời giải từng bước'}</button>{showSolution && activeIndex < examples.length - 1 && <button type="button" onClick={() => { setActiveIndex((index) => index + 1); setShowSolution(false) }}>Sang ví dụ tiếp →</button>}</footer></section></div>
}
