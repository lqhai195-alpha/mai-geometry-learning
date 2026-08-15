'use client'

import { useMemo, useState } from 'react'
import {
  buildCubeNetSvg,
  CUBE_NETS,
  type CubeNetId,
} from '@/modules/learning/presentation/cubeNetTemplate'

export function CubeWorkshop({
  folded,
  onFoldedChange,
  netId,
  onNetIdChange,
}: {
  folded: boolean
  onFoldedChange: (value: boolean) => void
  netId: CubeNetId
  onNetIdChange: (value: CubeNetId) => void
}) {
  const [edgeMm, setEdgeMm] = useState(40)
  const [prediction, setPrediction] = useState<string | null>(null)
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const net = CUBE_NETS.find((item) => item.id === netId) ?? CUBE_NETS[0]!
  const bounds = useMemo(() => ({
    width: Math.max(...net.cells.map(([x]) => x)) + 1,
    height: Math.max(...net.cells.map(([, y]) => y)) + 1,
  }), [net])

  function downloadTemplate() {
    const svg = buildCubeNetSvg(netId, edgeMm)
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `mau-hinh-lap-phuong-${netId}-${edgeMm}mm.svg`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="cube-workshop">
      <section className="cube-workshop-net">
        <header><span>01</span><b>Chọn hình khai triển</b></header>
        <div className="cube-net-options">
          {CUBE_NETS.map((item) => (
            <button key={item.id} type="button" aria-pressed={netId === item.id} onClick={() => { onNetIdChange(item.id); onFoldedChange(false) }}>
              {item.label}
            </button>
          ))}
        </div>
        <svg
          className="cube-net-preview"
          viewBox={`-0.2 -0.2 ${bounds.width + 0.4} ${bounds.height + 0.4}`}
          role="img"
          aria-label={`Hình khai triển ${net.label} gồm sáu mặt vuông`}
        >
          {net.cells.map(([x, y], index) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
          ))}
        </svg>
      </section>

      <section className="cube-workshop-predict">
        <header><span>02</span><b>Dự đoán rồi gấp thử</b></header>
        <p>Em nghĩ hình khai triển này có gấp thành hình lập phương được không?</p>
        <div>
          <button type="button" aria-pressed={prediction === 'yes'} onClick={() => setPrediction('yes')}>Có</button>
          <button type="button" aria-pressed={prediction === 'no'} onClick={() => setPrediction('no')}>Không</button>
          <button type="button" className="is-primary" onClick={() => onFoldedChange(!folded)}>
            {folded ? 'Mở lại thành 2D' : 'Gấp thử thành 3D'}
          </button>
        </div>
        {prediction && <small>Tất cả mẫu trong xưởng đều là hình khai triển hợp lệ. Hãy nhìn mô hình bên trái để kiểm chứng.</small>}
      </section>

      <section className="cube-workshop-print">
        <header><span>03</span><b>Tạo mẫu in</b></header>
        <label>
          <span>Độ dài cạnh</span>
          <div><input type="number" min="20" max="80" value={edgeMm} onChange={(event) => setEdgeMm(Number(event.target.value))} /><b>mm</b></div>
        </label>
        <button type="button" onClick={downloadTemplate}>Tải mẫu SVG để in</button>
        <small>Mẫu có nét liền để cắt, nét đứt để gấp và tai dán.</small>
      </section>

      <section className="cube-workshop-checklist">
        <header><span>04</span><b>Kiểm tra sản phẩm</b></header>
        {[
          'Sáu mặt đều là hình vuông bằng nhau',
          'Các nếp gấp thẳng và trùng cạnh',
          'Các tai dán nằm phía trong khối',
          'Khối đứng vững, không hở mặt',
        ].map((item) => (
          <label key={item}>
            <input type="checkbox" checked={checks[item] ?? false} onChange={(event) => setChecks((current) => ({ ...current, [item]: event.target.checked }))} />
            <span>{item}</span>
          </label>
        ))}
      </section>
    </div>
  )
}
