export default function OptionCard({ letter, text, state, disabled, onClick, multi = false, why = null }) {
  // state: idle | selected | correct | incorrect | missed
  const showMark = state === "correct" || state === "missed";
  return (
    <button
      className={`pe-opt state-${state} ${multi ? "is-multi" : ""}`}
      disabled={disabled}
      onClick={onClick}
      role={multi ? "checkbox" : "radio"}
      aria-checked={state === "selected" || state === "correct" || state === "incorrect"}
    >
      <span className="pe-opt-letter">{letter}</span>
      <span className="pe-opt-body">
        <span className="pe-opt-text">{text}</span>
        {why ? <span className="pe-opt-why">{why}</span> : null}
      </span>
      {showMark ? <span className="pe-opt-mark ok">✓</span> : null}
      {state === "incorrect" ? <span className="pe-opt-mark bad">✕</span> : null}
      {state === "missed" ? <span className="pe-opt-flag">Also correct</span> : null}
    </button>
  );
}
