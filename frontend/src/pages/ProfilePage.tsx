import { Clock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/Spinner";

/**
 * Reads the authenticated user straight from AuthContext, which is already
 * populated from GET /api/auth/me on load. No new backend endpoint was
 * needed — the existing session endpoint already returns email + timezone.
 */
export function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="flex justify-center py-24 text-zinc-600">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 text-zinc-300">
          <User className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Profile</h1>
          <p className="text-sm text-zinc-500">Your HabitFlow account information.</p>
        </div>
      </div>

      <div className="mt-8 divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800/80 bg-zinc-900/70 shadow-lg shadow-black/20 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400">
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs uppercase tracking-wide text-zinc-500">Email</div>
              <div className="mt-0.5 text-sm font-medium text-white">{user.email}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs uppercase tracking-wide text-zinc-500">Timezone</div>
              <div className="mt-0.5 text-sm font-medium text-white">{user.timezone}</div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-zinc-600">
        Your timezone determines the local calendar day used for every streak and check-in.
      </p>
    </div>
  );
}
