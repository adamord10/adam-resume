import { expect, test } from 'vitest'
import { entries } from '../content/entries'
import { halverson } from '../content/entries/halverson'
import { openai } from '../content/entries/openai'
import type { Entry } from '../content/types'
import {
  buildScale,
  CARD_W,
  formatDateRange,
  formatDuration,
  formatYm,
  layoutTimelineLane,
  monthIndex,
  scalePos,
  scaleTicks,
} from './timeline'

const entry = (over: Partial<Entry>): Entry => ({
  slug: 'x',
  org: 'X',
  role: 'R',
  start: '2020-01',
  end: '2020-12',
  lane: 'work',
  summary: 's',
  story: [],
  ...over,
})

test('monthIndex converts YYYY-MM to a month count', () => {
  expect(monthIndex('2020-01')).toBe(2020 * 12)
  expect(monthIndex('2020-12')).toBe(2020 * 12 + 11)
})

test('scalePos maps the range ends to 0 and 100', () => {
  const s = buildScale([entry({ start: '2020-01', end: '2020-12' })], '2026-08')
  expect(scalePos(monthIndex('2020-01'), s)).toBe(0)
  expect(scalePos(monthIndex('2020-12') + 1, s)).toBe(100)
})

test('additional roles do not distort the calendar within a segment', () => {
  const items = [
    entry({ slug: 'a', start: '2020-01', end: '2020-12' }),
    entry({ slug: 'b', start: '2021-01', end: '2021-12' }),
    entry({ slug: 'c', start: '2021-01', end: '2021-12' }),
  ]
  const s = buildScale(items, '2026-08')
  expect(scalePos(monthIndex('2021-01'), s)).toBeCloseTo(50)
})

test('the scale expands in 2025 and 2026 and stays uniform through April 2027', () => {
  const s = buildScale(entries, '2026-12')
  const pos = (ym: string) => scalePos(monthIndex(ym), s)
  const ticks = scaleTicks(s)
  expect(ticks.map((t) => t.label)).toEqual(['2020', '2023', '2025', '2026', '2027'])
  expect(ticks.filter((t) => t.scaleChange).map((t) => t.label)).toEqual(['2025', '2026'])
  for (const tick of ticks) expect(tick.left).toBe(pos(`${tick.label}-01`))
  expect(pos('2025-01')).toBeLessThan(20)
  expect(pos('2026-01') - pos('2025-01')).toBeGreaterThan(15)
  expect(100 - pos('2026-01')).toBeGreaterThan(60)
  expect(pos('2026-05') - pos('2026-01')).toBeCloseTo(100 - pos('2027-01'))
  for (let m = s.minM; m < s.endM; m++) {
    expect(scalePos(m + 1, s)).toBeGreaterThan(scalePos(m, s))
  }
})

test('inclusive end months distinguish planned and completed roles', () => {
  const now = '2026-12'
  expect(formatDateRange(halverson)).toBe('Sep 2025 – Dec 2026')
  expect(formatDateRange(openai)).toBe('Sep 2026 – Apr 30, 2027 (expected)')
  expect(formatDuration(openai.start, openai.end, now)).toBe('8 mos')
  expect(buildScale(entries, now).endM).toBe(monthIndex('2027-05'))
  expect(formatDateRange(entry({ end: null }))).toBe('Jan 2020 – present')
})

test('both lanes align to month boundaries and leave room for cards and connectors', () => {
  const now = '2026-12'
  const s = buildScale(entries, now)
  for (const lane of ['work', 'impact'] as const) {
    const layout = layoutTimelineLane(entries, lane, s, now, CARD_W)
    for (const [i, a] of layout.entries()) {
      expect(a.blockLeft).toBeCloseTo(scalePos(monthIndex(a.entry.start), s))
      expect(a.blockLeft + a.blockWidth).toBeCloseTo(scalePos(monthIndex(a.entry.end ?? now) + 1, s))
      expect(a.cardLeft).toBeGreaterThanOrEqual(0)
      expect(a.cardLeft + CARD_W).toBeLessThanOrEqual(100)
      for (const b of layout.slice(i + 1)) {
        expect(a.cardLeft).toBeLessThan(b.cardLeft)
        if (a.cardRow === b.cardRow) expect(a.cardLeft + CARD_W).toBeLessThan(b.cardLeft)
        if (a.blockRow === b.blockRow) expect(a.blockLeft + a.blockWidth).toBeLessThanOrEqual(b.blockLeft)
      }
      if (a.cardRow > 0) {
        const x = a.cardLeft + CARD_W / 2
        for (const b of layout.filter((b) => b.cardRow === 0)) {
          expect(x < b.cardLeft || x > b.cardLeft + CARD_W).toBe(true)
        }
      }
    }
  }
})

test('scaleTicks skips labels for pass-through years', () => {
  const items = [
    entry({ slug: 'long', start: '2020-01', end: '2022-12' }),
    entry({ slug: 'next', start: '2023-01', end: '2023-12' }),
  ]
  const s = buildScale(items, '2026-08')
  expect(scaleTicks(s).map((t) => t.label)).toEqual(['2020', '2023'])
})

test('overlapping entries stack block rows but cards slide sideways in one row', () => {
  const a = entry({ slug: 'a', start: '2026-01', end: '2026-05' })
  const b = entry({ slug: 'b', start: '2026-04', end: '2026-05' })
  const s = buildScale([a, b], '2026-08')
  const laid = layoutTimelineLane([a, b], 'work', s, '2026-08', 40)
  const bySlug = Object.fromEntries(laid.map((l) => [l.entry.slug, l]))
  expect(bySlug.a.blockRow).toBe(0)
  expect(bySlug.b.blockRow).toBe(1)
  // cards fit side by side instead of stacking
  expect(bySlug.a.cardRow).toBe(0)
  expect(bySlug.b.cardRow).toBe(0)
  expect(bySlug.b.cardLeft - bySlug.a.cardLeft).toBeGreaterThanOrEqual(40)
})

test('cards stack once, and only when a single row cannot fit them', () => {
  const items = [
    entry({ slug: 'a', start: '2026-01', end: '2026-05' }),
    entry({ slug: 'b', start: '2026-02', end: '2026-05' }),
    entry({ slug: 'c', start: '2026-03', end: '2026-05' }),
  ]
  const s = buildScale(items, '2026-08')
  const laid = layoutTimelineLane(items, 'work', s, '2026-08', 40)
  const rows = laid.map((l) => l.cardRow)
  expect(Math.max(...rows)).toBe(1)
  expect(Math.min(...rows)).toBe(0)
})

test('non-overlapping cards share row 0', () => {
  const a = entry({ slug: 'a', start: '2020-01', end: '2020-12' })
  const b = entry({ slug: 'b', start: '2024-01', end: '2024-12' })
  const s = buildScale([a, b], '2026-08')
  const laid = layoutTimelineLane([a, b], 'work', s, '2026-08', 24)
  expect(laid.every((l) => l.cardRow === 0)).toBe(true)
})

test('blocks and cards clamp inside the container', () => {
  const old = entry({ slug: 'o', start: '2020-01', end: '2020-06' })
  const fresh = entry({ slug: 'a', start: '2026-08', end: null })
  const s = buildScale([old, fresh], '2026-08')
  const laid = layoutTimelineLane([old, fresh], 'work', s, '2026-08', 24)
  const f = laid.find((l) => l.entry.slug === 'a')!
  expect(f.blockLeft + f.blockWidth).toBeLessThanOrEqual(100)
  expect(f.cardLeft).toBeGreaterThanOrEqual(0)
  expect(f.cardLeft + 24).toBeLessThanOrEqual(100)
})

test('layoutTimelineLane only lays out the requested lane', () => {
  const items = [entry({ slug: 'w', lane: 'work' }), entry({ slug: 'i', lane: 'impact' })]
  const s = buildScale(items, '2026-08')
  const laid = layoutTimelineLane(items, 'impact', s, '2026-08', 24)
  expect(laid.map((l) => l.entry.slug)).toEqual(['i'])
})

test('formatYm renders human dates and present', () => {
  expect(formatYm('2023-06')).toBe('Jun 2023')
  expect(formatYm(null)).toBe('present')
})

test('formatDuration renders LinkedIn-style month/year spans', () => {
  expect(formatDuration('2026-06', '2026-08', '2026-08')).toBe('3 mos')
  expect(formatDuration('2026-04', '2026-05', '2026-08')).toBe('2 mos')
  expect(formatDuration('2023-01', '2024-12', '2026-08')).toBe('2 yrs')
  expect(formatDuration('2025-01', '2025-12', '2026-08')).toBe('1 yr')
  expect(formatDuration('2023-01', null, '2024-03')).toBe('1 yr 3 mos')
  expect(formatDuration('2026-08', '2026-08', '2026-08')).toBe('1 mo')
})
