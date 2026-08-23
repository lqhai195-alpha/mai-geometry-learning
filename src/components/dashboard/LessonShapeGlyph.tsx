import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'

export function LessonShapeGlyph({ lessonKey }: { lessonKey: CoreLessonKey }) {
  return (
    <svg
      className={`learning-shape-glyph learning-shape-${lessonKey.replaceAll('_', '-')}`}
      viewBox="0 0 160 160"
      aria-hidden="true"
    >
      {lessonKey === 'rectangular_prism' && (
        <>
          <path className="shape-fill shape-fill-soft" d="M31 48 103 29l29 25-72 24Z" />
          <path className="shape-fill" d="M60 76 132 54v63l-72 23Z" />
          <path className="shape-line" d="M31 48 103 29l29 25v63l-72 23M31 48l29 28 72-22M60 76v64M31 48v63M31 111l29 29" />
          <path className="shape-dash" d="M103 29v63M31 111l72-19 29 25" />
        </>
      )}
      {lessonKey === 'cube' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m42 51 57-21 27 25-57 22Z" />
          <path className="shape-fill" d="m69 77 57-22v57l-57 23Z" />
          <path className="shape-line" d="m42 51 57-21 27 25v57l-57 23M42 51v57M42 51l27 26 57-22M69 77v58M42 109l27 26" />
          <path className="shape-dash" d="M99 30v58M42 109l57-21 27 24" />
          <circle className="shape-node" cx="42" cy="51" r="3" />
          <circle className="shape-node" cx="126" cy="55" r="3" />
          <circle className="shape-node" cx="69" cy="135" r="3" />
        </>
      )}
      {lessonKey === 'triangular_prism' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m35 108 30-62 31 62Z" />
          <path className="shape-fill" d="m65 46 31-18 31 62-31 18Z" />
          <path className="shape-line" d="m35 108 30-62 31 62Zm30-62 31-18 31 62-31 18M96 108l31-18" />
          <path className="shape-dash" d="M35 108 66 90M66 90l30-62M66 90h61" />
        </>
      )}
      {lessonKey === 'quadrilateral_prism' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m34 60 48-25 37 20-47 27Z" />
          <path className="shape-fill" d="m72 82 47-27v61l-47 27Z" />
          <path className="shape-line" d="m34 60 48-25 37 20v61l-47 27M34 60l38 22 47-27M72 82v61M34 60v61M34 121l38 22" />
          <path className="shape-dash" d="M82 35v61M34 121l48-25 37 20" />
        </>
      )}
      {lessonKey === 'triangular_pyramid' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m80 25-46 91 34 24Z" />
          <path className="shape-fill" d="m80 25 47 95-59 20Z" />
          <path className="shape-line" d="M80 25 34 116l34 24 59-20L80 25M80 25l-12 115M34 116l34 24" />
          <path className="shape-dash" d="M34 116 127 120" />
          <circle className="shape-node" cx="80" cy="25" r="3.2" />
        </>
      )}
      {lessonKey === 'square_pyramid' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m80 24 47 92-49 27Z" />
          <path className="shape-fill" d="m80 24-48 92 46 27Z" />
          <path className="shape-line" d="M80 24 32 116l46 27 49-27L80 24M78 143 80 24" />
          <path className="shape-dash" d="M80 24 78 91M32 116l46-25 49 25" />
          <circle className="shape-node" cx="80" cy="24" r="3.2" />
        </>
      )}
      {lessonKey === 'cylinder' && (
        <>
          <path className="shape-fill" d="M38 52h84v60c0 15-19 27-42 27s-42-12-42-27Z" />
          <path className="shape-fill shape-fill-soft" d="M38 52c0-11 19-20 42-20s42 9 42 20-19 20-42 20-42-9-42-20Z" />
          <path className="shape-line" d="M38 52v60c0 15 19 27 42 27s42-12 42-27V52M38 52c0-11 19-20 42-20s42 9 42 20M38 52c0 11 19 20 42 20s42-9 42-20" />
          <path className="shape-dash" d="M38 112c0-14 19-25 42-25s42 11 42 25" />
        </>
      )}
      {lessonKey === 'cone' && (
        <>
          <path className="shape-fill" d="m80 24 45 91c-6 16-24 24-45 24s-39-8-45-24Z" />
          <path className="shape-line" d="M80 24 35 115M80 24l45 91M35 115c6 16 24 24 45 24s39-8 45-24M80 24v91" />
          <path className="shape-dash" d="M35 115c6-13 24-21 45-21s39 8 45 21" />
          <circle className="shape-node" cx="80" cy="24" r="3.2" />
        </>
      )}
      {lessonKey === 'sphere' && (
        <>
          <circle className="shape-fill" cx="80" cy="80" r="55" />
          <circle className="shape-line" cx="80" cy="80" r="55" />
          <path className="shape-line" d="M25 80c0 11 25 20 55 20s55-9 55-20M80 25c30 15 30 95 0 110" />
          <path className="shape-dash" d="M25 80c0-11 25-20 55-20s55 9 55 20M80 25c-30 15-30 95 0 110" />
          <circle className="shape-node" cx="80" cy="80" r="3.4" />
        </>
      )}
    </svg>
  )
}
