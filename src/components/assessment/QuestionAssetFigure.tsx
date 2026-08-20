type AssetSpec = Record<string, unknown> | null | undefined

const STROKE = '#31577f'
const ACCENT = '#0f9f87'
const MUTED = '#9fb4c8'

function Label({ x, y, children }: { x: number; y: number; children: string }) {
  return <text x={x} y={y} fill="#17324d" fontSize="13" fontWeight="700">{children}</text>
}

function PrismDiagram({ triangular = false, cube = false }: { triangular?: boolean; cube?: boolean }) {
  if (triangular) return <>
    <path d="M72 170 L150 170 L106 92 Z M155 132 L233 132 L189 54 Z M72 170 L155 132 M150 170 L233 132 M106 92 L189 54" fill="none" stroke={STROKE} strokeWidth="3" strokeLinejoin="round" />
    <path d="M106 92 L189 54" stroke={ACCENT} strokeWidth="4" />
    <Label x={58} y={187}>A</Label><Label x={150} y={188}>B</Label><Label x={96} y={88}>C</Label>
    <Label x={148} y={128}>A′</Label><Label x={235} y={139}>B′</Label><Label x={190} y={48}>C′</Label>
  </>
  return <>
    <path d="M55 86 L166 86 L166 180 L55 180 Z M120 45 L231 45 L231 139 L120 139 Z M55 86 L120 45 M166 86 L231 45 M166 180 L231 139 M55 180 L120 139" fill="none" stroke={STROKE} strokeWidth="3" strokeLinejoin="round" />
    <path d="M55 86 L166 86 L231 45" fill="none" stroke={ACCENT} strokeWidth="4" />
    <Label x={42} y={82}>A</Label><Label x={166} y={82}>B</Label><Label x={170} y={196}>C</Label><Label x={42} y={197}>D</Label>
    <Label x={107} y={39}>A′</Label><Label x={233} y={41}>B′</Label><Label x={236} y={151}>C′</Label><Label x={107} y={153}>D′</Label>
    {cube && <text x="137" y="118" fill={ACCENT} fontSize="13" fontWeight="800">a</text>}
  </>
}

function QuadrilateralPrismDiagram() {
  return <>
    <path d="M54 91 L151 91 L177 178 L78 178 Z M120 47 L217 47 L245 134 L145 134 Z M54 91 L120 47 M151 91 L217 47 M177 178 L245 134 M78 178 L145 134" fill="none" stroke={STROKE} strokeWidth="3" strokeLinejoin="round" />
    <path d="M54 91 L151 91 L217 47" fill="none" stroke={ACCENT} strokeWidth="4" />
    <Label x={41} y={87}>A</Label><Label x={151} y={86}>B</Label><Label x={181} y={194}>C</Label><Label x={64} y={195}>D</Label>
    <Label x={107} y={41}>A′</Label><Label x={220} y={43}>B′</Label><Label x={248} y={144}>C′</Label><Label x={132} y={146}>D′</Label>
  </>
}

function PyramidDiagram({ triangular = false }: { triangular?: boolean }) {
  if (triangular) return <>
    <path d="M160 35 L65 172 L245 172 Z M160 35 L160 116 M65 172 L160 116 L245 172" fill="none" stroke={STROKE} strokeWidth="3" strokeLinejoin="round" />
    <path d="M160 35 L160 116" stroke={ACCENT} strokeWidth="4" strokeDasharray="7 5" />
    <Label x={164} y={31}>S</Label><Label x={50} y={187}>A</Label><Label x={247} y={187}>B</Label><Label x={162} y={128}>C</Label>
  </>
  return <>
    <path d="M160 28 L62 150 L157 190 L254 145 L160 105 Z M160 28 L157 190 M160 28 L254 145 M160 28 L62 150" fill="none" stroke={STROKE} strokeWidth="3" strokeLinejoin="round" />
    <path d="M160 28 L160 105" stroke={ACCENT} strokeWidth="4" strokeDasharray="7 5" />
    <Label x={165} y={27}>S</Label><Label x={48} y={154}>A</Label><Label x={150} y={207}>B</Label><Label x={258} y={149}>C</Label><Label x={162} y={102}>D</Label>
  </>
}

function CylinderDiagram() {
  return <>
    <ellipse cx="160" cy="52" rx="72" ry="25" fill="#e9f5f2" stroke={STROKE} strokeWidth="3" />
    <path d="M88 52 V166 C88 181 120 193 160 193 C200 193 232 181 232 166 V52" fill="none" stroke={STROKE} strokeWidth="3" />
    <ellipse cx="160" cy="166" rx="72" ry="27" fill="#f7fbff" stroke={STROKE} strokeWidth="3" />
    <path d="M160 52 V166 M160 52 H224" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 5" />
    <Label x={148} y={47}>O′</Label><Label x={148} y={180}>O</Label><Label x={217} y={46}>R</Label><Label x={166} y={112}>h</Label>
  </>
}

function ConeDiagram() {
  return <>
    <ellipse cx="160" cy="170" rx="82" ry="29" fill="#f7fbff" stroke={STROKE} strokeWidth="3" />
    <path d="M160 28 L78 170 M160 28 L242 170" fill="none" stroke={STROKE} strokeWidth="3" />
    <path d="M160 28 V170 M160 170 H242" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 5" />
    <Label x={166} y={28}>S</Label><Label x={148} y={184}>O</Label><Label x={224} y={166}>R</Label><Label x={166} y={105}>h</Label><Label x={207} y={91}>l</Label>
  </>
}

function SphereDiagram() {
  return <>
    <circle cx="160" cy="112" r="78" fill="#eef7ff" stroke={STROKE} strokeWidth="3" />
    <ellipse cx="160" cy="112" rx="78" ry="27" fill="none" stroke={MUTED} strokeWidth="2" strokeDasharray="6 5" />
    <path d="M160 112 L218 68" stroke={ACCENT} strokeWidth="4" />
    <circle cx="160" cy="112" r="4" fill={STROKE} />
    <Label x={148} y={130}>O</Label><Label x={191} y={82}>R</Label>
  </>
}

function NetDiagram({ shapeKey }: { shapeKey: string }) {
  if (shapeKey === 'cube') {
    return <>
      {[0, 1, 2, 3].map((index) => <rect key={index} x={48 + index * 55} y="82" width="52" height="52" rx="3" fill={index === 1 ? '#dff5ef' : '#f7fbff'} stroke={STROKE} strokeWidth="2.5" />)}
      <rect x="103" y="27" width="52" height="52" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <rect x="103" y="137" width="52" height="52" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
    </>
  }
  if (shapeKey === 'rectangular_prism') {
    return <>
      <rect x="34" y="82" width="62" height="58" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <rect x="96" y="82" width="48" height="58" rx="3" fill="#dff5ef" stroke={STROKE} strokeWidth="2.5" />
      <rect x="144" y="82" width="62" height="58" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <rect x="206" y="82" width="48" height="58" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <rect x="34" y="34" width="62" height="48" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <rect x="34" y="140" width="62" height="48" rx="3" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
    </>
  }
  if (shapeKey === 'quadrilateral_prism') {
    return <>
      {[0, 1, 2, 3].map((index) => <rect key={index} x={42 + index * 58} y="82" width="56" height="60" rx="3" fill={index === 2 ? '#dff5ef' : '#f7fbff'} stroke={STROKE} strokeWidth="2.5" />)}
      <path d="M100 82 L110 31 L145 31 L156 82 Z M100 142 L110 193 L145 193 L156 142 Z" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" strokeLinejoin="round" />
    </>
  }
  if (shapeKey === 'square_pyramid') {
    return <>
      <rect x="126" y="84" width="68" height="68" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" />
      <path d="M126 84 L160 25 L194 84 Z M194 84 L255 118 L194 152 Z M126 152 L160 207 L194 152 Z M126 84 L66 118 L126 152 Z" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" strokeLinejoin="round" />
    </>
  }
  if (shapeKey === 'triangular_pyramid') {
    return <>
      <path d="M160 92 L112 168 L208 168 Z" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M160 92 L111 25 L112 168 Z M160 92 L209 25 L208 168 Z M112 168 L160 211 L208 168 Z" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" strokeLinejoin="round" />
    </>
  }
  if (shapeKey === 'cylinder') {
    return <><rect x="90" y="67" width="140" height="92" rx="3" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" /><circle cx="55" cy="113" r="31" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" /><circle cx="265" cy="113" r="31" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" /></>
  }
  if (shapeKey === 'cone') {
    return <><path d="M63 176 A128 128 0 0 1 238 42 L160 112 Z" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" /><circle cx="248" cy="170" r="31" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" /></>
  }
  if (shapeKey === 'triangular_prism') {
    return <><rect x="76" y="75" width="55" height="86" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" /><rect x="131" y="75" width="55" height="86" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" /><rect x="186" y="75" width="55" height="86" fill="#f7fbff" stroke={STROKE} strokeWidth="2.5" /><path d="M76 75 L103 27 L131 75 Z M186 161 L214 209 L241 161 Z" fill="#e9f5f2" stroke={STROKE} strokeWidth="2.5" /></>
  }
  return <><circle cx="160" cy="110" r="76" fill="#eef7ff" stroke={STROKE} strokeWidth="2.5" /><path d="M92 110 C120 78 200 78 228 110 C200 142 120 142 92 110 Z" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeDasharray="7 5" /></>
}

function ShapeDiagram({ shapeKey }: { shapeKey: string }) {
  return <>
    {shapeKey === 'cube' && <PrismDiagram cube />}
    {shapeKey === 'rectangular_prism' && <PrismDiagram />}
    {shapeKey === 'triangular_prism' && <PrismDiagram triangular />}
    {shapeKey === 'quadrilateral_prism' && <QuadrilateralPrismDiagram />}
    {shapeKey === 'triangular_pyramid' && <PyramidDiagram triangular />}
    {shapeKey === 'square_pyramid' && <PyramidDiagram />}
    {shapeKey === 'cylinder' && <CylinderDiagram />}
    {shapeKey === 'cone' && <ConeDiagram />}
    {shapeKey === 'sphere' && <SphereDiagram />}
  </>
}

function SectionOverlay({ shapeKey }: { shapeKey: string }) {
  if (shapeKey === 'triangular_prism') return <path d="M91 140 L139 140 L178 102 L130 102 Z" fill="#f5a524" fillOpacity=".2" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
  if (shapeKey === 'triangular_pyramid') return <path d="M111 106 L209 106 L160 151 Z" fill="#f5a524" fillOpacity=".2" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
  if (shapeKey === 'square_pyramid') return <path d="M111 116 L160 92 L209 114 L159 139 Z" fill="#f5a524" fillOpacity=".2" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
  if (shapeKey === 'cylinder' || shapeKey === 'sphere') return <ellipse cx="160" cy="112" rx={shapeKey === 'sphere' ? 62 : 70} ry="23" fill="#f5a524" fillOpacity=".18" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
  if (shapeKey === 'cone') return <path d="M160 48 L105 155 L215 155 Z" fill="#f5a524" fillOpacity=".18" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
  return <path d="M78 120 L177 120 L225 88 L126 88 Z" fill="#f5a524" fillOpacity=".18" stroke={ACCENT} strokeWidth="3" strokeDasharray="8 5" />
}

function HighlightOverlay({ shapeKey, variant }: { shapeKey: string; variant: number }) {
  if (variant === 0) {
    const points: Record<string, [number, number]> = {
      cube: [55, 86], rectangular_prism: [55, 86], triangular_prism: [106, 92], quadrilateral_prism: [54, 91],
      triangular_pyramid: [160, 35], square_pyramid: [160, 28], cylinder: [160, 52], cone: [160, 28], sphere: [160, 112],
    }
    const [cx, cy] = points[shapeKey] ?? [160, 112]
    return <circle cx={cx} cy={cy} r="8" fill="#f5a524" stroke="#fff" strokeWidth="3" />
  }
  if (shapeKey === 'triangular_prism') return <path d={variant === 1 ? 'M106 92 L189 54' : 'M72 170 L150 170'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'quadrilateral_prism') return <path d={variant === 1 ? 'M54 91 L217 47' : 'M78 178 L177 178'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'triangular_pyramid') return <path d={variant === 1 ? 'M160 35 L160 116' : 'M65 172 L245 172'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'square_pyramid') return <path d={variant === 1 ? 'M160 28 L160 105' : 'M62 150 L157 190'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'cylinder') return <path d={variant === 1 ? 'M160 52 L160 166' : 'M160 52 L224 52'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'cone') return <path d={variant === 1 ? 'M160 28 L160 170' : 'M160 28 L242 170'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  if (shapeKey === 'sphere') return <path d={variant === 1 ? 'M160 112 L218 68' : 'M82 112 L238 112'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
  return <path d={variant === 1 ? 'M55 86 L231 139' : 'M55 180 L166 180'} stroke="#f5a524" strokeWidth="5" strokeLinecap="round" />
}

function GeometryScene({ assetSpec }: { assetSpec: Record<string, unknown> }) {
  const shapeKey = String(assetSpec.shapeKey)
  const scene = typeof assetSpec.scene === 'string' ? assetSpec.scene : 'scene-01'
  const sceneIndex = Number(scene.match(/\d+/)?.[0] ?? 1)
  const showNet = shapeKey !== 'sphere' && sceneIndex % 8 === 0
  const showSection = !showNet && sceneIndex % 4 === 0
  const highlight = sceneIndex % 3
  return <svg viewBox="0 0 320 220" role="img" aria-label={`Sơ đồ ${shapeKey.replaceAll('_', ' ')}, biến thể ${sceneIndex}`}>
    {showNet ? <NetDiagram shapeKey={shapeKey} /> : <ShapeDiagram shapeKey={shapeKey} />}
    {showSection ? <SectionOverlay shapeKey={shapeKey} /> : !showNet && <HighlightOverlay shapeKey={shapeKey} variant={highlight} />}
  </svg>
}

export function QuestionAssetFigure({ assetSpec }: { assetSpec: AssetSpec }) {
  if (!assetSpec) return null

  if (assetSpec.kind === 'question-image' && typeof assetSpec.src === 'string') {
    const alt = typeof assetSpec.alt === 'string' && assetSpec.alt.trim()
      ? assetSpec.alt
      : 'Hình minh họa cho câu hỏi'
    const caption = typeof assetSpec.caption === 'string' ? assetSpec.caption : null
    return (
      <figure className="question-asset-figure question-asset-figure--image" tabIndex={0}>
        {/* Static, versioned question assets must preserve their original geometry. */}
        <img src={assetSpec.src} alt={alt} loading="lazy" decoding="async" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    )
  }

  if (assetSpec.kind === 'option-image-grid' && Array.isArray(assetSpec.items)) {
    const items = assetSpec.items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    return (
      <figure className="question-asset-figure question-asset-figure--grid">
        <div>
          {items.map((item, index) => typeof item.src === 'string' ? (
            <div key={`${item.src}-${index}`} tabIndex={0}>
              <img src={item.src} alt={typeof item.alt === 'string' ? item.alt : `Hình ${index + 1}`} loading="lazy" decoding="async" />
              <b>{typeof item.label === 'string' ? item.label : String.fromCharCode(65 + index)}</b>
            </div>
          ) : null)}
        </div>
        <figcaption>Chạm hoặc dùng phím Tab vào từng hình để phóng to khi cần.</figcaption>
      </figure>
    )
  }

  if (assetSpec.kind === 'geometry-svg' && typeof assetSpec.shapeKey === 'string') {
    return (
      <figure className="question-asset-figure question-asset-figure--geometry" tabIndex={0}>
        <GeometryScene assetSpec={assetSpec} />
        <figcaption>{typeof assetSpec.caption === 'string' ? assetSpec.caption : 'Sơ đồ hình học được dựng chính xác bằng SVG.'}</figcaption>
      </figure>
    )
  }

  if (assetSpec.kind !== 'shape-diagram' || typeof assetSpec.shapeKey !== 'string') return null
  const shapeKey = assetSpec.shapeKey
  return (
    <figure className="question-asset-figure">
      <svg viewBox="0 0 320 220" role="img" aria-label={`Sơ đồ ${shapeKey.replaceAll('_', ' ')}`}>
        <ShapeDiagram shapeKey={shapeKey} />
      </svg>
      <figcaption>Sơ đồ chuẩn hóa để đọc đỉnh, cạnh và đại lượng.</figcaption>
    </figure>
  )
}
