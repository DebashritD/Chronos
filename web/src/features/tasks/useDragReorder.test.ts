import { describe, expect, it } from 'vitest'
import { dropIndex, shiftFor } from './useDragReorder'

describe('useDragReorder', () => {
  it('lands where the centre has passed the other rows’ midpoints', () => {
    expect(dropIndex(10, [30, 90, 150])).toBe(0)
    expect(dropIndex(100, [30, 90, 150])).toBe(2)
    expect(dropIndex(200, [30, 90, 150])).toBe(3)
  })

  it('slides the rows between the old and new place to open a gap', () => {
    const down = { id: 'a', from: 0, to: 2, dy: 120, height: 56 }
    expect([0, 1, 2, 3].map((i) => shiftFor(i, down))).toEqual([0, -56, -56, 0])
    const up = { id: 'd', from: 3, to: 1, dy: -120, height: 56 }
    expect([0, 1, 2, 3].map((i) => shiftFor(i, up))).toEqual([0, 56, 56, 0])
    expect(shiftFor(1, null)).toBe(0)
  })
})
