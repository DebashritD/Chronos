import type { HabitTexts } from '../../api/types'

/** First habits to pick from; each Minimum is small enough for a bad day and concrete enough to mark. */
export const STARTERS: HabitTexts[] = [
  { name: 'Workout', minText: '10 min', targetText: '45 min' },
  { name: 'Read', minText: '5 pages', targetText: '20 pages' },
  { name: 'Diet', minText: '1 home-cooked meal', targetText: 'No junk all day' },
  { name: 'Walk', minText: '10 min', targetText: '30 min' },
  { name: 'Meditate', minText: '2 min', targetText: '10 min' },
  { name: 'Sleep', minText: 'In bed by 12', targetText: 'In bed by 11' },
  { name: 'Water', minText: '4 glasses', targetText: '8 glasses' },
  { name: 'Journal', minText: '1 line', targetText: '1 page' },
]
