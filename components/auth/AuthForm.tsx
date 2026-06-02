"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

type AuthMode = "login" | "register";

type AuthFormProps = {
  onAuthSuccess?: (email: string) => void;
  userEmail?: string;
};

const usernamePattern = /^[a-z0-9_]{3,24}$/;

function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function AuthForm({ onAuthSuccess, userEmail }: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    const normalizedUsername = normalizeUsername(username);

    if (mode === "register" && !usernamePattern.test(normalizedUsername)) {
      setError("Username must be 3-24 characters using lowercase letters, numbers, or underscores.");
      setIsSubmitting(false);
      return;
    }

    if (mode === "register" && password !== passwordConfirmation) {
      setError("Passwords do not match.");
      setIsSubmitting(false);
      return;
    }

    const authResult =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                display_name: normalizedUsername,
                username: normalizedUsername,
              },
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          });

    setIsSubmitting(false);

    if (authResult.error) {
      setError(authResult.error.message);
      return;
    }

    if (mode === "register" && authResult.data.user && authResult.data.session) {
      const { error: profileError } = await supabase.from("profiles").upsert(
        {
          display_name: normalizedUsername,
          id: authResult.data.user.id,
          username: normalizedUsername,
        },
        { onConflict: "id" },
      );

      if (profileError) {
        setError(profileError.message);
        return;
      }
    }

    if (mode === "register" && !authResult.data.session) {
      setMessage("Check your email to confirm your account.");
      return;
    }

    if (onAuthSuccess) {
      onAuthSuccess(authResult.data.user?.email ?? email);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function handleSignOut() {
    setError("");
    setMessage("");
    setIsSubmitting(true);

    const { error: signOutError } = await supabase.auth.signOut();

    setIsSubmitting(false);

    if (signOutError) {
      setError(signOutError.message);
      return;
    }

    router.refresh();
  }

  if (userEmail) {
    return (
      <section className="auth-panel" aria-label="Current session">
        <p className="auth-copy">Signed in as {userEmail}</p>
        {error ? <p className="auth-message error">{error}</p> : null}
        <button
          className="auth-submit"
          disabled={isSubmitting}
          onClick={handleSignOut}
          type="button"
        >
          {isSubmitting ? "Signing out..." : "Sign out"}
        </button>
      </section>
    );
  }

  return (
    <section className="auth-panel" aria-label="Login and registration">
      <div className="auth-tabs">
        <button
          className={`auth-tab${mode === "login" ? " active" : ""}`}
          onClick={() => setMode("login")}
          type="button"
        >
          Login
        </button>
        <button
          className={`auth-tab${mode === "register" ? " active" : ""}`}
          onClick={() => setMode("register")}
          type="button"
        >
          Register
        </button>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Email</span>
          <input
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        {mode === "register" ? (
          <label className="auth-field">
            <span>Username</span>
            <input
              autoComplete="username"
              maxLength={24}
              minLength={3}
              onChange={(event) => setUsername(event.target.value)}
              pattern="[a-zA-Z0-9_]+"
              required
              type="text"
              value={username}
            />
          </label>
        ) : null}
        <label className="auth-field">
          <span>Password</span>
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={6}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {mode === "register" ? (
          <label className="auth-field">
            <span>Confirm password</span>
            <input
              autoComplete="new-password"
              minLength={6}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              required
              type="password"
              value={passwordConfirmation}
            />
          </label>
        ) : null}
        {error ? <p className="auth-message error">{error}</p> : null}
        {message ? <p className="auth-message">{message}</p> : null}
        <button className="auth-submit" disabled={isSubmitting} type="submit">
          {isSubmitting
            ? mode === "login"
              ? "Logging in..."
              : "Registering..."
            : mode === "login"
              ? "Login"
              : "Create account"}
        </button>
      </form>
    </section>
  );
}
