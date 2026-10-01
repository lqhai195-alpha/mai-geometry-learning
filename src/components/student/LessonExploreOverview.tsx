export function LessonExploreOverview({
  heading,
  definition,
  interactionPrompt,
  summarySlotId,
}: {
  heading?: string
  definition: string
  interactionPrompt?: string
  summarySlotId: string
}) {
  return (
    <section className="lesson-explore-overview" aria-label="Quan sát và khám phá hình khối">
      <h2 className="lesson-explore-heading">
        {heading ?? 'Quan sát hình và khám phá các yếu tố'}
      </h2>
      <section className="lesson-explore-insight">
        <p>{interactionPrompt ?? 'Hãy kích vào các thành phần của mô hình để quan sát từ nhiều góc độ khác nhau.'}</p>
      </section>

      <div id={summarySlotId} className="lesson-explore-summary-slot" aria-label="Bảng chọn các yếu tố hình học" />

      <p className="lesson-explore-observation-label">NHẬN XÉT</p>
      <p className="lesson-explore-definition">{definition}</p>
    </section>
  )
}
