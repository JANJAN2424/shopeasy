"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(
      isRegister
        ? "Account creation is not connected yet. Please check back soon."
        : "Sign-in is not connected yet. Please check back soon.",
    );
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
            {isRegister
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

            <button className="button auth-submit" type="submit">
              {isRegister ? "Create account" : "Log in"}
              <span aria-hidden="true">→</span>
            </button>
            {message && <p className="auth-message" role="status">{message}</p>}
          </form>

          <p className="auth-switch">
            {isRegister ? "Already have an account? " : "New to ShopEasy? "}
            <Link href={isRegister ? "/login" : "/register"}>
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
