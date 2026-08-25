import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { createHabit, createCheckIn, fetchHabits } from "../api/habits";
import type { Habit } from "../api/types";
import { extractErrorMessage } from "../api/client";
import { HabitCard } from "../components/HabitCard";
import { ErrorBanner } from "../components/ErrorBanner";
import { Spinner } from "../components/Spinner";
import { InteractiveHoverButton } from "../components/ui/interactive-hover-button";
import { useAuth } from "../context/AuthContext";
import { CalendarCheck, Flame, ListChecks } from "lucide-react";

const CELEBRATION_MS = 1300;

export function DashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [habits, setHabits] = useState<Habit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  // The habit currently showing the celebration effect, if any. Owned and
  // timed entirely inside `handleCheckIn` below (a plain event handler, not
  // a useEffect) so it can't be double-triggered by React StrictMode's
  // dev-only effect-doubling, and cleared via a single ref-tracked timer so
  // two celebrations can never overlap.
  const [celebratingHabitId, setCelebratingHabitId] = useState<string | null>(null);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    };
  }, []);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    load();
  }, []);

  // Lets the navbar's "New Habit" link (/?new=1) open the form directly.
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setShowForm(true);
      searchParams.delete("new");
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function load() {
    try {
      setError(null);
      const data = await fetchHabits();
      setHabits(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError("Habit name is required.");
      return;
    }
    setCreating(true);
    try {
      const habit = await createHabit({ name: name.trim(), description: description.trim() });
      setHabits((prev) => (prev ? [...prev, habit] : [habit]));
      setName("");
      setDescription("");
      setShowForm(false);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleCheckIn(habitId: string) {
    setCheckingInId(habitId);
    setError(null);
    const previousStreak = habits?.find((h) => h.id === habitId)?.currentStreak ?? 0;
    try {
      const { habit } = await createCheckIn(habitId);
      setHabits((prev) => prev?.map((h) => (h.id === habitId ? habit : h)) ?? null);
      if (habit.currentStreak > previousStreak) {
        if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
        setCelebratingHabitId(habitId);
        celebrationTimer.current = setTimeout(() => {
          setCelebratingHabitId(null);
          celebrationTimer.current = undefined;
        }, CELEBRATION_MS);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCheckingInId(null);
    }
  }

  const stats = useMemo(() => {
    if (!habits) return null;
    const doneToday = habits.filter((h) => h.completedToday).length;
    const bestStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak), 0);
    return { total: habits.length, doneToday, bestStreak };
  }, [habits]);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Your habits</h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            {user?.timezone ? `Streaks measured by your local day in ${user.timezone}.` : "Streaks measured by your local day."}
          </p>
        </div>
        <InteractiveHoverButton onClick={() => setShowForm((v) => !v)} className="w-fit">
          {showForm ? "Cancel" : "New Habit"}
        </InteractiveHoverButton>
      </div>

      {stats && stats.total > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
          <StatChip icon={<ListChecks className="h-4 w-4" />} value={stats.total} label="Habits" />
          <StatChip icon={<CalendarCheck className="h-4 w-4" />} value={stats.doneToday} label="Done today" />
          <StatChip icon={<Flame className="h-4 w-4" />} value={stats.bestStreak} label="Best streak" />
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="animate-fade-in-up mt-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 shadow-lg shadow-black/20 backdrop-blur-xl"
        >
          <h2 className="text-sm font-semibold text-white">Create a new habit</h2>
          <ErrorBanner message={formError} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm text-zinc-300">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Drink water"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white shadow-sm transition placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-zinc-300">
                Description <span className="text-zinc-500">(optional)</span>
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 8 glasses a day"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white shadow-sm transition placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>
          <InteractiveHoverButton type="submit" disabled={creating} className="mt-5">
            {creating && <Spinner className="h-4 w-4" />}
            Create Habit
          </InteractiveHoverButton>
        </form>
      )}

      <div className="mt-8">
        <ErrorBanner message={error} />
      </div>

      {habits === null && (
        <div className="flex justify-center py-24 text-zinc-600">
          <Spinner className="h-6 w-6" />
        </div>
      )}

      {habits !== null && habits.length === 0 && (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-zinc-800 py-20 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-800 text-zinc-500">
            <Flame className="h-6 w-6" />
          </span>
          <p className="mt-4 text-base font-medium text-zinc-200">No habits yet</p>
          <p className="mt-1 text-sm text-zinc-500">Create your first one to start a streak.</p>
          <InteractiveHoverButton className="mt-5" onClick={() => setShowForm(true)}>
            New Habit
          </InteractiveHoverButton>
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {habits?.map((habit) => (
          <HabitCard
            key={habit.id}
            habit={habit}
            onCheckIn={handleCheckIn}
            checkingIn={checkingInId === habit.id}
            celebrating={celebratingHabitId === habit.id}
          />
        ))}
      </div>
    </div>
  );
}

function StatChip({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-xl border border-zinc-800/70 bg-zinc-900/60 px-3.5 py-2.5 backdrop-blur-xl">
      <div className="flex items-center gap-1.5 text-white">
        {icon}
        <span className="text-lg font-semibold tabular-nums">{value}</span>
      </div>
      <div className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</div>
    </div>
  );
}
