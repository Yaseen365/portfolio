export default function Nav() {
  return (
    <nav>
      {["projects", "experience", "skills", "contact"].map((id) => (
        <a key={id} href={`#${id}`}>{id}</a>
      ))}
    </nav>
  );
}