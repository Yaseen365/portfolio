import HeroName from "@/components/HeroName";
import AgentLoop from "@/components/AgentLoop";
import ChatBox from "@/components/ChatBox";
import Projects from "@/components/Projects";
import NetworkBackground from "@/components/NetworkBackground";
import Nav from "@/components/Nav";
import Agent from "@/components/Agent";
import Intro from "@/components/Intro";
import Repair from "@/components/Repair";
import Mishaps from "@/components/Mishaps";
import Catch from "@/components/Catch";
import SmoothScroll from "@/components/SmoothScroll";
import Delivery from "@/components/Delivery";


const sections = ["projects", "experience", "skills", "contact"];

export default function Home() {
  return (
    <main>
      <SmoothScroll />
      <Delivery />
      <NetworkBackground />
      <Nav />
      <Agent />
      <Repair />
      <Mishaps />
      <Catch />
      <Intro />
      <header>
        <HeroName />
        <p>I build AI that does things. Ask for something and watch.</p>
        <AgentLoop />
        <ChatBox />
      </header>
      {sections.map((id) => (
        <section key={id} id={id}>
          <h2>{id}</h2>
          {id === "projects" && <Projects />}
        </section>
      ))}
    </main>
  );
}