"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { postShopApi } from "../lib/shop-api";

type AuthFormProps = {
  mode: "login" | "register";
  orderProduct?: string;
};

export default function AuthForm({ mode, orderProduct }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    let authenticated = false;
    let destination = "/dashboard";

    try {
      if (isRegister) {
        await postShopApi("register", {
          first_name: formData.get("firstName"),
          last_name: formData.get("lastName"),
          email: formData.get("email"),
          password: formData.get("password"),
          password_confirmation: formData.get("passwordConfirmation"),
          phone: formData.get("phone"),
          street_address: formData.get("streetAddress"),
          address_line_2: formData.get("addressLine2"),
          city: formData.get("city"),
          province: formData.get("province"),
          postal_code: formData.get("postalCode"),
        });
      } else {
        const result = await postShopApi("login", {
          email: formData.get("email"),
          password: formData.get("password"),
        });
        const user = result.user;
        destination = typeof user === "object" && user !== null && "role" in user && user.role === "admin"
          ? "/admin"
          : "/dashboard";
      }

      authenticated = true;

      if (orderProduct) {
        try {
          const result = await postShopApi("orders", { product_slug: orderProduct });
          const order = result.order;
          const orderNumber = typeof order === "object" && order !== null && "order_number" in order
            && typeof order.order_number === "string"
            ? order.order_number
            : "";
          setMessage(orderNumber ? `Order ${orderNumber} placed successfully.` : "Your order was placed successfully.");
          router.push(destination);
        } catch (error) {
          const reason = error instanceof Error ? error.message : "Please try again.";
          setMessage(`${isRegister ? "Account created" : "Signed in"}, but the order was not placed: ${reason}`);
        }
      } else {
        router.push(destination);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Please try again.";
      setMessage(authenticated ? `Your account is ready, but the order was not placed: ${reason}` : reason);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" href="/" aria-label="ShopEasy home">
          <span className="brand-mark" aria-hidden="true">s</span>
          ShopEasy
        </Link>
        <div className="auth-aside-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> Make room for good things</span>
          <h2>{isRegister ? "Your next favorite thing is waiting." : "Welcome back to the good stuff."}</h2>
          <p>
            {isRegister
              ? "Create your account and make everyday shopping feel a little more special."
              : "Pick up where you left off and find something lovely for your everyday."}
          </p>
        </div>
        <div className="auth-aside-decoration" aria-hidden="true" />
        <span className="auth-aside-note">Thoughtful finds. A smoother kind of shopping.</span>
      </aside>

      <section className="auth-main">
        <div className="auth-card">
          <Link className="brand mobile-brand" href="/" aria-label="ShopEasy home">
            <span className="brand-mark" aria-hidden="true">s</span>
            ShopEasy
          </Link>
          <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
          <p className="auth-intro">
            {orderProduct
              ? isRegister
                ? "Create your account and add a delivery address to place this order."
                : "Sign in to place your order."
              : isRegister
                ? "Join ShopEasy for thoughtful finds and a simpler way to shop."
                : "Sign in to pick up right where you left off."}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <div className="field-row">
                <div className="field">
                  <label htmlFor="first-name">First name</label>
                  <input id="first-name" name="firstName" autoComplete="given-name" placeholder="Jamie" required />
                </div>
                <div className="field">
                  <label htmlFor="last-name">Last name</label>
                  <input id="last-name" name="lastName" autoComplete="family-name" placeholder="Taylor" required />
                </div>
              </div>
            )}

            {isRegister && (
              <>
                <div className="auth-form-section-label">
                  <strong>Delivery address</strong>
                  <span>We’ll need this to deliver your order.</span>
                </div>
                <div className="field">
                  <label htmlFor="street-address">Street address</label>
                  <input
                    id="street-address"
                    name="streetAddress"
                    autoComplete="street-address"
                    placeholder="House number and street"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="address-line-2">Apartment, suite, etc. <span>(optional)</span></label>
                  <input
                    id="address-line-2"
                    name="addressLine2"
                    autoComplete="address-line2"
                    placeholder="Unit or floor"
                  />
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="city">City / municipality</label>
                    <input id="city" name="city" autoComplete="address-level2" placeholder="Quezon City" required />
                  </div>
                  <div className="field">
                    <label htmlFor="province">Province</label>
                    <input id="province" name="province" autoComplete="address-level1" placeholder="Metro Manila" required />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="postal-code">Postal code</label>
                    <input id="postal-code" name="postalCode" autoComplete="postal-code" inputMode="numeric" placeholder="1100" required />
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Mobile number</label>
                    <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+63 912 345 6789" required />
                  </div>
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="field">
              <div className="form-row">
                <label htmlFor="password">Password</label>
                {!isRegister && (
                  <button
                    className="text-link text-link-button"
                    type="button"
                    onClick={() => setMessage("Password reset is not connected yet.")}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                minLength={isRegister ? 8 : undefined}
                required
              />
            </div>

            {isRegister && (
              <div className="field">
                <label htmlFor="password-confirmation">Confirm password</label>
                <input
                  id="password-confirmation"
                  name="passwordConfirmation"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  minLength={8}
                  required
                />
              </div>
            )}

            {isRegister ? (
              <label className="checkbox-label">
                <input type="checkbox" name="offers" />
                Send me occasional offers and updates
              </label>
            ) : (
              <label className="checkbox-label">
                <input type="checkbox" name="remember" />
                Keep me signed in
              </label>
            )}

            <button className="button auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Please wait..."
                : orderProduct
                  ? isRegister ? "Create account & place order" : "Log in & place order"
                  : isRegister ? "Create account" : "Log in"}
              <span aria-hidden="true">→</span>
            </button>
            {message && <p className="auth-message" role="status">{message}</p>}
          </form>

          <p className="auth-switch">
            {isRegister ? "Already have an account? " : "New to ShopEasy? "}
            <Link href={`${isRegister ? "/login" : "/register"}${orderProduct ? `?product=${encodeURIComponent(orderProduct)}` : ""}`}>
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>
          {isRegister && (
            <p className="auth-legal">
              By creating an account, you agree to our Terms of Service and Privacy Policy.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
