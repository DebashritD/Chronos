export type Feedback = { kind: 'ok' | 'error'; text: string } | null

export function FeedbackLine({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  return feedback.kind === 'ok'
    ? <p role="status" className="mt-3 text-sm text-cell-green">{feedback.text}</p>
    : <p role="alert" className="mt-3 text-sm text-cell-red">{feedback.text}</p>
}
