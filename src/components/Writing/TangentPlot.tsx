'use client'

import { useState } from 'react'
import styles from './TangentPlot.module.css'

export default function TangentPlot() {
  const [x, setX] = useState(1)
  const y = x * x
  const slope = 2 * x
  const tangent = (t: number) => y + slope * (t - x)

  return (
    <figure className={styles.plot}>
      <figcaption className={styles.row}>
        <span>y = x²</span>
        <span className={styles.slope}>Slope = {slope.toFixed(1)}</span>
      </figcaption>
      <svg
        viewBox="-174 -202 348 268"
        role="img"
        aria-label={`Tangent to y = x squared at (${x.toFixed(1)}, ${y.toFixed(2)}) with slope ${slope.toFixed(1)}`}
      >
        {/* Equal scales keep the slope accurate, with positive y pointing up. */}
        <g transform="scale(60 -60)" fill="none">
          <path
            stroke="var(--line)"
            strokeWidth=".015"
            d="M-2 -1V3 M-1 -1V3 M1 -1V3 M2 -1V3 M-2.8 1H2.8 M-2.8 2H2.8 M-2.8 3H2.8"
          />
          <path stroke="var(--gray)" strokeWidth=".018" d="M-2.8 0H2.8 M0 -1V3.3" />
          {/* The quadratic Bézier control point is the intersection of the endpoint tangents. */}
          <path stroke="var(--ink)" strokeWidth=".04" d="M-2 4 Q0 -4 2 4" />
          <g stroke="var(--accent)">
            <line x1={x} y1={0} x2={x} y2={y} strokeDasharray=".07 .06" strokeWidth=".025" />
            <line x1={-3} y1={tangent(-3)} x2={3} y2={tangent(3)} strokeWidth=".04" />
          </g>
        </g>
        <g fill="var(--gray)" fontSize="15" stroke="white" strokeWidth="4" paintOrder="stroke">
          {[-2, -1, 1, 2].map((n) => (
            <text key={n} x={n * 60} y={19} textAnchor="middle">{n}</text>
          ))}
          {[1, 2, 3].map((n) => (
            <text key={n} x={-8} y={5 - n * 60} textAnchor="end">{n}</text>
          ))}
          <text x={155} y={-8}>x</text>
          <text x={9} y={-180}>y</text>
        </g>
        <circle cx={60 * x} cy={-60 * y} r={5} fill="var(--accent)" stroke="white" strokeWidth={1.5} />
      </svg>
      <label className={styles.row}>
        <span>x = {x.toFixed(1)}</span>
        <input
          type="range"
          aria-label="Point of tangency"
          aria-valuetext={`x = ${x.toFixed(1)}, slope = ${slope.toFixed(1)}`}
          min={-1.5}
          max={1.5}
          step={0.1}
          value={x}
          onChange={(e) => setX(e.currentTarget.valueAsNumber)}
        />
      </label>
    </figure>
  )
}
