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

export function QuestionAssetFigure({ assetSpec }: { assetSpec: AssetSpec }) {
  if (!assetSpec) return null

  if (assetSpec.kind === 'question-image' && typeof assetSpec.src === 'string') {
    const alt = typeof assetSpec.alt === 'string' && assetSpec.alt.trim()
      ? assetSpec.alt
      : 'Hình minh họa cho câu hỏi'
    const caption = typeof assetSpec.caption === 'string' ? assetSpec.caption : null
    return (
      <figure className="question-asset-figure question-asset-figure--image">
        {/* Static, versioned question assets must preserve their original geometry. */}
        <img src={assetSpec.src} alt={alt} loading="lazy" decoding="async" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    )
  }

  if (assetSpec.kind !== 'shape-diagram' || typeof assetSpec.shapeKey !== 'string') return null
  const shapeKey = assetSpec.shapeKey
  return (
    <figure className="question-asset-figure">
      <svg viewBox="0 0 320 220" role="img" aria-label={`Sơ đồ ${shapeKey.replaceAll('_', ' ')}`}>
        {shapeKey === 'cube' && <PrismDiagram cube />}
        {shapeKey === 'rectangular_prism' && <PrismDiagram />}
        {shapeKey === 'triangular_prism' && <PrismDiagram triangular />}
        {shapeKey === 'quadrilateral_prism' && <PrismDiagram />}
        {shapeKey === 'triangular_pyramid' && <PyramidDiagram triangular />}
        {shapeKey === 'square_pyramid' && <PyramidDiagram />}
        {shapeKey === 'cylinder' && <CylinderDiagram />}
        {shapeKey === 'cone' && <ConeDiagram />}
        {shapeKey === 'sphere' && <SphereDiagram />}
      </svg>
      <figcaption>Sơ đồ chuẩn hóa để đọc đỉnh, cạnh và đại lượng.</figcaption>
    </figure>
  )
}
