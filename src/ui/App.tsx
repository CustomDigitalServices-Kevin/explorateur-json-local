import { Component, type ReactNode, useRef, useState } from "react";
import licenses from "../../THIRD-PARTY-LICENSES.txt?raw";
import { useLocale } from "../i18n/context";
import { Tool } from "./Tool";

function Header() {
  const { t, language, setLanguage } = useLocale();
  return (
    <header>
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          CDS
        </span>
        <span>Custom Digital Services</span>
      </div>
      <div role="group" aria-label={t.shell.language} className="language">
        {(["fr", "en"] as const).map((lang) => (
          <button
            key={lang}
            data-testid={"lang-" + lang}
            lang={lang}
            aria-label={lang === "fr" ? "FR Français" : "EN English"}
            aria-pressed={lang === language}
            onClick={() => {
              setLanguage(lang);
            }}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  );
}

function Footer() {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <footer>
      <p>{t.marks}</p>
      <button className="link" data-testid="licenses" onClick={() => dialog.current?.showModal()}>
        {t.shell.licenses}
      </button>
      <dialog aria-labelledby="licenses" ref={dialog}>
        <button onClick={() => dialog.current?.close()}>{t.shell.close}</button>
        <h2 id="licenses">{t.shell.licenses}</h2>
        <pre lang="en">{licenses}</pre>
      </dialog>
    </footer>
  );
}

function Recovery({ reset }: { reset: () => void }) {
  const { t } = useLocale();
  return (
    <>
      <p role="alert" className="warning">
        {t.shell.internalError}
      </p>
      <button onClick={reset}>{t.shell.restart}</button>
    </>
  );
}

interface BoundaryProps {
  reset: () => void;
  children: ReactNode;
}

class Boundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error) {
    console.error(error);
  }

  override render() {
    return this.state.failed ? <Recovery reset={this.props.reset} /> : this.props.children;
  }
}

export function App() {
  const { t } = useLocale();
  const [session, restart] = useState(0);
  return (
    <>
      <Header />
      <main data-testid="ready">
        <h1>{t.title}</h1>
        <p className="lead">{t.tagline}</p>
        <p className="privacy">{t.privacy}</p>
        <Boundary
          key={session}
          reset={() => {
            restart((id) => id + 1);
          }}
        >
          <Tool />
        </Boundary>
      </main>
      <Footer />
    </>
  );
}
