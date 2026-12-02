import { expect, test } from 'vitest'
import { classifyGesture } from '../../src/lib/input/gesture'

test('small and quick is a tap', () => expect(classifyGesture(3, 4, 100)).toBe('tap'))
test('moving 10px or more is a drag', () => expect(classifyGesture(8, 8, 100)).toBe('drag'))
test('holding 300ms or more is a drag', () => expect(classifyGesture(0, 0, 400)).toBe('drag'))
test('negative movement counts too', () => expect(classifyGesture(0, -12, 50)).toBe('drag'))
