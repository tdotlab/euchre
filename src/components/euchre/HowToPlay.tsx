import { useEffect, useRef } from "react";
import { SUIT_GLYPH } from "@/lib/euchre/types";

interface Props {
  onClose: () => void;
}

const chapters = [
  {
    title: "The table",
    body: "Four players form two teams, with partners sitting across. First team to 10 points takes the table.",
  },
  {
    title: "The deck",
    body: "Twenty-four cards: 9, 10, J, Q, K, A in each suit. Everyone gets five; four remain in the kitty and the top card is turned up.",
  },
  {
    title: "Calling trump",
    body: "Starting left of the dealer, order up the upcard suit or pass. If all pass, name any other suit. On that second round, the dealer must choose.",
  },
  {
    title: "Playing the hand",
    body: "Follow the led suit if you can. Highest trump wins; otherwise highest card of the suit led wins. The trick winner leads next.",
  },
  {
    title: "Scoring",
    body: "Makers win 3 or 4 tricks for 1 point, or all 5 for 2. Going alone and sweeping earns 4. If makers take fewer than 3, they are euchred and defenders score 2.",
  },
  {
    title: "Going alone",
    body: "When you call trump, you may sit your partner out. Save it for a hand with serious teeth: both bowers and some help is the usual invitation.",
  },
];

export function HowToPlay({ onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="tutorial-dialog" role="dialog" aria-modal="true" aria-labelledby="howTitle">
      <button className="tutorial-scrim" type="button" aria-label="Close rules" onClick={onClose} />
      <section className="tutorial-panel">
        <div className="tutorial-topline">
          <span className="eyebrow">POCKET FIELD GUIDE / EUCHRE</span>
          <button ref={closeButton} type="button" className="button button-ghost button-small" onClick={onClose}>
            Close <span aria-hidden="true">×</span>
          </button>
        </div>
        <h2 id="howTitle">Five tricks.<br /><em>One peculiar jack.</em></h2>
        <p className="lede tutorial-deck">
          Euchre is brief, social, and mildly treacherous. The odd part is trump; once that clicks, the rest behaves like a compact trick-taking game.
        </p>

        <div className="bower-study" aria-label="Bower example when hearts are trump">
          <div className="study-label">
            <span className="eyebrow">IF HEARTS ARE TRUMP</span>
            <strong>The jacks change rank.</strong>
          </div>
          <div className="study-cards" aria-hidden="true">
            <div className="study-card red"><span>J</span><b>{SUIT_GLYPH.hearts}</b><small>RIGHT / 1st</small></div>
            <div className="study-card red"><span>J</span><b>{SUIT_GLYPH.diamonds}</b><small>LEFT / 2nd</small></div>
            <div className="study-arrow">then</div>
            <div className="study-card red compact"><span>A</span><b>{SUIT_GLYPH.hearts}</b></div>
          </div>
          <p>The jack of trump is the right bower. The jack of the same color is the left bower—and counts as trump, not its printed suit.</p>
        </div>

        <div className="how-grid">
          {chapters.map((chapter, index) => (
            <article key={chapter.title}>
              <span className="chapter-number">{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{chapter.title}</h3><p>{chapter.body}</p></div>
            </article>
          ))}
        </div>
        <div className="tutorial-actions">
          <span className="eyebrow">THAT IS ENOUGH TO START</span>
          <button type="button" className="button button-primary" onClick={onClose}>Take a seat <span aria-hidden="true">→</span></button>
        </div>
      </section>
    </div>
  );
}
