export type TopologyStat = {
  label: string
  detail?: string
  value: string | number
}

export type RelationNote = {
  label: string
  text: string
}

export type ObjectGroup = {
  label: string
  items: string[]
}

export function LessonExploreOverview({
  heading,
  definition,
  interactionPrompt,
  stats,
  notes,
  objects = [],
}: {
  heading?: string
  definition: string
  interactionPrompt?: string
  stats: TopologyStat[]
  notes: RelationNote[]
  objects?: ObjectGroup[]
}) {
  return (
    <section className="lesson-explore-overview" aria-label="Tổng quan đặc điểm hình khối">
      <section className="lesson-explore-insight">
        <span>{heading ?? 'QUAN SÁT HÌNH VÀ KHÁM PHÁ CÁC YẾU TỐ'}</span>
        <p>{interactionPrompt ?? 'Hãy kích vào các thành phần của mô hình để quan sát từ nhiều góc độ khác nhau.'}</p>
      </section>

      <p className="lesson-explore-observation-label">NHẬN XÉT</p>
      <dl className="lesson-explore-stats">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt>
              <span>{stat.label}</span>
              {stat.detail && <small>{stat.detail}</small>}
            </dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <p className="lesson-explore-definition">{definition}</p>

      {notes.length > 0 && (
        <section className="lesson-explore-relations">
          <header>
            <span>Mối quan hệ trong hình</span>
            <p>Đối chiếu trực tiếp với mô hình bên cạnh khi xoay hình.</p>
          </header>
          <div>
            {notes.map((note) => (
              <article key={note.label}>
                <h3>{note.label}</h3>
                <p>{note.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {objects.length > 0 && (
        <details className="lesson-explore-source-objects">
          <summary>Danh sách yếu tố theo tài liệu</summary>
          <div>
            {objects.map((group) => (
              <section key={group.label}>
                <h3>{group.label}</h3>
                <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
