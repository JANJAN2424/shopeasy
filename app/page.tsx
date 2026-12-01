import Link from "next/link";

export default function Home() {
  return (
    <main className="home-page">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="ShopEasy home">
          <span className="brand-mark" aria-hidden="true">s</span>
          ShopEasy
        </Link>
        <nav className="header-actions" aria-label="Account">
          <Link className="text-link" href="/login">Log in</Link>
          <Link className="button button-small" href="/register">Create account</Link>
        </nav>
      </header>

      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> A little joy, delivered</span>
          <h1>Good finds.<br />Great days.</h1>
          <p>Discover thoughtful things for everyday life, all in one easy place.</p>
          <div className="hero-actions">
            <Link className="button" href="/register">Get started <span aria-hidden="true">→</span></Link>
            <Link className="text-link" href="/login">Already a member?</Link>
          </div>
          <div className="social-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>J</span><span>M</span><span>A</span><span>+</span>
            </div>
            <span>Loved by shoppers everywhere</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of a shopping bag and fresh flowers" role="img">
          <div className="art-sun" />
          <div className="art-flower flower-one">✿</div>
          <div className="art-flower flower-two">✿</div>
          <div className="art-leaf leaf-one" />
          <div className="art-leaf leaf-two" />
          <div className="shopping-bag">
            <div className="bag-handle" />
            <span>the good<br />stuff</span>
            <div className="bag-stamp">S</div>
          </div>
          <span className="art-sparkle sparkle-one">✦</span>
          <span className="art-sparkle sparkle-two">✧</span>
          <div className="art-caption">a better kind of everyday <span>♡</span></div>
        </div>
      </section>

      <footer className="home-footer">
        <span>© ShopEasy</span>
        <span>Find a little something lovely.</span>
      </footer>
    </main>
  );
}
