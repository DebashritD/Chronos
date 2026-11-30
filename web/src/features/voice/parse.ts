import type { Color } from '../../api/types'

export interface VoiceHabit { id: number; name: string }
export interface VoiceTask { id: string; text: string }

export type Heard =
  | { kind: 'habit'; habitId: number; name: string; color: Color }
  | { kind: 'task'; taskId: string; text: string }
  | { kind: 'new'; text: string }
  | { kind: 'unmatched'; text: string }

const MARK_WORDS: Record<Color, string[]> = {
  RED: ['missed', 'miss', 'skip', 'skipped', 'no', 'not', 'didnt', 'failed', 'fail', 'none', 'nope', 'never'],
  YELLOW: ['half', 'some', 'minimum', 'min', 'partly', 'partial', 'partially', 'little', 'bit', 'barely'],
  GREEN: ['done', 'complete', 'completed', 'finished', 'finish', 'full', 'target', 'yes', 'hit', 'ticked', 'tick', 'checked'],
}
const COLOR_OF = new Map(Object.entries(MARK_WORDS).flatMap(([color, words]) => words.map((w) => [w, color as Color])))
const FILLER = new Set(['the', 'a', 'an', 'my', 'i', 'did', 'do', 'have', 'has', 'was', 'is', 'it', 'today', 'for', 'to', 'mark',
  'as', 'with', 'of', 'about', 'on', 'at', 'in', 'just', 'got', 'went', 'so', 'okay', 'ok', 'um', 'uh'])
const SPLIT = /[,.;!?\n]+|\b(?:and|then|also)\b/i
const ADD = /^\s*add\s+(.+?)(?:\s+(?:to|for)\s+(?:today|tasks?|my list))?\s*$/i
/** A match must account for most of what was said in the clause, not just one shared word. */
const MIN_SPOKEN_SHARE = 0.6

function words(text: string): string[] {
  return text.toLowerCase().replace(/[’']/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

function norm(word: string): string {
  return word.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]/gu, '')
}

/**
 * Speech usually arrives without punctuation, so a clause also ends after a run of mark words that follows something
 * else ("read done | meditate half"), and before "add". An "add" clause keeps its mark words ("add buy some eggs").
 */
function clauses(piece: string): string[] {
  const out: string[][] = []
  let current: string[] = []
  let named = false
  const parts = piece.trim().split(/\s+/).filter(Boolean)
  parts.forEach((part, i) => {
    const word = norm(part)
    if (word === 'add' && current.length > 0) {
      out.push(current)
      current = []
      named = false
    }
    current.push(part)
    const adding = norm(current[0]) === 'add'
    if (COLOR_OF.has(word)) {
      if (named && !adding && !COLOR_OF.has(norm(parts[i + 1] ?? ''))) {
        out.push(current)
        current = []
        named = false
      }
    } else if (!FILLER.has(word)) named = true
  })
  if (current.length > 0) out.push(current)
  return out.map((c) => c.join(' '))
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = row
  }
  return prev[b.length]
}

/** Same word, another form of it (call/called, meditate/meditation), or one sound misheard (red/read). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true
  const shorter = Math.min(a.length, b.length)
  if (shorter < 3) return false
  let prefix = 0
  while (prefix < shorter && a[prefix] === b[prefix]) prefix++
  return prefix >= Math.max(3, Math.ceil(shorter * 0.75)) || editDistance(a, b) <= 1
}

interface Match { spoken: number; named: number; used: Set<number> }

function match(clause: string[], name: string): Match | null {
  const nameWords = words(name).filter((w) => !FILLER.has(w))
  const used = new Set<number>()
  for (const word of nameWords) {
    const at = clause.findIndex((w, i) => !used.has(i) && sameWord(w, word))
    if (at >= 0) used.add(at)
  }
  if (used.size === 0) return null
  const rest = clause.filter((w, i) => !used.has(i) && !FILLER.has(w) && !COLOR_OF.has(w)).length
  return { spoken: used.size / (used.size + rest), named: used.size / nameWords.length, used }
}

function better(a: Match, b: Match | null): boolean {
  return b === null || a.spoken > b.spoken || (a.spoken === b.spoken && a.named > b.named)
}

function colorOf(clause: string[], used: Set<number>): Color | null {
  const said = new Set(clause.filter((_, i) => !used.has(i)).map((w) => COLOR_OF.get(w)))
  return said.has('RED') ? 'RED' : said.has('YELLOW') ? 'YELLOW' : said.has('GREEN') ? 'GREEN' : null
}

/**
 * Reads a spoken (or typed) list like "read done, meditate half, buy milk done, add call mum" against today's habits
 * and open tasks. Clauses split on commas, full stops, "and/then/also" and after marks (see clauses). Habits and tasks are matched loosely by name;
 * mark words pick the colour (a negative wins, a habit said alone is on target). The last word on a habit wins.
 */
export function parseSpeech(transcript: string, habits: VoiceHabit[], tasks: VoiceTask[]): Heard[] {
  const heard = new Map<string, Heard>()
  let free = 0
  for (const raw of transcript.split(SPLIT).flatMap((piece) => clauses(piece ?? ''))) {
    const text = raw.trim()
    if (!text) continue
    const add = ADD.exec(text)
    if (add) {
      const title = add[1].trim()
      heard.set(`new-${free++}`, { kind: 'new', text: title.charAt(0).toUpperCase() + title.slice(1) })
      continue
    }
    const clause = words(text)
    if (clause.every((w) => FILLER.has(w) || COLOR_OF.has(w))) continue
    let best: { item: Heard; key: string; m: Match } | null = null
    for (const habit of habits) {
      const m = match(clause, habit.name)
      if (m && m.spoken >= MIN_SPOKEN_SHARE && better(m, best?.m ?? null)) {
        best = { key: `h${habit.id}`, m, item: { kind: 'habit', habitId: habit.id, name: habit.name, color: colorOf(clause, m.used) ?? 'GREEN' } }
      }
    }
    for (const task of tasks) {
      const m = match(clause, task.text)
      if (m && m.spoken >= MIN_SPOKEN_SHARE && better(m, best?.m ?? null)) {
        best = { key: `t${task.id}`, m, item: { kind: 'task', taskId: task.id, text: task.text } }
      }
    }
    if (best === null) heard.set(`u-${free++}`, { kind: 'unmatched', text })
    else if (best.item.kind === 'task' && colorOf(clause, best.m.used) === 'RED') heard.delete(best.key)
    else heard.set(best.key, best.item)
  }
  return [...heard.values()]
}
