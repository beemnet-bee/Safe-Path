import { IconStarFilled, IconStarOff } from "../icons";

export function RatingStars({ value, size = 15 }: { value: number | null; size?: number }) {
  if (value === null) return <span className="muted small">No ratings yet</span>;
  return (
    <span className="stars" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) =>
        i <= Math.round(value) ? (
          <span key={i} className="star">
            <IconStarFilled size={size} />
          </span>
        ) : (
          <span key={i} className="star off">
            <IconStarOff size={size} />
          </span>
        )
      )}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          className={i <= value ? "on" : ""}
          onClick={() => onChange(i)}
          role="radio"
          aria-checked={i === value}
          aria-label={`${i} star${i > 1 ? "s" : ""}`}
        >
          {i <= value ? <IconStarFilled size={30} /> : <IconStarOff size={30} />}
        </button>
      ))}
    </div>
  );
}
