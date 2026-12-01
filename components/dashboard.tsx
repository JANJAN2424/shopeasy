"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type IconName =
  | "grid"
  | "bag"
  | "heart"
  | "pin"
  | "settings"
  | "search"
  | "bell"
  | "arrow"
  | "chevron"
  | "clock"
  | "menu"
  | "close";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string[]> = {
    grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M14 14h7v7h-7z", "M3 14h7v7H3z"],
    bag: ["M5 8h14l1 13H4L5 8Z", "M9 8V6a3 3 0 0 1 6 0v2"],
    heart: ["M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"],
    pin: ["M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z", "M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
    settings: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z", "m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.4-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.4-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"],
    search: ["m20 20-4.4-4.4", "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"],
    bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
    arrow: ["M5 12h14", "m12 5 7 7-7 7"],
    chevron: ["m9 18 6-6-6-6"],
    clock: ["M12 8v4l3 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"],
    menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
    close: ["m18 6-12 12", "m6 6 12 12"],
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

const orders = [
  { id: "#SE-28491", product: "Everyday Ceramic Mug", date: "Nov 28, 2026", total: "$24.00", status: "In transit", tone: "transit" },
  { id: "#SE-28376", product: "Botanical Room Mist", date: "Nov 24, 2026", total: "$18.50", status: "Delivered", tone: "delivered" },
  { id: "#SE-28102", product: "Linen Market Tote", date: "Nov 17, 2026", total: "$32.00", status: "Delivered", tone: "delivered" },
];

const recommendations = [
  { name: "Sunday Ceramic Vase", category: "Home & living", price: "$38.00", art: "vase", symbol: "✿" },
  { name: "Little Garden Candle", category: "Scent & self-care", price: "$22.00", art: "candle", symbol: "☼" },
  { name: "Soft Day Planter", category: "Home & living", price: "$29.00", art: "planter", symbol: "❋" },
];

const chart = [
  { day: "Mon", value: 34 },
  { day: "Tue", value: 51 },
  { day: "Wed", value: 39 },
  { day: "Thu", value: 76 },
  { day: "Fri", value: 55 },
  { day: "Sat", value: 92 },
  { day: "Sun", value: 46 },
];

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const filteredOrders = useMemo(
    () => orders.filter((order) => `${order.id} ${order.product} ${order.status}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  const navItems: { label: string; href: string; icon: IconName; active?: boolean }[] = [
    { label: "Overview", href: "#overview", icon: "grid", active: true },
    { label: "My orders", href: "#orders", icon: "bag" },
    { label: "Saved items", href: "#saved", icon: "heart" },
    { label: "Addresses", href: "#address", icon: "pin" },
    { label: "Account settings", href: "#account", icon: "settings" },
  ];

  return (
    <div className="dashboard-shell">
      <aside className={`dashboard-sidebar${menuOpen ? " is-open" : ""}`}>
        <Link className="brand dashboard-brand" href="/" aria-label="ShopEasy home">
          <span className="brand-mark" aria-hidden="true">s</span>
          ShopEasy
        </Link>

        <div className="sidebar-section-label">YOUR SPACE</div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              className={`dashboard-nav-link${item.active ? " active" : ""}`}
              href={item.href}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.label === "My orders" && <span className="nav-count">2</span>}
            </a>
          ))}
        </nav>

        <div className="sidebar-help">
          <div className="help-mark">?</div>
          <strong>Need a hand?</strong>
          <p>We’re always happy to help.</p>
          <a href="mailto:hello@shopeasy.example">Contact support <span>→</span></a>
        </div>

        <Link className="sidebar-signout" href="/login">↗ <span>Sign out</span></Link>
      </aside>

      {menuOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className="dashboard-main" id="overview">
        <header className="dashboard-topbar">
          <button
            className="dashboard-menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <div className="dashboard-search">
            <Icon name="search" />
            <input
              aria-label="Search orders"
              placeholder="Search your orders"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <kbd>⌘ K</kbd>
          </div>
          <button className="dashboard-notification" type="button" aria-label="Notifications">
            <Icon name="bell" />
            <span />
          </button>
          <div className="dashboard-user">
            <div className="user-avatar">JT</div>
            <div className="user-details"><strong>Jamie Taylor</strong><span>Good things member</span></div>
            <Icon name="chevron" />
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div>
              <span className="dashboard-date">MONDAY, NOVEMBER 30, 2026</span>
              <h1>Good morning, Jamie <span>✦</span></h1>
              <p>Here’s a little look at your ShopEasy lately.</p>
            </div>
            <Link className="button dashboard-shop-button" href="/">Explore the shop <Icon name="arrow" /></Link>
          </section>

          <section className="dashboard-stats" aria-label="Account summary">
            <article className="stat-card">
              <div className="stat-card-heading"><span>Active orders</span><span className="stat-icon stat-icon-green"><Icon name="bag" /></span></div>
              <strong className="stat-number">2</strong>
              <span className="stat-detail"><span className="status-dot" /> One on its way to you</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-heading"><span>Good things points</span><span className="stat-icon stat-icon-peach">✳</span></div>
              <strong className="stat-number">240 <small>pts</small></strong>
              <span className="stat-detail">60 points until your next reward</span>
              <div className="points-progress"><span /></div>
            </article>
            <article className="stat-card">
              <div className="stat-card-heading"><span>Saved for later</span><span className="stat-icon stat-icon-lilac"><Icon name="heart" /></span></div>
              <strong className="stat-number">4 <small>items</small></strong>
              <a className="stat-detail stat-link" href="#saved">Take another look <span>→</span></a>
            </article>
          </section>

          <section className="dashboard-columns">
            <div className="dashboard-primary-column">
              <section className="panel orders-panel" id="orders">
                <div className="panel-heading">
                  <div><h2>Recent orders</h2><p>A little update on your latest finds.</p></div>
                  <a className="panel-link" href="#orders">View all <Icon name="arrow" /></a>
                </div>
                <div className="orders-table">
                  <div className="orders-table-head"><span>ORDER</span><span>DATE</span><span>TOTAL</span><span>STATUS</span></div>
                  {filteredOrders.map((order) => (
                    <article className="order-row" key={order.id}>
                      <div className="order-product">
                        <div className={`order-thumb ${order.tone}`}><Icon name="bag" /></div>
                        <div><strong>{order.product}</strong><span>{order.id}</span></div>
                      </div>
                      <span className="order-date">{order.date}</span>
                      <strong className="order-total">{order.total}</strong>
                      <span className={`order-status ${order.tone}`}>{order.tone === "transit" ? <Icon name="clock" /> : <span className="delivered-check">✓</span>}{order.status}</span>
                    </article>
                  ))}
                  {filteredOrders.length === 0 && <p className="empty-orders">No orders match “{search}”. Try another search.</p>}
                </div>
              </section>

              <section className="panel saved-panel" id="saved">
                <div className="panel-heading">
                  <div><h2>Picked for you</h2><p>Thoughtful little things we think you’ll love.</p></div>
                  <a className="panel-link" href="#saved">See more <Icon name="arrow" /></a>
                </div>
                <div className="recommendation-grid">
                  {recommendations.map((item) => (
                    <article className="recommendation-card" key={item.name}>
                      <div className={`recommendation-art ${item.art}`}><span>{item.symbol}</span><button aria-label={`Save ${item.name}`} type="button">♡</button></div>
                      <span className="recommendation-category">{item.category}</span>
                      <div className="recommendation-details"><strong>{item.name}</strong><span>{item.price}</span></div>
                    </article>
                  ))}
                </div>
              </section>
            </div>

            <div className="dashboard-secondary-column">
              <section className="rewards-card">
                <div className="rewards-top"><span>GOOD THINGS CLUB</span><span className="rewards-star">✳</span></div>
                <h2>Little rewards<br />add up.</h2>
                <p>You’re just 60 points away from $5 off your next order.</p>
                <div className="rewards-progress-label"><span>240 / 300 points</span><span>80%</span></div>
                <div className="rewards-progress"><span /></div>
                <a href="#account">How points work <Icon name="arrow" /></a>
              </section>

              <section className="panel spending-panel">
                <div className="panel-heading spending-heading"><div><h2>Your little trends</h2><p>Spending this week</p></div><span className="spending-period">7 days⌄</span></div>
                <div className="spending-total">$86.50 <span>↓ 12%</span></div>
                <div className="spending-chart" aria-label="Weekly spending chart">
                  {chart.map((item) => (
                    <div className="chart-column" key={item.day}>
                      <div className="chart-track"><span style={{ height: `${item.value}%` }} /></div>
                      <span>{item.day}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel address-panel" id="address">
                <div className="address-heading"><span className="address-pin"><Icon name="pin" /></span><a href="#account">Edit</a></div>
                <span className="address-label">DEFAULT DELIVERY ADDRESS</span>
                <strong>Jamie Taylor</strong>
                <p>24 Maple Street, Apt 3B<br />Portland, OR 97205</p>
              </section>
            </div>
          </section>

          <footer className="dashboard-footer" id="account">
            <span>© 2026 ShopEasy</span>
            <span>Made for the little things that make your day.</span>
            <Link href="/">Back to ShopEasy <span>↗</span></Link>
          </footer>
        </div>
      </main>
    </div>
  );
}
