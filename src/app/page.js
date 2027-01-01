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
import { experience, skills } from "@/data/profile";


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
          {(id === "experience" || id === "skills") && (
            <div className="cards">
              {(id === "experience" ? experience : skills).map((item) => (
                <div key={item.title} className="card">
                  <b>{item.title}</b>
                  {item.place && <small>{item.place}</small>}
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}
          {id === "contact" && (
            <div className="links">
              <p>Have a role or a project in mind? Let’s talk.</p>
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=yaseeniqbal365@gmail.com" target="_blank" rel="noreferrer">yaseeniqbal365@gmail.com</a>
              <a href="https://github.com/Yaseen365" target="_blank" rel="noreferrer">GitHub</a>
              <a href="https://www.linkedin.com/in/yaseeniqbal365/" target="_blank" rel="noreferrer">LinkedIn</a>
            </div>
          )}
        </section>
      ))}
    </main>
  );
}