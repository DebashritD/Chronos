/** Row classes for a done habit: a wash of its mark, bleeding to the tab pane's edges on phones and a tile from `md` up. */
export function washRow(color: 'GREEN' | 'YELLOW'): string {
  return `-mx-5 border-b border-paper px-5 md:-mx-3 md:rounded-[6px] md:px-3 ${color === 'GREEN' ? 'bg-wash-green' : 'bg-wash-yellow'}`
}
