import { beforeEach, describe, expect, test } from 'vitest'
import { computeSpeed, ScrollEngine } from '../../src/lib/scroll/engine'

describe('computeSpeed', () => {
  test('distance over duration', () => expect(computeSpeed(2100, 210, 0)).toBe(10))
  test('speed adjust is a percentage', () => expect(computeSpeed(2100, 210, 50)).toBe(15))
  test('zero or negative distance → 0', () => {
    expect(computeSpeed(0, 210, 0)).toBe(0)
    expect(computeSpeed(-5, 210, 0)).toBe(0)
  })
  test('zero or invalid duration → 0', () => {
    expect(computeSpeed(100, 0, 0)).toBe(0)
    expect(computeSpeed(100, NaN, 0)).toBe(0)
  })
})

describe('ScrollEngine', () => {
  let t = 0
  let engine: ScrollEngine
  let changes = 0
  const advance = (ms: number) => {
    t += ms
    engine.tick()
  }

  beforeEach(() => {
    t = 0
    changes = 0
    engine = new ScrollEngine(() => t)
    engine.onChange = () => changes++
    engine.setDistance(1000)
    engine.setTiming(100, 0)
  })

  test('starts paused at 0', () => {
    expect(engine.playing).toBe(false)
    expect(engine.offset).toBe(0)
    expect(engine.progress).toBe(0)
  })

  test('advances by real elapsed time while playing', () => {
    engine.play()
    advance(10_000)
    expect(engine.offset).toBeCloseTo(100)
    expect(engine.progress).toBeCloseTo(0.1)
  })

  test('irregular frame times add up', () => {
    engine.play()
    advance(16)
    advance(50)
    advance(9934)
    expect(engine.offset).toBeCloseTo(100)
  })

  test('does not move while paused', () => {
    engine.play()
    advance(10_000)
    engine.pause()
    advance(10_000)
    expect(engine.offset).toBeCloseTo(100)
  })

  test('time spent paused is not counted after resuming', () => {
    engine.play()
    advance(10_000)
    engine.pause()
    t += 50_000
    engine.play()
    advance(10_000)
    expect(engine.offset).toBeCloseTo(200)
  })

  test('setDistance keeps the progress fraction', () => {
    engine.play()
    advance(10_000)
    engine.setDistance(2000)
    expect(engine.offset).toBeCloseTo(200)
    expect(engine.progress).toBeCloseTo(0.1)
  })

  test('stops at the end and notifies once', () => {
    engine.play()
    changes = 0
    advance(150_000)
    expect(engine.offset).toBe(1000)
    expect(engine.playing).toBe(false)
    expect(changes).toBe(1)
    advance(1000)
    expect(changes).toBe(1)
  })

  test('drag clamps to the start', () => {
    engine.dragBy(-5000)
    expect(engine.offset).toBe(0)
  })

  test('drag past the end clamps and does not notify again', () => {
    engine.play()
    advance(200_000)
    changes = 0
    engine.dragBy(99_999)
    expect(engine.offset).toBe(1000)
    expect(changes).toBe(0)
  })

  test('drag while playing continues from the new offset at the same speed', () => {
    engine.play()
    advance(10_000)
    engine.dragBy(300)
    advance(10_000)
    expect(engine.offset).toBeCloseTo(500)
    expect(engine.playing).toBe(true)
  })

  test('drag to the end while playing stops playback', () => {
    engine.play()
    changes = 0
    engine.dragBy(5000)
    advance(16)
    expect(engine.playing).toBe(false)
    expect(changes).toBe(1)
  })

  test('zero distance cannot play and shows full progress', () => {
    engine.setDistance(0)
    engine.play()
    expect(engine.playing).toBe(false)
    expect(engine.progress).toBe(1)
  })

  test('play at the end does nothing', () => {
    engine.dragBy(1000)
    engine.play()
    expect(engine.playing).toBe(false)
  })

  test('toggle flips play state and notifies', () => {
    engine.toggle()
    expect(engine.playing).toBe(true)
    engine.toggle()
    expect(engine.playing).toBe(false)
    expect(changes).toBe(2)
  })

  test('reset returns to start, paused', () => {
    engine.play()
    advance(10_000)
    engine.reset()
    expect(engine.offset).toBe(0)
    expect(engine.playing).toBe(false)
  })

  test('setTiming changes speed from now on', () => {
    engine.play()
    advance(10_000)
    engine.setTiming(100, 100)
    advance(10_000)
    expect(engine.offset).toBeCloseTo(300)
  })

  test('seek jumps to a progress fraction, clamped, without changing play state', () => {
    engine.seek(0.4)
    expect(engine.offset).toBeCloseTo(400)
    expect(engine.playing).toBe(false)
    engine.seek(2)
    expect(engine.offset).toBe(1000)
    engine.seek(-1)
    expect(engine.offset).toBe(0)
  })

  describe('pause stops ({pause})', () => {
    test('stops exactly at a stop and notifies', () => {
      engine.setStops([300])
      engine.play()
      changes = 0
      advance(50_000) // would reach 500
      expect(engine.offset).toBe(300)
      expect(engine.playing).toBe(false)
      expect(changes).toBe(1)
    })

    test('the next play goes past the stop it is sitting on', () => {
      engine.setStops([300])
      engine.play()
      advance(50_000)
      engine.play()
      advance(10_000)
      expect(engine.offset).toBe(400)
      expect(engine.playing).toBe(true)
    })

    test('several stops are hit one by one', () => {
      engine.setStops([600, 200])
      engine.play()
      advance(100_000)
      expect(engine.offset).toBe(200)
      engine.play()
      advance(100_000)
      expect(engine.offset).toBe(600)
    })

    test('a stop behind the current position is ignored', () => {
      engine.seek(0.5)
      engine.setStops([300])
      engine.play()
      advance(10_000)
      expect(engine.offset).toBe(600)
    })

    test('dragging past a stop does not trigger it', () => {
      engine.setStops([300])
      engine.dragBy(400)
      engine.play()
      advance(10_000)
      expect(engine.offset).toBe(500)
    })
  })
})
