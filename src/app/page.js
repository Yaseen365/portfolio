import HeroName from "@/components/HeroName";
import AgentLoop from "@/components/AgentLoop";
import ChatBox from "@/components/ChatBox";

const sections = ["projects", "experience", "skills", "contact"];

export default function Home() {
  return (
    <main>
      <header>
        <HeroName />
        <p>I build AI that does things. Ask for something and watch.</p>
        <AgentLoop />
        <ChatBox />
      </header>
      {sections.map((id) => (
        <section key={id} id={id}>
          <h2>{id}</h2>
        </section>
      ))}
    </main>
  );
}