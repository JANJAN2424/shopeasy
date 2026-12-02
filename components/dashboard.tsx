"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getShopApi, postShopApi, ShopApiError } from "../lib/shop-api";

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

type DashboardOrder = {
  id: string;
  product: string;
  created_at: string;
  total_amount: number;
  status: string;
};

type DashboardAddress = {
  phone: string;
  street_address: string;
  address_line_2: string | null;
  city: string;
  province: string;
  postal_code: string;
  country: string;
} | null;

type DashboardProfile = {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
  address: DashboardAddress;
  orders: DashboardOrder[];
};

function isDashboardProfile(value: unknown): value is DashboardProfile {
  if (typeof value !== "object" || value === null || !("id" in value) || !("name" in value) || !("email" in value) || !("role" in value) || !("address" in value) || !("orders" in value)) {
    return false;
  }

  const validAddress = value.address === null || (
    typeof value.address === "object"
    && value.address !== null
    && "phone" in value.address && typeof value.address.phone === "string"
    && "street_address" in value.address && typeof value.address.street_address === "string"
    && "address_line_2" in value.address && (typeof value.address.address_line_2 === "string" || value.address.address_line_2 === null)
    && "city" in value.address && typeof value.address.city === "string"
    && "province" in value.address && typeof value.address.province === "string"
    && "postal_code" in value.address && typeof value.address.postal_code === "string"
    && "country" in value.address && typeof value.address.country === "string"
  );

  return typeof value.id === "number"
    && typeof value.name === "string"
    && typeof value.email === "string"
    && (value.role === "customer" || value.role === "admin")
    && validAddress
    && Array.isArray(value.orders)
    && value.orders.every((order: unknown) =>
      typeof order === "object"
      && order !== null
      && "id" in order && typeof order.id === "string"
      && "product" in order && typeof order.product === "string"
      && "created_at" in order && typeof order.created_at === "string"
      && "total_amount" in order && typeof order.total_amount === "number"
      && "status" in order && typeof order.status === "string");
}

const recommendations = [
  { name: "Sunday Ceramic Vase", category: "Home & living", price: "$38.00", art: "vase", symbol: "✿" },
  { name: "Little Garden Candle", category: "Scent & self-care", price: "$22.00", art: "candle", symbol: "☼" },
  { name: "Soft Day Planter", category: "Home & living", price: "$29.00", art: "planter", symbol: "❋" },
];

const emptyOrders: DashboardOrder[] = [];

const priceFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

function formatOrderDate(date: string) {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

function formatOrderStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function Dashboard() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profile, setProfile] = useState<DashboardProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const result = await getShopApi("me");
        if (!isDashboardProfile(result.user)) {
          throw new Error("Your account information could not be read.");
        }
        if (result.user.role === "admin") {
          router.replace("/admin");
          return;
        }
        if (active) {
          setProfile(result.user);
        }
      } catch (error) {
        if (error instanceof ShopApiError && error.status === 401) {
          router.replace("/login");
          return;
        }
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load your account.");
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await postShopApi("logout");
      router.replace("/");
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  const orders = profile?.orders ?? emptyOrders;
  const filteredOrders = useMemo(
    () => orders.filter((order) => `${order.id} ${order.product} ${order.status}`.toLowerCase().includes(search.toLowerCase().trim())),
    [orders, search],
  );
  const activeOrders = orders.filter((order) => ["pending", "processing", "shipped", "in transit"].includes(order.status.toLowerCase())).length;
  const totalSpent = orders.reduce((total, order) => total + order.total_amount, 0);

  if (loadError) {
    return (
      <main className="dashboard-gate">
        <div className="dashboard-gate-card">
          <h1>Could not load your dashboard</h1>
          <p>{loadError}</p>
          <Link className="button" href="/">Back to shop</Link>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="dashboard-gate" aria-live="polite">
        <div className="dashboard-gate-card">
          <span className="eyebrow"><span className="eyebrow-dot" /> ShopEasy</span>
          <h1>Loading your dashboard…</h1>
          <p>Checking your account.</p>
        </div>
      </main>
    );
  }

  const firstName = profile.name.trim().split(/\s+/)[0] || profile.name;
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const addressLines = profile.address
    ? [
      profile.address.street_address,
      profile.address.address_line_2,
      `${profile.address.city}, ${profile.address.province} ${profile.address.postal_code}`,
      profile.address.country,
    ].filter(Boolean)
    : [];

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
              {item.label === "My orders" && orders.length > 0 && <span className="nav-count">{orders.length}</span>}
            </a>
          ))}
        </nav>

        <div className="sidebar-help">
          <div className="help-mark">?</div>
          <strong>Need a hand?</strong>
          <p>We’re always happy to help.</p>
          <a href="mailto:hello@shopeasy.example">Contact support <span>→</span></a>
        </div>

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
          <details className="dashboard-account-menu">
            <summary className="dashboard-user">
              <span className="user-avatar">{initials}</span>
              <span className="user-details"><strong>{profile.name}</strong><span>{profile.email}</span></span>
              <Icon name="chevron" />
            </summary>
            <div className="dashboard-account-dropdown">
              <div className="dashboard-account-dropdown-user">
                <strong>{profile.name}</strong>
                <span>{profile.email}</span>
              </div>
              <button type="button" onClick={handleSignOut} disabled={signingOut}>
                <span aria-hidden="true">↗</span>
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </details>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div>
              <span className="dashboard-date">YOUR SHOPPING ACCOUNT</span>
              <h1>Welcome, {firstName} <span>✦</span></h1>
              <p>Here’s a little look at your ShopEasy account.</p>
            </div>
            <Link className="button dashboard-shop-button" href="/">Explore the shop <Icon name="arrow" /></Link>
          </section>

          <section className="dashboard-stats" aria-label="Account summary">
            <article className="stat-card">
              <div className="stat-card-heading"><span>Active orders</span><span className="stat-icon stat-icon-green"><Icon name="bag" /></span></div>
              <strong className="stat-number">{activeOrders}</strong>
              <span className="stat-detail"><span className="status-dot" /> {activeOrders === 1 ? "One order is being prepared" : activeOrders > 1 ? "Orders being prepared" : "No active orders right now"}</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-heading"><span>Total spent</span><span className="stat-icon stat-icon-peach">₱</span></div>
              <strong className="stat-number">{priceFormatter.format(totalSpent)}</strong>
              <span className="stat-detail">Across your ShopEasy orders</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-heading"><span>Orders placed</span><span className="stat-icon stat-icon-lilac"><Icon name="bag" /></span></div>
              <strong className="stat-number">{orders.length}</strong>
              <a className="stat-detail stat-link" href="#orders">View your orders <span>→</span></a>
            </article>
          </section>
          {signOutError && <p className="dashboard-inline-error" role="alert">{signOutError}</p>}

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
                    (() => {
                      const tone = order.status.toLowerCase() === "delivered" ? "delivered" : "transit";
                      return (
                        <article className="order-row" key={order.id}>
                          <div className="order-product">
                            <div className={`order-thumb ${tone}`}><Icon name="bag" /></div>
                            <div><strong>{order.product || "ShopEasy order"}</strong><span>#{order.id}</span></div>
                          </div>
                          <span className="order-date">{formatOrderDate(order.created_at)}</span>
                          <strong className="order-total">{priceFormatter.format(order.total_amount)}</strong>
                          <span className={`order-status ${tone}`}>{tone === "transit" ? <Icon name="clock" /> : <span className="delivered-check">✓</span>}{formatOrderStatus(order.status)}</span>
                        </article>
                      );
                    })()
                  ))}
                  {filteredOrders.length === 0 && (
                    <p className="empty-orders">
                      {orders.length === 0
                        ? "You haven’t placed an order yet. Explore the shop to find something lovely."
                        : `No orders match “${search}”. Try another search.`}
                    </p>
                  )}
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
                <div className="rewards-top"><span>YOUR ACCOUNT</span><span className="rewards-star">✳</span></div>
                <h2>Good things,<br />all in one place.</h2>
                <p>Signed in as {profile.email}</p>
                <a href="#address">View delivery address <Icon name="arrow" /></a>
              </section>

              <section className="panel spending-panel">
                <div className="panel-heading spending-heading"><div><h2>Your orders</h2><p>Account summary</p></div></div>
                <div className="spending-total">{orders.length} <span>{orders.length === 1 ? "order" : "orders"}</span></div>
                <p className="dashboard-spending-note">You’ve spent {priceFormatter.format(totalSpent)} so far.</p>
              </section>

              <section className="panel address-panel" id="address">
                <div className="address-heading"><span className="address-pin"><Icon name="pin" /></span></div>
                <span className="address-label">DEFAULT DELIVERY ADDRESS</span>
                <strong>{profile.name}</strong>
                <p>{addressLines.length > 0
                  ? addressLines.map((line) => <span key={line}>{line}<br /></span>)
                  : "No delivery address saved."}</p>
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
