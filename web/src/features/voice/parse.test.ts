import { describe, expect, it } from 'vitest'
import { parseSpeech } from './parse'

const habits = [
  { id: 1, name: 'Read' },
  { id: 2, name: 'Meditate' },
  { id: 3, name: 'Morning walk' },
]
const tasks = [
  { id: 'a', text: 'Buy milk' },
  { id: 'b', text: 'Call the plumber about the kitchen tap' },
]

describe('parseSpeech', () => {
  it('marks several habits in one go with their mark words', () => {
    expect(parseSpeech('read done, meditate half and morning walk skipped', habits, tasks)).toEqual([
      { kind: 'habit', habitId: 1, name: 'Read', color: 'GREEN' },
      { kind: 'habit', habitId: 2, name: 'Meditate', color: 'YELLOW' },
      { kind: 'habit', habitId: 3, name: 'Morning walk', color: 'RED' },
    ])
  })

  it('takes the mark word before or after the name, and a habit said alone is on target', () => {
    expect(parseSpeech('minimum read. Meditate', habits, tasks)).toEqual([
      { kind: 'habit', habitId: 1, name: 'Read', color: 'YELLOW' },
      { kind: 'habit', habitId: 2, name: 'Meditate', color: 'GREEN' },
    ])
  })

  it('lets a negative win over "done"', () => {
    expect(parseSpeech("didn't read", habits, tasks)[0]).toMatchObject({ habitId: 1, color: 'RED' })
    expect(parseSpeech('meditate not done', habits, tasks)[0]).toMatchObject({ habitId: 2, color: 'RED' })
  })

  it('matches loosely: misheard words, plurals and part of a long task', () => {
    expect(parseSpeech('meditation done', habits, tasks)[0]).toMatchObject({ kind: 'habit', habitId: 2 })
    expect(parseSpeech('called the plumber', habits, tasks)[0]).toEqual({ kind: 'task', taskId: 'b', text: 'Call the plumber about the kitchen tap' })
    expect(parseSpeech('milk done', habits, tasks)[0]).toEqual({ kind: 'task', taskId: 'a', text: 'Buy milk' })
    expect(parseSpeech('red done', habits, tasks)[0]).toMatchObject({ kind: 'habit', habitId: 1 })
  })

  it('reads a mark word that is part of a name as the name', () => {
    const withNo = [...habits, { id: 4, name: 'No sugar' }]
    expect(parseSpeech('no sugar done', withNo, tasks)).toEqual([{ kind: 'habit', habitId: 4, name: 'No sugar', color: 'GREEN' }])
  })

  it('leaves a task alone when told it was not done', () => {
    expect(parseSpeech("didn't buy milk", habits, tasks)).toEqual([])
  })

  it('adds a new task with "add", keeping what was said', () => {
    expect(parseSpeech('add pick up dry cleaning', habits, tasks)).toEqual([{ kind: 'new', text: 'Pick up dry cleaning' }])
  })

  it('keeps what it could not match', () => {
    expect(parseSpeech('read done, walk the dog', habits, tasks)).toEqual([
      { kind: 'habit', habitId: 1, name: 'Read', color: 'GREEN' },
      { kind: 'unmatched', text: 'walk the dog' },
    ])
  })

  it('splits speech without punctuation after each mark, and before "add"', () => {
    expect(parseSpeech('read done meditate not done buy milk done add call mum', habits, tasks)).toEqual([
      { kind: 'habit', habitId: 1, name: 'Read', color: 'GREEN' },
      { kind: 'habit', habitId: 2, name: 'Meditate', color: 'RED' },
      { kind: 'task', taskId: 'a', text: 'Buy milk' },
      { kind: 'new', text: 'Call mum' },
    ])
    expect(parseSpeech('add buy some eggs', habits, tasks)).toEqual([{ kind: 'new', text: 'Buy some eggs' }])
  })

  it('keeps the last word on a habit said twice, and ignores empty clauses', () => {
    expect(parseSpeech('read done,, and read half', habits, tasks)).toEqual([
      { kind: 'habit', habitId: 1, name: 'Read', color: 'YELLOW' },
    ])
    expect(parseSpeech('  ', habits, tasks)).toEqual([])
  })
})
