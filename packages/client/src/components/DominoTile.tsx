import React from 'react'

export interface DominoTileProps {
  left: number                           // valor 0-6 (mitad superior/izquierda)
  right: number                          // valor 0-6 (mitad inferior/derecha)
  orientation?: 'vertical' | 'horizontal'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  isSelected?: boolean
  isPlayable?: boolean
  isHidden?: boolean
  onClick?: () => void
  className?: string
}

// Posiciones normalizadas (0-1) para cada valor del dominó
const PIP_PATTERNS: [number, number][][] = [
  [],                                                                         // 0
  [[0.5, 0.5]],                                                               // 1
  [[0.28, 0.28], [0.72, 0.72]],                                               // 2
  [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],                                  // 3
  [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],                  // 4
  [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],     // 5
  [[0.28, 0.22], [0.72, 0.22], [0.28, 0.5], [0.72, 0.5], [0.28, 0.78], [0.72, 0.78]], // 6
]

const BASE_SIZES = {
  xs: { w: 22, h: 40 },
  sm: { w: 30, h: 54 },
  md: { w: 42, h: 76 },
  lg: { w: 56, h: 100 },
}

const DominoTile: React.FC<DominoTileProps> = ({
  left,
  right,
  orientation = 'vertical',
  size = 'md',
  isSelected = false,
  isPlayable = true,
  isHidden = false,
  onClick,
  className = '',
}) => {
  const base = BASE_SIZES[size]
  const isHoriz = orientation === 'horizontal'

  // En horizontal, intercambia ancho y alto
  const W = isHoriz ? base.h : base.w
  const H = isHoriz ? base.w : base.h

  const pipR = Math.max(1.5, base.w * 0.09)
  const cornerR = 4
  const stroke = isSelected ? 2.5 : 1.5

  // Genera posiciones de puntos para una media baldosa
  const buildPips = (value: number, ox: number, oy: number, aw: number, ah: number) => {
    const pattern = PIP_PATTERNS[Math.min(Math.max(value, 0), 6)] ?? []
    return pattern.map(([px, py], i) => ({
      key: i,
      cx: ox + px * aw,
      cy: oy + py * ah,
    }))
  }

  let leftPips: { key: number; cx: number; cy: number }[] = []
  let rightPips: { key: number; cx: number; cy: number }[] = []

  if (!isHidden) {
    if (!isHoriz) {
      leftPips = buildPips(left, 0, 0, W, H / 2)
      rightPips = buildPips(right, 0, H / 2, W, H / 2)
    } else {
      leftPips = buildPips(left, 0, 0, W / 2, H)
      rightPips = buildPips(right, W / 2, 0, W / 2, H)
    }
  }

  const tileBg = isHidden ? '#2d3748' : '#f5f0e8'
  const borderColor = isSelected
    ? '#fbbf24'
    : isPlayable && !isHidden
    ? '#9ca3af'
    : '#4b5563'
  const pipFill = '#1a202c'
  const divFill = isHidden ? '#4b5563' : '#c4b897'

  const interactive = !!(isPlayable && onClick)

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      onClick={interactive ? onClick : undefined}
      className={[
        'select-none transition-all duration-150',
        interactive ? 'cursor-pointer' : 'cursor-default',
        isSelected ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.7)] -translate-y-3' : '',
        interactive && !isSelected ? 'hover:-translate-y-2 hover:drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]' : '',
        !isPlayable && !isHidden ? 'opacity-30' : '',
        className,
      ].join(' ')}
      style={{ overflow: 'visible' }}
    >
      {/* Sombra exterior */}
      <rect
        x={stroke / 2 + 1}
        y={stroke / 2 + 2}
        width={W - stroke - 2}
        height={H - stroke - 2}
        fill="rgba(0,0,0,0.35)"
        rx={cornerR + 1}
        ry={cornerR + 1}
      />

      {/* Cuerpo de la ficha */}
      <rect
        x={stroke / 2}
        y={stroke / 2}
        width={W - stroke}
        height={H - stroke}
        fill={tileBg}
        stroke={borderColor}
        strokeWidth={stroke}
        rx={cornerR}
        ry={cornerR}
      />

      {/* Línea divisoria */}
      {!isHoriz ? (
        <line
          x1={5}
          y1={H / 2}
          x2={W - 5}
          y2={H / 2}
          stroke={divFill}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      ) : (
        <line
          x1={W / 2}
          y1={5}
          x2={W / 2}
          y2={H - 5}
          stroke={divFill}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}

      {/* Puntos izquierda/superior */}
      {leftPips.map((p) => (
        <circle key={`l-${p.key}`} cx={p.cx} cy={p.cy} r={pipR} fill={pipFill} />
      ))}

      {/* Puntos derecha/inferior */}
      {rightPips.map((p) => (
        <circle key={`r-${p.key}`} cx={p.cx} cy={p.cy} r={pipR} fill={pipFill} />
      ))}

      {/* Patrón ficha oculta */}
      {isHidden && (
        <>
          <rect
            x={7}
            y={7}
            width={W - 14}
            height={H - 14}
            fill="none"
            stroke="#4b5563"
            strokeWidth="1"
            strokeDasharray="3 2"
            rx={cornerR - 2}
          />
          <text
            x={W / 2}
            y={H / 2 + 1}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={size === 'xs' ? 7 : size === 'sm' ? 9 : size === 'md' ? 12 : 15}
            fill="#6b7280"
            fontWeight="bold"
          >?</text>
        </>
      )}

      {/* Indicador de selección */}
      {isSelected && (
        <rect
          x={2}
          y={2}
          width={W - 4}
          height={H - 4}
          fill="none"
          stroke="#fbbf24"
          strokeWidth="2"
          rx={cornerR - 1}
          opacity="0.6"
        />
      )}
    </svg>
  )
}

export default DominoTile
