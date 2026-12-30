const letters = (word) =>
  [...word].map((char, i) => (
    <span key={i} style={{ animationDelay: `${-i * 0.5}s` }}>
      {char === " " ? "\u00a0" : char}
    </span>
  ));

export default function HeroName() {
  return (
    <h1 aria-label="Hi, I’m Yaseen">
      <div className="hi" aria-hidden="true">{letters("Hi, I’m")}</div>
      <div aria-hidden="true">{letters("Yaseen")}</div>
    </h1>
  );
}