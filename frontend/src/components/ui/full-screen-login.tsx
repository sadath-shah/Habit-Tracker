import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Flame } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../api/client";
import { ErrorBanner } from "../ErrorBanner";
import { Spinner } from "../Spinner";
import { PasswordInput } from "./password-input";
import { InteractiveHoverButton } from "./interactive-hover-button";

/**
 * Full-screen login. Wires directly into the existing auth stack
 * (useAuth().login -> POST /api/auth/login) — no separate/fake login flow.
 *
 * No explicit navigation on success: once `login()` resolves, `user`
 * becomes truthy in AuthContext and `PublicOnlyRoute` reactively redirects
 * to "/". The welcome transition is mounted app-wide (see App.tsx), not
 * here, so it can cover that redirect regardless of timing — this
 * component doesn't need to know about it at all.
 */
export function FullScreenLogin() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotNote, setForgotNote] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password."));
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-950/70 shadow-2xl shadow-black/40 backdrop-blur-2xl md:flex-row">
        {/* Brand panel */}
        <div className="relative flex flex-col justify-between border-b border-zinc-800 bg-black p-8 sm:p-10 md:w-1/2 md:border-b-0 md:border-r md:p-12">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 ring-1 ring-inset ring-zinc-700">
            <Flame className="h-5 w-5 text-indigo-400" strokeWidth={2.25} />
          </span>

          <div className="mt-10 md:mt-auto">
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
              Build better habits.
              <br />
              Stay consistent.
            </h1>
            <p className="mt-3 max-w-sm text-sm text-zinc-500">
              HabitFlow is here to help you every step of the way.
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex flex-col justify-center p-8 sm:p-10 md:w-1/2 md:p-12">
          <h2 className="text-2xl font-semibold tracking-tight text-white">Welcome back</h2>
          <p className="mt-1 text-sm text-zinc-500">Sign in to your HabitFlow account</p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <ErrorBanner message={error} />

            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm text-zinc-300">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white shadow-sm transition placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm text-zinc-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNote((v) => !v)}
                  className="text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="login-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {forgotNote && (
                <p className="mt-1.5 text-xs text-zinc-500">
                  Password reset isn't available yet — this is a placeholder for a future release.
                </p>
              )}
            </div>

            <InteractiveHoverButton
              type="submit"
              disabled={loading}
              className="mt-1 w-full justify-center"
            >
              {loading && <Spinner className="h-4 w-4" />}
              Sign In
            </InteractiveHoverButton>

            <p className="text-center text-sm text-zinc-500">
              Don't have an account?{" "}
              <Link to="/register" className="font-medium text-indigo-400 hover:text-indigo-300">
                Sign up
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
