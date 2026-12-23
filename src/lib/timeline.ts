import type { Entry, Lane } from '../content/types'

export function monthIndex(ym: string): number {
  const [y, m] = ym.split('-').map(Number)
  return y * 12 + (m - 1)
}

export function currentYm(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatYm(ym: string | null): string {
  if (!ym) return 'present'
  const [y, m] = ym.split('-')
  return `${MONTHS[Number(m) - 1]} ${y}`
}

export function formatDateRange({ start, end, endExpected }: Entry): string {
  let until = formatYm(end)
  if (end && endExpected) {
    const [year, month] = end.split('-').map(Number)
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
    until = `${MONTHS[month - 1]} ${lastDay}, ${year} (expected)`
  }
  return `${formatYm(start)} – ${until}`
}

export function formatDuration(start: string, end: string | null, nowYm: string): string {
  const months = monthIndex(end ?? nowYm) - monthIndex(start) + 1
  const yrs = Math.floor(months / 12)
  const mos = months % 12
  const y = yrs ? `${yrs} yr${yrs > 1 ? 's' : ''}` : ''
  const m = mos ? `${mos} mo${mos > 1 ? 's' : ''}` : ''
  return [y, m].filter(Boolean).join(' ') || '1 mo'
}

// Equal months within each segment. The scale changes at calendar boundaries,
// so adding another role never moves the other roles within a fixed range.
const TRANSITION_YEAR = 2025
const RECENT_YEAR = 2026

export type Scale = {
  minM: number
  endM: number // exclusive right edge (month index)
  tickYears: number[]
}

export function buildScale(entries: Entry[], nowYm: string): Scale {
  const starts = entries.map((e) => monthIndex(e.start))
  const ends = entries.map((e) => monthIndex(e.end ?? nowYm))
  const minM = Math.min(...starts)
  const endM = Math.max(...ends) + 1
  const years = new Set(starts.map((m) => Math.floor(m / 12)))
  years.add(TRANSITION_YEAR).add(RECENT_YEAR).add(Math.floor((endM - 1) / 12))
  const tickYears = [...years]
    .filter((y) => y * 12 >= minM && y * 12 < endM)
    .sort((a, b) => a - b)
  return { minM, endM, tickYears }
}

// Measure from Jan 2025 in units of 1, 6 and 16 per month respectively.
function rawPos(m: number): number {
  const transition = TRANSITION_YEAR * 12
  const recent = RECENT_YEAR * 12
  if (m < transition) return m - transition
  if (m < recent) return (m - transition) * 6
  return (recent - transition) * 6 + (m - recent) * 16
}

export function scalePos(m: number, s: Scale): number {
  const a = rawPos(s.minM)
  const b = rawPos(s.endM)
  if (b === a) return 0
  return ((rawPos(m) - a) / (b - a)) * 100
}

export function scaleTicks(s: Scale) {
  return s.tickYears.map((year) => ({
    label: String(year),
    left: scalePos(year * 12, s),
    scaleChange: year * 12 > s.minM && (year === TRANSITION_YEAR || year === RECENT_YEAR),
  }))
}

// --- Lane layout: axis blocks + connector + info cards ---------------------

export type TimelineEntryLayout = {
  entry: Entry
  blockLeft: number // percent
  blockWidth: number // percent
  blockRow: number // 0 = touching the axis
  center: number // percent; connector anchor
  cardLeft: number // percent
  cardRow: number // 0 = closest to the axis
}

export const CARD_W = 28 // percent of lane width
const MIN_BLOCK_W = 0.8
const BLOCK_ROW_GAP = 0 // blocks may touch end-to-start on one row
const CARD_GAP = 1.5

function placeInRow(rowEnds: number[], start: number, end: number, gap: number): number {
  let row = rowEnds.findIndex((e) => e + gap <= start)
  if (row === -1) {
    row = rowEnds.length
    rowEnds.push(end)
  } else {
    rowEnds[row] = end
  }
  return row
}

// Try to fit every card in ONE row by sliding cards sideways away from their
// desired position (connectors go diagonal instead of cards stacking).
// Forward pass pushes right on collision; backward pass reclaims overflow.
// Returns lefts, or null if a single row physically cannot hold them.
function packSingleRow(desired: number[], cardW: number): number[] | null {
  const lefts: number[] = []
  for (const d of desired) {
    const prevEnd = lefts.length ? lefts[lefts.length - 1] + cardW + CARD_GAP : 0
    lefts.push(Math.max(Math.min(d, 100 - cardW), prevEnd))
  }
  if (lefts[lefts.length - 1] + cardW <= 100) return lefts
  lefts[lefts.length - 1] = 100 - cardW
  for (let i = lefts.length - 2; i >= 0; i--) {
    lefts[i] = Math.min(lefts[i], lefts[i + 1] - cardW - CARD_GAP)
  }
  return lefts[0] >= 0 ? lefts : null
}

export function layoutTimelineLane(
  entries: Entry[],
  lane: Lane,
  s: Scale,
  nowYm: string,
  cardW: number
): TimelineEntryLayout[] {
  const laneEntries = entries
    .filter((e) => e.lane === lane)
    .sort((a, b) => monthIndex(a.start) - monthIndex(b.start))
  const blockEnds: number[] = []

  const partial = laneEntries.map((entry) => {
    const rawLeft = scalePos(monthIndex(entry.start), s)
    const right = scalePos(monthIndex(entry.end ?? nowYm) + 1, s)
    const blockWidth = Math.max(right - rawLeft, MIN_BLOCK_W)
    const blockLeft = Math.min(rawLeft, 100 - blockWidth)
    const blockRow = placeInRow(blockEnds, blockLeft, blockLeft + blockWidth, BLOCK_ROW_GAP)
    const center = blockLeft + blockWidth / 2
    return { entry, blockLeft, blockWidth, blockRow, center }
  })

  const desired = partial.map((p) =>
    Math.min(Math.max(p.center - cardW / 2, 0), 100 - cardW)
  )
  const single = packSingleRow(desired, cardW)
  if (single) {
    return partial.map((p, i) => ({ ...p, cardLeft: single[i], cardRow: 0 }))
  }

  // Stagger the second row above the gaps in the first. Its connectors
  // can then run vertically between cards before turning toward the bars.
  const evenIdx = partial.map((_, i) => i).filter((i) => i % 2 === 0)
  const oddIdx = partial.map((_, i) => i).filter((i) => i % 2 === 1)
  const lefts: number[] = new Array(partial.length)
  for (const idx of [evenIdx, oddIdx]) {
    const targets = idx.map((i) =>
      i % 2 === 1 && i + 1 < partial.length ? (lefts[i - 1] + lefts[i + 1]) / 2 : desired[i]
    )
    const packed = packSingleRow(targets, cardW) ?? targets
    idx.forEach((i, k) => {
      lefts[i] = packed[k]
    })
  }
  return partial.map((p, i) => ({ ...p, cardLeft: lefts[i], cardRow: i % 2 }))
}
