import type { CoreLesson } from '@/modules/curriculum/domain/lesson'

const BAND_LABEL: Record<CoreLesson['band'], string> = {
  'grade-7': 'Khối 7',
  'grade-8': 'Khối 8',
  'grade-9': 'Khối 9',
}

function formatMetric(value: number | undefined): string {
  if (value === undefined) return '—'
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)
}

export function CoreLessonWorkspace({ lesson }: { lesson: CoreLesson }) {
  const model = lesson.geometry

  return (
    <main id="main-content" className="lesson-workspace-shell">
      <nav className="lesson-breadcrumb" aria-label="Điều hướng bài học">
        <a href="/dashboard">Tổng quan</a><span>/</span><a href="/learn">Bài học</a><span>/</span><b>{lesson.shortTitle}</b>
      </nav>

      <header className="lesson-workspace-hero">
        <div>
          <p className="lesson-eyebrow">{BAND_LABEL[lesson.band]} · bài học lõi</p>
          <h1>{lesson.title}</h1>
          <p>{lesson.description}</p>
        </div>
        <div className="lesson-hero-actions">
          <a className="lesson-action-primary" href={`/${lesson.key}`}>
            Mở phòng 3D hiện tại <span aria-hidden="true">↗</span>
          </a>
          <span>Viewer cũ đang được giữ như một công cụ có thể thay thế.</span>
        </div>
      </header>

      <section className="lesson-model-strip" aria-label="Tóm tắt mô hình">
        <article><span>Đỉnh</span><strong>{lesson.topology.vertices}</strong></article>
        <article><span>Cạnh / đường</span><strong>{lesson.topology.edges}</strong></article>
        <article><span>Mặt</span><strong>{lesson.topology.faces}</strong></article>
        <article><span>Ví dụ có hướng dẫn</span><strong>{lesson.exampleCount}</strong></article>
      </section>

      <div className="lesson-workspace-grid">
        <article className="lesson-paper lesson-recognition">
          <div className="lesson-section-heading"><p>Bước 01</p><h2>Nhận biết trước khi tính</h2></div>
          <ol>
            {lesson.recognition.map((item) => <li key={item}>{item}</li>)}
          </ol>
        </article>

        <aside className="lesson-paper lesson-measurements">
          <div className="lesson-section-heading"><p>Mô hình mẫu</p><h2>Số đo mặc định</h2></div>
          <dl>
            <div><dt>Thể tích</dt><dd>{formatMetric(model.measurements.volume)}</dd></div>
            <div><dt>Diện tích đáy</dt><dd>{formatMetric(model.measurements.baseArea)}</dd></div>
            <div><dt>Diện tích xung quanh</dt><dd>{formatMetric(model.measurements.lateralArea)}</dd></div>
            <div><dt>Diện tích toàn phần</dt><dd>{formatMetric(model.measurements.surfaceArea)}</dd></div>
          </dl>
          <p>Các số này do geometry engine tính từ mô hình, không phải nhập tay trong giao diện.</p>
        </aside>

        <article className="lesson-paper lesson-objects">
          <div className="lesson-section-heading"><p>Bước 02</p><h2>Gọi đúng tên từng phần</h2></div>
          <div className="lesson-object-groups">
            {lesson.objects.map((group) => (
              <section key={group.label}><h3>{group.label}</h3><ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul></section>
            ))}
          </div>
        </article>

        <article className="lesson-paper lesson-formulas">
          <div className="lesson-section-heading"><p>Bước 03</p><h2>Công thức cần hiểu</h2></div>
          <div className="lesson-formula-list">
            {lesson.formulas.map((formula) => (
              <section key={formula.id}>
                <div><h3>{formula.label}</h3><p>{formula.description}</p></div>
                <strong>{formula.plainText}</strong>
              </section>
            ))}
          </div>
        </article>

        {lesson.experiment && (
          <article className="lesson-paper lesson-experiment">
            <div className="lesson-section-heading"><p>Bước 04</p><h2>Thí nghiệm ảo đã giữ lại</h2></div>
            <p>{lesson.experiment.frames[0]?.narration}</p>
            <strong>{lesson.experiment.finalFormula}</strong>
            <span>{lesson.experiment.frames.length} khung diễn giải đang sẵn sàng cho viewer mới.</span>
          </article>
        )}

        <article className="lesson-paper lesson-examples">
          <div className="lesson-section-heading"><p>Luyện tập</p><h2>Ví dụ có thể tái sử dụng</h2></div>
          <div className="lesson-example-list">
            {lesson.examples.map((example, index) => (
              <section key={example.id}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div><h3>{example.title}</h3><p>{example.prompt}</p></div>
              </section>
            ))}
          </div>
        </article>
      </div>

      <footer className="lesson-source-note">
        <b>Trạng thái nội dung:</b> đã tách khỏi giao diện cũ, cần giáo viên duyệt sư phạm trước khi coi là bản chính thức.
      </footer>
    </main>
  )
}
