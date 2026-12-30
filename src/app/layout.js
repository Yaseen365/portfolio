import { Sora, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata = {
  title: "Yaseen | Agentic AI Engineer",
  description: "Portfolio of Yaseen, who builds AI that does things.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sora.variable} ${mono.variable} preboot`}>
      <body>{children}</body>
    </html>
  );
}