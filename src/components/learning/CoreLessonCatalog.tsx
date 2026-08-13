import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'

const BAND_LABEL: Record<CoreLessonSummary['band'], string> = {
  'grade-7': 'Khối 7',
  'grade-8': 'Khối 8',
  'grade-9': 'Khối 9',
}

export function CoreLessonCatalog({ lessons }: { lessons: CoreLessonSummary[] }) {
  return (
    <main id="main-content" className="lesson-catalog-shell">
      <header className="lesson-catalog-hero">
        <div>
          <p className="lesson-eyebrow">Thư viện lõi · bản chọn lọc</p>
          <h1>Chín bài học đầu tiên cho lõi sản phẩm mới.</h1>
        </div>
        <p>
          Nội dung tốt từ hệ thống cũ được đưa qua một lớp chuyển đổi riêng. Từng bài vẫn cần
          giáo viên duyệt trước khi trở thành nội dung chính thức.
        </p>
      </header>

      <section className="lesson-catalog-grid" aria-label="Danh sách bài học lõi">
        {lessons.map((lesson, index) => (
          <article className="lesson-catalog-card" key={lesson.key}>
            <div className="lesson-card-index">{String(index + 1).padStart(2, '0')}</div>
            <div className="lesson-card-copy">
              <p>{BAND_LABEL[lesson.band]} · {lesson.kind === 'curved' ? 'Mặt cong' : 'Đa diện'}</p>
              <h2>{lesson.title}</h2>
              <span>{lesson.description}</span>
            </div>
            <div className="lesson-card-meta">
              <span>{lesson.exampleCount} ví dụ</span>
              <span>{lesson.hasExperiment ? 'Có thí nghiệm' : 'Không thí nghiệm'}</span>
            </div>
            <a href={`/learn/${lesson.key}`}>Mở bài học</a>
          </article>
        ))}
      </section>
    </main>
  )
}
