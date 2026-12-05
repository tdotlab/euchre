import { SUIT_COLOR, SUIT_GLYPH, type Card, type Suit } from "@/lib/euchre/types";
import { isLeftBower, isRightBower } from "@/lib/euchre/rules";

type Size = "sm" | "md" | "lg";

interface Props {
  card?: Card | null;
  facedown?: boolean;
  size?: Size;
  legal?: boolean;
  dimmed?: boolean;
  trump?: Suit | null;
  onClick?: () => void;
  title?: string;
}

export function PlayingCard({
  card,
  facedown,
  size = "md",
  legal = true,
  dimmed,
  trump,
  onClick,
  title,
}: Props) {
  const className = [
    "playing-card",
    size === "sm" ? "small" : "",
    size === "lg" ? "large" : "",
    facedown || !card ? "back" : "",
    card && SUIT_COLOR[card.suit] === "red" ? "red" : "",
    onClick ? "clickable" : "",
    !legal || dimmed ? "dimmed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (facedown || !card) {
    return (
      <div className={className} title={title} aria-hidden="true">
        <span className="card-back-frame">
          <span className="card-back-mark">PE</span>
          <small>♣</small>
        </span>
      </div>
    );
  }

  const glyph = SUIT_GLYPH[card.suit];
  const bower =
    trump && isRightBower(card, trump) ? "R" : trump && isLeftBower(card, trump) ? "L" : null;

  const inner = (
    <>
      <span className="card-top">
        {card.rank}
        <span className="card-suit">{glyph}</span>
      </span>
      <span className="card-pip">{glyph}</span>
      <span className="card-bottom">
        {card.rank}
        <span className="card-suit">{glyph}</span>
      </span>
      {bower ? <span className="bower-tag">{bower}</span> : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        disabled={!legal}
        title={title ?? `${card.rank} of ${card.suit}`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={className} title={title ?? `${card.rank} of ${card.suit}`}>
      {inner}
    </div>
  );
}
