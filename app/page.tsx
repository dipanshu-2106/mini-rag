import ChatPanel from "../components/ChatPanel";
import IngestPanel from "../components/IngestPanel";
import ThemeToggle from "../components/ThemeToggle";

export default function Home() {
  return (
    <main className="page">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></svg>
          </span>
          Mini RAG
        </div>
        <ThemeToggle />
      </header>
      <IngestPanel />
      <ChatPanel />
      <footer>Public demo. Do not add private or sensitive data.</footer>
    </main>
  );
}
