"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

type AdminProduct = {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  is_active: number;
};

type AdminOrder = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  product_names: string;
  status: string;
  total_amount: number;
  created_at: string;
  delivery_address: string;
};

type ProductForm = {
  id?: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: string;
  stock_quantity: string;
  image_url: string | null;
};

const emptyForm: ProductForm = {
  slug: "",
  name: "",
  category: "",
  description: "",
  price: "",
  stock_quantity: "0",
  image_url: null,
};

const orderStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

const priceFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getApiMessage(value: unknown, fallback: string) {
  return isRecord(value) && typeof value.message === "string" ? value.message : fallback;
}

function isAdminProduct(value: unknown): value is AdminProduct {
  return isRecord(value)
    && typeof value.id === "number"
    && typeof value.slug === "string"
    && typeof value.name === "string"
    && typeof value.category === "string"
    && typeof value.description === "string"
    && typeof value.price === "number"
    && Number.isFinite(value.price)
    && typeof value.stock_quantity === "number"
    && Number.isInteger(value.stock_quantity)
    && value.stock_quantity >= 0
    && (value.image_url === null || typeof value.image_url === "string")
    && typeof value.is_active === "number";
}

function isAdminOrder(value: unknown): value is AdminOrder {
  return isRecord(value)
    && typeof value.id === "number"
    && typeof value.order_number === "string"
    && typeof value.customer_name === "string"
    && typeof value.customer_email === "string"
    && typeof value.product_names === "string"
    && typeof value.status === "string"
    && orderStatuses.includes(value.status)
    && typeof value.total_amount === "number"
    && Number.isFinite(value.total_amount)
    && typeof value.created_at === "string"
    && typeof value.delivery_address === "string";
}

function parseAdminProducts(value: unknown): AdminProduct[] | null {
  if (!Array.isArray(value)) return null;
  const products: AdminProduct[] = [];
  for (const item of value) {
    if (!isAdminProduct(item)) return null;
    products.push(item);
  }
  return products;
}

function parseAdminOrders(value: unknown): AdminOrder[] | null {
  if (!Array.isArray(value)) return null;
  const orders: AdminOrder[] = [];
  for (const item of value) {
    if (!isAdminOrder(item)) return null;
    orders.push(item);
  }
  return orders;
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export default function AdminDashboard() {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [productForm, setProductForm] = useState<ProductForm>(emptyForm);
  const productFormRef = useRef<HTMLFormElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [orderStatusEdits, setOrderStatusEdits] = useState<Record<string, string>>({});

  const loadAdminData = useCallback(async () => {
    const response = await fetch("/api/admin", {
      credentials: "same-origin",
      cache: "no-store",
    });
    const result: unknown = await response.json();

    if (response.status === 401) {
      router.replace("/login");
      return;
    }
    if (response.status === 403) {
      router.replace("/dashboard");
      return;
    }
    if (!response.ok || !isRecord(result)) {
      throw new Error(getApiMessage(result, "Could not load the admin dashboard."));
    }
    const parsedProducts = parseAdminProducts(result.products);
    const parsedOrders = parseAdminOrders(result.orders);
    if (!parsedProducts || !parsedOrders) {
      throw new Error("The admin dashboard received invalid data from the server.");
    }

    setProducts(parsedProducts);
    setOrders(parsedOrders);
    setOrderStatusEdits(Object.fromEntries(
      parsedOrders.map((order) => [order.order_number, order.status]),
    ));
  }, [router, setOrderStatusEdits]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        await loadAdminData();
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load the admin dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  function startEditing(product: AdminProduct) {
    setProductForm({
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      description: product.description,
      price: String(product.price),
      stock_quantity: String(product.stock_quantity),
      image_url: product.image_url,
    });
    setImageFile(null);
    setImagePreview("");
    setNotice(`Editing “${product.name}”. Update the details below.`);
    setError("");
    productFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    productFormRef.current?.querySelector<HTMLInputElement>("[name='product-name']")?.focus({ preventScroll: true });
  }

  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const isEditing = Boolean(productForm.id);
    setSavingProduct(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.set("action", "save-product");
      formData.set("product", JSON.stringify({
        ...productForm,
        price: Number(productForm.price),
        stock_quantity: Number(productForm.stock_quantity),
      }));
      if (imageFile) formData.set("image", imageFile);

      const response = await fetch("/api/admin", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(getApiMessage(result, "Could not save product."));

      setProductForm(emptyForm);
      setImageFile(null);
      setImagePreview("");
      setNotice(getApiMessage(result, isEditing ? "Product updated." : "Product added."));
      await loadAdminData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save product.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleProductVisibility(product: AdminProduct) {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set-product-active",
          id: product.id,
          is_active: product.is_active !== 1,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(getApiMessage(result, "Could not update product."));

      setNotice(getApiMessage(result, "Product updated."));
      await loadAdminData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update product.");
    }
  }

  async function handleOrderStatus(order: AdminOrder) {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: order.order_number,
          status: orderStatusEdits[order.order_number] ?? order.status,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(getApiMessage(result, "Could not update order."));

      setNotice(getApiMessage(result, "Order status updated."));
      await loadAdminData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update order.");
    }
  }

  async function handleSignOut() {
    try {
      const response = await fetch("/api/shop/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const result: unknown = await response.json();
        throw new Error(getApiMessage(result, "Could not sign out."));
      }
      router.replace("/");
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  if (loading) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card"><h1>Loading admin dashboard…</h1></div>
      </main>
    );
  }

  if (error && products.length === 0 && orders.length === 0) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <h1>Admin dashboard unavailable</h1>
          <p>{error}</p>
          <Link className="button" href="/">Back to shop</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <Link className="brand admin-sidebar-brand" href="/" aria-label="ShopEasy storefront">
            <span className="brand-mark" aria-hidden="true">s</span>
            <span>ShopEasy<small>STORE ADMIN</small></span>
          </Link>
          <span className="admin-sidebar-label">WORKSPACE</span>
          <nav className="admin-sidebar-nav" aria-label="Admin dashboard navigation">
            <a className="active" href="#overview"><span aria-hidden="true">▦</span> Overview</a>
            <a href="#products"><span aria-hidden="true">◇</span> Products <span className="admin-nav-count">{products.length}</span></a>
            <a href="#orders"><span aria-hidden="true">▤</span> Customer orders <span className="admin-nav-count">{orders.length}</span></a>
          </nav>
          <div className="admin-sidebar-note">
            <span className="admin-sidebar-note-icon" aria-hidden="true">✦</span>
            <strong>Your shop, at a glance</strong>
            <p>Keep your catalog fresh and every order moving.</p>
          </div>
          <div className="admin-sidebar-actions">
            <Link className="admin-sidebar-shop-link" href="/"><span aria-hidden="true">↗</span> View storefront</Link>
            <button className="admin-sidebar-signout" type="button" onClick={handleSignOut}>
              <span aria-hidden="true">⇥</span> Sign out
            </button>
          </div>
        </aside>

        <div className="admin-main-shell">
          <div className="admin-content" id="overview">
            <section className="admin-welcome">
              <div>
                <span className="storefront-section-kicker">SHOP MANAGEMENT</span>
                <h1>Good day, admin <span aria-hidden="true">✦</span></h1>
                <p>Here’s what’s happening with your shop today.</p>
              </div>
            </section>

            <section className="admin-summary" aria-label="Shop overview">
              <article className="admin-summary-card">
                <span className="admin-summary-icon products-icon" aria-hidden="true">◇</span>
                <span className="admin-summary-label">Total products</span>
                <strong>{products.length}</strong>
                <span className="admin-summary-caption">{products.filter((product) => product.is_active === 1).length} currently published</span>
              </article>
              <article className="admin-summary-card">
                <span className="admin-summary-icon orders-icon" aria-hidden="true">▤</span>
                <span className="admin-summary-label">Customer orders</span>
                <strong>{orders.length}</strong>
                <span className="admin-summary-caption">Latest 200 orders</span>
              </article>
              <article className="admin-summary-card">
                <span className="admin-summary-icon pending-icon" aria-hidden="true">◷</span>
                <span className="admin-summary-label">Need attention</span>
                <strong>{orders.filter((order) => order.status === "pending").length}</strong>
                <span className="admin-summary-caption">Orders awaiting processing</span>
              </article>
            </section>

            {(error || notice) && (
              <p className={error ? "admin-feedback error" : "admin-feedback"} role={error ? "alert" : "status"}>
                {error || notice}
              </p>
            )}

            <section className="admin-panel" id="products">
              <div className="admin-panel-heading">
                <div>
                  <span className="storefront-section-kicker">YOUR CATALOG</span>
                  <h2>Products</h2>
                  <p>Add products or update what customers see in the shop.</p>
                </div>
                <a className="admin-panel-anchor" href="#product-form">Add a product <span aria-hidden="true">＋</span></a>
              </div>

              <form ref={productFormRef} className="admin-product-form" id="product-form" onSubmit={handleSaveProduct}>
                <h3>{productForm.id ? "Edit product" : "Add a product"}</h3>
                <div className="admin-form-grid">
                  <label>
                    Product name
                    <input
                      name="product-name"
                      required
                      maxLength={255}
                      value={productForm.name}
                      onChange={(event) => {
                        const name = event.target.value;
                        setProductForm((current) => ({
                          ...current,
                          name,
                          slug: current.id ? current.slug : slugify(name),
                        }));
                      }}
                      placeholder="Product name"
                    />
                  </label>
                  <label>
                    Product slug
                    <input
                      required
                      maxLength={120}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      value={productForm.slug}
                      onChange={(event) => setProductForm((current) => ({ ...current, slug: event.target.value }))}
                      placeholder="product-name"
                    />
                  </label>
                  <label>
                    Category
                    <input
                      required
                      maxLength={100}
                      value={productForm.category}
                      onChange={(event) => setProductForm((current) => ({ ...current, category: event.target.value }))}
                      placeholder="Home & living"
                    />
                  </label>
                  <label>
                    Price (PHP)
                    <input
                      required
                      min="0.01"
                      max="99999999.99"
                      step="0.01"
                      type="number"
                      value={productForm.price}
                      onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))}
                      placeholder="0.00"
                    />
                  </label>
                  <label>
                    Stock quantity
                    <input
                      required
                      min="0"
                      max="4294967295"
                      step="1"
                      type="number"
                      value={productForm.stock_quantity}
                      onChange={(event) => setProductForm((current) => ({ ...current, stock_quantity: event.target.value }))}
                      placeholder="0"
                    />
                  </label>
                  <label className="admin-description-field">
                    Description
                    <textarea
                      required
                      maxLength={5000}
                      rows={2}
                      value={productForm.description}
                      onChange={(event) => setProductForm((current) => ({ ...current, description: event.target.value }))}
                      placeholder="A short product description"
                    />
                  </label>
                </div>
                <div className="admin-image-upload">
                  <label className="admin-image-picker">
                    Product image <span>Optional · JPG, PNG, or WebP · up to 5 MB</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const selectedFile = event.target.files?.[0] ?? null;
                        setImageFile(selectedFile);
                        setImagePreview(selectedFile ? URL.createObjectURL(selectedFile) : "");
                        setError("");
                      }}
                    />
                  </label>
                  {(imagePreview || productForm.image_url) && (
                    <div className="admin-image-preview">
                      <Image
                        src={imagePreview || productForm.image_url || ""}
                        alt="Product image preview"
                        fill
                        sizes="96px"
                      />
                      <button
                        type="button"
                        aria-label="Remove selected image"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview("");
                          setProductForm((current) => ({ ...current, image_url: null }));
                        }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
                <div className="admin-form-actions">
                  <button className="button" type="submit" disabled={savingProduct}>
                    {savingProduct ? "Saving…" : productForm.id ? "Save changes" : "Add product"}
                  </button>
                  {productForm.id && (
                    <button className="admin-secondary-button" type="button" onClick={() => {
                      setProductForm(emptyForm);
                      setImageFile(null);
                      setImagePreview("");
                    }}>
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Shop status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <span className="admin-product-cell">
                            {product.image_url ? (
                              <span className="admin-product-thumbnail">
                                <Image src={product.image_url} alt="" fill sizes="42px" />
                              </span>
                            ) : <span className="admin-product-thumbnail-placeholder" aria-hidden="true">◇</span>}
                            <span><strong>{product.name}</strong><span className="admin-table-subtext">{product.slug}</span></span>
                          </span>
                        </td>
                        <td>{product.category}</td>
                        <td>{priceFormatter.format(product.price)}</td>
                        <td>{product.stock_quantity === 0 ? <span className="admin-status inactive">Out of stock</span> : product.stock_quantity}</td>
                        <td><span className={`admin-status ${product.is_active === 1 ? "active" : "inactive"}`}>{product.is_active === 1 ? "Published" : "Hidden"}</span></td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              className="admin-secondary-button"
                              type="button"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => startEditing(product)}
                            >
                              Edit
                            </button>
                            <button className="admin-secondary-button" type="button" onClick={() => void handleProductVisibility(product)}>
                              {product.is_active === 1 ? "Hide" : "Publish"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && <tr><td colSpan={6}>No products yet. Add one above to get started.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="admin-panel" id="orders">
              <div className="admin-panel-heading">
                <div>
                  <span className="storefront-section-kicker">FULFILLMENT</span>
                  <h2>Customer orders</h2>
                  <p>Review delivery details and update each order’s status.</p>
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table admin-orders-table">
                  <thead>
                    <tr><th>Order</th><th>Customer</th><th>Items</th><th>Delivery address</th><th>Total</th><th>Status</th><th>Update</th></tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.order_number}>
                        <td><strong>#{order.order_number}</strong><span className="admin-table-subtext">{formatDate(order.created_at)}</span></td>
                        <td><strong>{order.customer_name}</strong><span className="admin-table-subtext">{order.customer_email}</span></td>
                        <td>{order.product_names || "ShopEasy order"}</td>
                        <td>{order.delivery_address}</td>
                        <td>{priceFormatter.format(order.total_amount)}</td>
                        <td>
                          <select
                            aria-label={`Status for order ${order.order_number}`}
                            value={orderStatusEdits[order.order_number] ?? order.status}
                            onChange={(event) => setOrderStatusEdits((current) => ({
                              ...current,
                              [order.order_number]: event.target.value,
                            }))}
                          >
                            {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                          </select>
                        </td>
                        <td>
                          <button className="admin-secondary-button" type="button" onClick={() => void handleOrderStatus(order)}>
                            Save status
                          </button>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && <tr><td colSpan={7}>No customer orders yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <footer className="admin-footer">
              <span>ShopEasy admin tools</span>
              <Link href="/">Return to the shop</Link>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
