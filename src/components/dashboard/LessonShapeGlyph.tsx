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
          <path className="shape-fill shape-fill-soft" d="m39 48 63-18 28 26-63 19Z" />
          <path className="shape-fill" d="m67 75 63-19v61l-63 19Z" />
          <path className="shape-line" d="m39 48 63-18 28 26v61l-63 19-28-25Zm0 0 28 27 63-19M67 75v61" />
          <path className="shape-dash" d="m39 109 63-18 28 26M102 30v61" />
        </>
      )}
      {lessonKey === 'cube' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m42 51 57-21 27 25-57 22Z" />
          <path className="shape-fill" d="m69 77 57-22v57l-57 23Z" />
          <path className="shape-line" d="m42 51 57-21 27 25v57l-57 23-27-25Zm0 0 27 26 57-22M69 77v58" />
          <path className="shape-dash" d="m42 108 27 27M99 30v25M42 51v57" />
          <circle className="shape-node" cx="42" cy="51" r="3" />
          <circle className="shape-node" cx="126" cy="55" r="3" />
          <circle className="shape-node" cx="69" cy="135" r="3" />
        </>
      )}
      {lessonKey === 'triangular_prism' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m35 105 31-63 31 63Z" />
          <path className="shape-fill" d="m97 105 31-30v55l-31 14Z" />
          <path className="shape-line" d="m35 105 31-63 31 63Zm31-63 31-18 31 51v55l-31 14-62-39m62 0 31-30M97 105v39" />
          <path className="shape-dash" d="m35 105 31 20 62 5" />
        </>
      )}
      {lessonKey === 'quadrilateral_prism' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m34 60 47-24 37 19-45 27Z" />
          <path className="shape-fill" d="m73 82 45-27 9 55-45 28Z" />
          <path className="shape-line" d="m34 60 47-24 37 19 9 55-45 28-40-20Zm0 0 39 22 45-27M73 82l9 56" />
          <path className="shape-dash" d="m42 118 46-27 39 19M81 36l7 55" />
        </>
      )}
      {lessonKey === 'triangular_pyramid' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m79 27 48 94-61 17Z" />
          <path className="shape-fill" d="m79 27-45 89 32 22Z" />
          <path className="shape-line" d="m79 27 48 94-61 17-32-22Zm0 0-13 111M34 116l93 5" />
          <path className="shape-dash" d="m79 27 11 84-24 27M90 111l37 10" />
          <circle className="shape-node" cx="79" cy="27" r="3.2" />
        </>
      )}
      {lessonKey === 'square_pyramid' && (
        <>
          <path className="shape-fill shape-fill-soft" d="m80 24 47 93-49 22Z" />
          <path className="shape-fill" d="m80 24-48 92 46 23Z" />
          <path className="shape-line" d="m80 24 47 93-49 22-46-23Zm0 0-2 115M32 116l57-25 38 26" />
          <path className="shape-dash" d="m80 24 9 67M32 116l46 2 49-1" />
          <circle className="shape-node" cx="80" cy="24" r="3.2" />
        </>
      )}
      {lessonKey === 'cylinder' && (
        <>
          <path className="shape-fill" d="M38 54h84v58c0 15-19 27-42 27s-42-12-42-27Z" />
          <ellipse className="shape-fill shape-fill-soft" cx="80" cy="52" rx="42" ry="20" />
          <ellipse className="shape-line" cx="80" cy="52" rx="42" ry="20" />
          <path className="shape-line" d="M38 52v61c0 14 19 26 42 26s42-12 42-26V52" />
          <path className="shape-dash" d="M38 112c0-14 19-25 42-25s42 11 42 25M80 52v87" />
        </>
      )}
      {lessonKey === 'cone' && (
        <>
          <path className="shape-fill" d="m80 24 45 91c-6 16-24 24-45 24s-39-8-45-24Z" />
          <path className="shape-line" d="m80 24 45 91c-6 16-24 24-45 24s-39-8-45-24Zm-45 91c7-13 24-21 45-21s38 8 45 21" />
          <path className="shape-dash" d="M80 24v115m0-45 45 21" />
          <circle className="shape-node" cx="80" cy="24" r="3.2" />
        </>
      )}
      {lessonKey === 'sphere' && (
        <>
          <circle className="shape-fill" cx="80" cy="80" r="55" />
          <circle className="shape-line" cx="80" cy="80" r="55" />
          <ellipse className="shape-line" cx="80" cy="80" rx="55" ry="20" />
          <ellipse className="shape-dash" cx="80" cy="80" rx="23" ry="55" />
          <path className="shape-line" d="M80 25v110" />
          <circle className="shape-node" cx="80" cy="80" r="3.4" />
        </>
      )}
    </svg>
  )
}
