"use client";
import { useState } from "react";
import { projects } from "@/data/projects";
import ProjectCard from "./ProjectCard";

export default function Projects() {
  const [openTitle, setOpenTitle] = useState(null);

  return (
    <div className="cards">
      {projects.map((project) => (
        <ProjectCard
          key={project.title}
          project={project}
          open={openTitle === project.title}
          onToggle={() => setOpenTitle(openTitle === project.title ? null : project.title)}
        />
      ))}
    </div>
  );
}