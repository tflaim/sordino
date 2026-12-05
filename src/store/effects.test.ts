import { describe, expect, it } from 'vitest'
import { BADGE_TEXT } from './effects'

describe('badge text', () => {
  it('is empty when not muting, because a space is still a badge and Chrome draws it as a grey dot', () => {
    // d9ab01a: off used to be ' ', which Chrome paints as a grey dot.
    expect(BADGE_TEXT.off).toBe('')
    expect(BADGE_TEXT.muting).toBe(' ')
    expect(BADGE_TEXT.paused).toBe('II')
  })
})
