import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Flame } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../api/client";
import { ErrorBanner } from "../ErrorBanner";
import { Spinner } from "../Spinner";
import { detectBrowserTimezone, listTimezones } from "../../lib/timezones";
import { PasswordInput } from "./password-input";
import { InteractiveHoverButton } from "./interactive-hover-button";

/**
 * Full-screen, two-column signup experience. Wires directly into the
 * existing auth stack (useAuth().register -> POST /api/auth/register) —
 * there is no separate/fake signup flow here, this *is* the registration
 * page's implementation.
 */
export function FullScreenSignup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const timezones = useMemo(() => listTimezones(), []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState(detectBrowserTimezone());

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validateEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    let valid = true;
    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address.");
      valid = false;
    } else {
      setEmailError(null);
    }

    // Mirrors the backend's own rule (Zod: password.min(8)) so the UX matches
    // what the server will actually accept — the backend remains authoritative.
    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      valid = false;
    } else {
      setPasswordError(null);
    }

    if (!valid) return;

    setLoading(true);
    try {
      await register(email, password, timezone);
      navigate("/");
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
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
          <h2 className="text-2xl font-semibold tracking-tight text-white">Create your account</h2>
          <p className="mt-1 text-sm text-zinc-500">Start your habit journey today</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            <ErrorBanner message={formError} />

            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-sm text-zinc-300">
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "signup-email-error" : undefined}
                className={`w-full rounded-lg border bg-zinc-900 px-3 py-2.5 text-sm text-white shadow-sm transition placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
                  emailError ? "border-red-500/60 focus:border-red-500" : "border-zinc-700 focus:border-indigo-500"
                }`}
              />
              {emailError && (
                <p id="signup-email-error" className="mt-1 text-xs text-red-400">
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-password" className="mb-1.5 block text-sm text-zinc-300">
                Password
              </label>
              <PasswordInput
                id="signup-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                invalid={Boolean(passwordError)}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "signup-password-error" : "signup-password-hint"}
              />
              {passwordError ? (
                <p id="signup-password-error" className="mt-1 text-xs text-red-400">
                  {passwordError}
                </p>
              ) : (
                <p id="signup-password-hint" className="mt-1 text-xs text-zinc-500">
                  At least 8 characters.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-timezone" className="mb-1.5 block text-sm text-zinc-300">
                Timezone
              </label>
              <select
                id="signup-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-zinc-500">
                Used to determine your local calendar day for streaks.
              </p>
            </div>

            <InteractiveHoverButton
              type="submit"
              disabled={loading}
              className="mt-1 w-full justify-center"
            >
              {loading && <Spinner className="h-4 w-4" />}
              Create account
            </InteractiveHoverButton>

            <p className="text-center text-sm text-zinc-500">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-indigo-400 hover:text-indigo-300">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
