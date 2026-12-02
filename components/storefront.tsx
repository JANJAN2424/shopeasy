"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Product = {
  slug: string;
  name: string;
  category: string;
  price: number;
  description: string;
  stock_quantity: number;
  image_url: string | null;
};

type StorefrontUser = {
  name: string;
  role: "customer" | "admin";
};

const productArt: Record<string, { art: string; symbol: string }> = {
  "sunday-ceramic-vase": { art: "vase", symbol: "✿" },
  "little-garden-candle": { art: "candle", symbol: "☼" },
  "soft-day-planter": { art: "planter", symbol: "❋" },
  "everyday-ceramic-mug": { art: "mug", symbol: "☕" },
  "linen-market-tote": { art: "tote", symbol: "▱" },
  "botanical-room-mist": { art: "mist", symbol: "✧" },
};

const priceFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [user, setUser] = useState<StorefrontUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [category, setCategory] = useState("Everything");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch("/api/products", { cache: "no-store" });
        const result: unknown = await response.json();
        if (!response.ok || typeof result !== "object" || result === null || !("products" in result) || !Array.isArray(result.products)) {
          const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
            ? result.message
            : "Could not load products from the catalog.";
          throw new Error(message);
        }

        const loadedProducts = result.products.filter((item): item is Product =>
          typeof item === "object"
          && item !== null
          && "slug" in item && typeof item.slug === "string"
          && "name" in item && typeof item.name === "string"
          && "category" in item && typeof item.category === "string"
          && "description" in item && typeof item.description === "string"
          && "price" in item && typeof item.price === "number"
          && "stock_quantity" in item && typeof item.stock_quantity === "number"
          && Number.isInteger(item.stock_quantity) && item.stock_quantity >= 0
          && "image_url" in item && (typeof item.image_url === "string" || item.image_url === null),
        );
        if (active) {
          setProducts(loadedProducts);
          setLoadError("");
        }
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load products from the catalog.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/shop/me", { cache: "no-store" });
        if (response.status === 401) return;
        if (!response.ok) throw new Error("Could not check the signed-in account.");

        const result: unknown = await response.json();
        if (
          typeof result !== "object"
          || result === null
          || !("user" in result)
          || typeof result.user !== "object"
          || result.user === null
          || !("name" in result.user)
          || typeof result.user.name !== "string"
          || !("role" in result.user)
          || (result.user.role !== "customer" && result.user.role !== "admin")
        ) {
          throw new Error("The account session response was invalid.");
        }

        if (active) {
          setUser({ name: result.user.name, role: result.user.role });
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setSessionChecked(true);
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/shop/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        const result: unknown = await response.json();
        const message = typeof result === "object"
          && result !== null
          && "message" in result
          && typeof result.message === "string"
          ? result.message
          : "Could not sign out. Please try again.";
        throw new Error(message);
      }

      setUser(null);
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const categories = useMemo(
    () => ["Everything", ...Array.from(new Set(products.map((product) => product.category)))],
    [products],
  );

  const filteredProducts = useMemo(
    () => products.filter((product) => {
      const matchesCategory = category === "Everything" || product.category === category;
      const matchesSearch = `${product.name} ${product.category} ${product.description}`
        .toLowerCase()
        .includes(search.toLowerCase().trim());
      return matchesCategory && matchesSearch;
    }),
    [products, category, search],
  );

  return (
    <main className="storefront">
      <header className="storefront-header">
        <Link className="brand" href="/" aria-label="ShopEasy home">
          <span className="brand-mark" aria-hidden="true">s</span>
          ShopEasy
        </Link>
        <div className="storefront-account">
          {!sessionChecked ? (
            <span className="storefront-account-placeholder" aria-hidden="true" />
          ) : user ? (
            <>
              <Link className="storefront-profile-link" href={user.role === "admin" ? "/admin" : "/dashboard"}>
                <span className="storefront-profile-avatar" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
                  </svg>
                </span>
                <span>{user.role === "admin" ? "Admin dashboard" : "My profile"}</span>
              </Link>
              <button
                className="storefront-logout-button"
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out…" : "Log out"}
              </button>
            </>
          ) : (
            <>
              <Link className="text-link" href="/login">Log in</Link>
              <Link className="button button-small" href="/register">Create account</Link>
            </>
          )}
        </div>
      </header>
      {logoutError && <p className="storefront-logout-error" role="alert">{logoutError}</p>}

      <section className="storefront-welcome">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> A little joy, delivered</span>
          <h1>Find your new<br />everyday favorite.</h1>
          <p>Thoughtful finds for home, self-care, and all the little moments in between.</p>
        </div>
        <div className="storefront-note" aria-hidden="true">
          <span>GOOD THINGS,</span>
          <strong>picked<br />for you</strong>
          <span className="storefront-note-flower">✿</span>
        </div>
      </section>

      <section className="storefront-products" id="products">
        <div className="storefront-products-heading">
          <div>
            <span className="storefront-section-kicker">THE SHOP</span>
            <h2>Little things, lovely finds.</h2>
          </div>
          <label className="storefront-search">
            <span className="visually-hidden">Search products</span>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        <div className="storefront-categories" aria-label="Filter products by category">
          {categories.map((item) => (
            <button
              className={`category-chip${category === item ? " active" : ""}`}
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {isLoading ? (
          <p className="storefront-empty" role="status">Loading products…</p>
        ) : loadError ? (
          <p className="storefront-empty" role="alert">{loadError}</p>
        ) : filteredProducts.length > 0 ? (
          <div className="storefront-product-grid">
            {filteredProducts.map((product) => (
              <article className="storefront-product-card" key={product.name}>
                <div className={`storefront-product-art ${productArt[product.slug]?.art ?? "vase"}${product.image_url ? " has-image" : ""}`}>
                  {product.image_url ? (
                    <Image
                      className="storefront-product-image"
                      src={product.image_url}
                      alt={product.name}
                      fill
                      sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw"
                    />
                  ) : (
                    <>
                      <span aria-hidden="true">{productArt[product.slug]?.symbol ?? "✿"}</span>
                      <span className="product-art-caption" aria-hidden="true">ShopEasy</span>
                    </>
                  )}
                </div>
                <div className="storefront-product-info">
                  <span className="recommendation-category">{product.category}</span>
                  <div className="storefront-product-title">
                    <h3>{product.name}</h3>
                    <span>{priceFormatter.format(product.price)}</span>
                  </div>
                  <p>{product.description}</p>
                  {product.stock_quantity === 0 ? (
                    <span className="button product-order-button product-out-of-stock" aria-disabled="true">Out of stock</span>
                  ) : (
                    <>
                      <p className="product-stock-quantity">{product.stock_quantity} in stock</p>
                      <Link className="button product-order-button" href={`/register?product=${product.slug}`}>
                        Create account &amp; order <span aria-hidden="true">→</span>
                      </Link>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="storefront-empty" role="status">No products match your search. Try another name or category.</p>
        )}
      </section>

      <footer className="storefront-footer">
        <span>© 2026 ShopEasy</span>
        <span>Thoughtful finds. A smoother kind of shopping.</span>
        <Link href="/register">Create an account to order <span aria-hidden="true">↗</span></Link>
      </footer>
    </main>
  );
}
