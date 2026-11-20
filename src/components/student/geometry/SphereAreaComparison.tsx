export function SphereAreaComparison() {
  return (
    <figure className="sphere-area-comparison">
      <svg viewBox="0 0 640 390" role="img" aria-labelledby="sphere-area-title sphere-area-description">
        <title id="sphere-area-title">Mặt cầu bán kính R và hình tròn bán kính 2R</title>
        <desc id="sphere-area-description">Hình tròn có bán kính và đường kính gấp đôi mặt cầu. Đường xích đạo khuất của mặt cầu được vẽ nét đứt.</desc>
        <defs>
          <radialGradient id="sphere-area-ball-fill" cx="34%" cy="27%" r="74%">
            <stop offset="0%" stopColor="#ffd2a9" />
            <stop offset="45%" stopColor="#f28a69" />
            <stop offset="100%" stopColor="#d95e47" />
          </radialGradient>
          <linearGradient id="sphere-area-disc-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f58c6c" />
            <stop offset="100%" stopColor="#e66d53" />
          </linearGradient>
        </defs>

        <circle cx="150" cy="177" r="64" fill="url(#sphere-area-ball-fill)" stroke="#823d32" strokeWidth="3" />
        <path d="M86 177 C86 156 214 156 214 177" fill="none" stroke="#823d32" strokeWidth="2" strokeDasharray="7 5" />
        <path d="M86 177 C86 198 214 198 214 177" fill="none" stroke="#823d32" strokeWidth="2.5" />
        <line x1="150" y1="177" x2="214" y2="177" stroke="#65362f" strokeWidth="2.5" />
        <circle cx="150" cy="177" r="4" fill="#65362f" />
        <text x="176" y="165" className="sphere-area-radius">R</text>

        <circle cx="415" cy="177" r="128" fill="url(#sphere-area-disc-fill)" stroke="#823d32" strokeWidth="3" />
        <line x1="287" y1="177" x2="415" y2="177" stroke="#65362f" strokeWidth="2" strokeDasharray="7 5" />
        <line x1="415" y1="177" x2="543" y2="177" stroke="#65362f" strokeWidth="2.5" />
        <circle cx="415" cy="177" r="4" fill="#65362f" />
        <text x="462" y="164" className="sphere-area-radius">2R</text>

        <text x="150" y="330" textAnchor="middle" className="sphere-area-shape-label">MẶT CẦU</text>
        <text x="415" y="330" textAnchor="middle" className="sphere-area-shape-label">HÌNH TRÒN</text>
      </svg>
      <figcaption>So sánh diện tích khi lớp sơn có cùng độ dày.</figcaption>
    </figure>
  )
}
