interface RemediationPromptProps {
  weakTopics: string[]
  onStartRemediation: (topic: string) => void
}

const topicLabels: Record<string, string> = {
  recognition: 'Nhận biết',
  objects: 'Đối tượng',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
  custom: 'Kiến thức tổng hợp',
}

const topicDescriptions: Record<string, string> = {
  recognition: 'mặt, cạnh, đỉnh của hình',
  objects: 'xác định và đếm các thành phần',
  formulas: 'diện tích và thể tích',
  matching: 'ghép ký hiệu với công thức',
  custom: 'ôn lại các câu vận dụng',
}

export function RemediationPrompt({ weakTopics, onStartRemediation }: RemediationPromptProps) {
  if (weakTopics.length === 0) return null

  return (
    <section className="practice-remediation-prompt" aria-labelledby="practice-remediation-title">
      <header>
        <span>Gợi ý luyện tiếp</span>
        <div><h3 id="practice-remediation-title">Luyện phần chưa chắc</h3><p>Chọn một nội dung để mở bộ câu hỏi riêng.</p></div>
      </header>
      <div>
        {weakTopics.map((topic) => (
          <button key={topic} type="button" onClick={() => onStartRemediation(topic)}>
            <span><b>{topicLabels[topic] || topic}</b><small>{topicDescriptions[topic] || 'Ôn tập kiến thức này'}</small></span>
            <i aria-hidden="true">→</i>
          </button>
        ))}
      </div>
    </section>
  )
}
