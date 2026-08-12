/**
 * RemediationPrompt - Shows weak topics and "Rèn luyện" button after practice
 */

import { useState } from 'react'

interface RemediationPromptProps {
  weakTopics: string[] // ['recognition', 'formulas', etc.]
  shapeKey: string
  onStartRemediation: (topic: string) => void
}

const topicLabels: Record<string, string> = {
  recognition: 'Nhận biết',
  objects: 'Đối tượng',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
}

const topicDescriptions: Record<string, string> = {
  recognition: 'mặt, cạnh, đỉnh của hình',
  objects: 'xác định và đếm các thành phần',
  formulas: 'diện tích và thể tích',
  matching: 'ghép ký hiệu với công thức',
}

export function RemediationPrompt({ weakTopics, shapeKey, onStartRemediation }: RemediationPromptProps) {
  const [expanded, setExpanded] = useState(true)

  if (weakTopics.length === 0) return null

  return (
    <div className="mt-4 rounded-lg border-2 border-amber-400 bg-amber-50 p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="flex items-center gap-2 text-base font-semibold text-amber-900">
            <span className="text-xl">💡</span>
            Cần rèn luyện thêm
          </h3>
          {expanded && (
            <p className="mt-1 text-sm text-amber-800">
              Bạn cần ôn tập thêm về các phần kiến thức sau:
            </p>
          )}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-amber-600 hover:text-amber-800"
          aria-label={expanded ? 'Thu gọn' : 'Mở rộng'}
        >
          {expanded ? '▼' : '▲'}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2">
          {weakTopics.map((topic) => (
            <div
              key={topic}
              className="flex items-center justify-between rounded-md border border-amber-300 bg-white p-3"
            >
              <div className="flex-1">
                <p className="font-medium text-amber-900">
                  {topicLabels[topic] || topic}
                </p>
                <p className="text-xs text-amber-700">
                  {topicDescriptions[topic] || 'Ôn tập kiến thức này'}
                </p>
              </div>
              <button
                onClick={() => onStartRemediation(topic)}
                className="ml-3 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 active:bg-amber-700"
              >
                Rèn luyện
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
