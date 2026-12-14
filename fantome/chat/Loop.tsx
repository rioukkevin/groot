/**
 * Human → Need → AI → Dev: lit up to the step a question has reached
 * (asked, understood, the AI shows, the answer is on the page).
 */
export function Loop({ words, phase }: { words: string[]; phase: number }) {
  return (
    <div className="loop" aria-hidden="true">
      {words.map((word, i) => (
        <span key={word} className="loop-step">
          <span data-s={i} data-on={i <= phase ? "" : undefined} data-now={i === phase ? "" : undefined}>
            {word}
          </span>
          {i < words.length - 1 && <i data-s={i} data-on={i < phase ? "" : undefined} />}
        </span>
      ))}
    </div>
  );
}
