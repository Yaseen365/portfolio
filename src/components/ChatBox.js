"use client";
import { useState } from "react";
import { findIntent } from "@/lib/intents";

const suggestions = [
  "Show me your projects",
  "Tell me about your experience",
  "What are your skills?",
  "How can I contact you?",
];

export default function ChatBox() {
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");

  function ask(e) {
    e.preventDefault();
    const key = findIntent(text);
    if (!key) return setReply("Try asking about projects, experience, skills or contact.");
    setReply("");
    window.dispatchEvent(new CustomEvent("agent:go", { detail: { key, text } }));
  }

  return (
    <>
      <form id="chat" onSubmit={ask}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Show me your projects"
          aria-label="What do you want to see?"
        />
        <button>Go</button>
      </form>
      <div className="chips">
        <span>Try one of these</span>
        {suggestions.map((s) => (
          <button key={s} type="button" onClick={() => setText(s)}>{s}</button>
        ))}
      </div>
      <p role="status">{reply}</p>
    </>
  );
}