import { EuchreApp } from "@/components/euchre/EuchreApp";

export function App() {
  return (
    <>
      <header className="site-header">
        <a className="brand" href="./" aria-label="Proxy Euchre home">
          <span className="brand-mark" aria-hidden="true">
            <span>PE</span>
            <small>♣</small>
          </span>
          <span className="brand-copy">
            <strong>Proxy Euchre</strong>
            <small>Great Lakes card room</small>
          </span>
        </a>
        <div className="header-tools">
          <a className="back-link" href="https://proxypoker.lol">
            <span aria-hidden="true">←</span> Proxy Poker
          </a>
        </div>
      </header>
      <EuchreApp />
      <footer className="site-footer">
        <span>Four hands. Twenty-four cards. No account.</span>
        <a href="https://proxypoker.lol">A card-room cousin of Proxy Poker</a>
      </footer>
    </>
  );
}
