import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  History as HistoryIcon,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  createCheckIn,
  deleteCheckIn,
  deleteHabit,
  fetchCheckIns,
  updateHabit,
} from "../api/habits";
import { api } from "../api/client";
import type { CheckIn, Habit } from "../api/types";
import { extractErrorMessage } from "../api/client";
import { Calendar } from "../components/Calendar";
import { ErrorBanner } from "../components/ErrorBanner";
import { Spinner } from "../components/Spinner";
import { StreakCounter } from "../components/StreakCounter";
import { InteractiveHoverButton } from "../components/ui/interactive-hover-button";
import { useAuth } from "../context/AuthContext";
import { formatLocalDay, todayInTimezone, utcInstantToLocalDay } from "../lib/localDay";

const CELEBRATION_MS = 1300;

export function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [habit, setHabit] = useState<Habit | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIn[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [backfillDate, setBackfillDate] = useState("");
  const [backfillError, setBackfillError] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);

  const [checkingIn, setCheckingIn] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    return () => {
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    };
  }, []);

  function triggerCelebration() {
    if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    setCelebrating(true);
    celebrationTimer.current = setTimeout(() => {
      setCelebrating(false);
      celebrationTimer.current = undefined;
    }, CELEBRATION_MS);
  }

  async function load() {
    if (!id) return;
    try {
      setError(null);
      const [habitRes, checkInsRes] = await Promise.all([
        api.get<{ habit: Habit }>(`/habits/${id}`),
        fetchCheckIns(id),
      ]);
      setHabit(habitRes.data.habit);
      setName(habitRes.data.habit.name);
      setDescription(habitRes.data.habit.description ?? "");
      setCheckIns(checkInsRes);
    } catch (err) {
      setError(extractErrorMessage(err, "Habit not found."));
    }
  }

  async function handleCheckInToday() {
    if (!id) return;
    setCheckingIn(true);
    setError(null);
    const previousStreak = habit?.currentStreak ?? 0;
    try {
      const { checkIn, habit: updated } = await createCheckIn(id);
      setHabit(updated);
      setCheckIns((prev) => (prev ? [checkIn, ...prev] : [checkIn]));
      if (updated.currentStreak > previousStreak) {
        triggerCelebration();
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleBackfill(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setBackfillError(null);
    if (!backfillDate) {
      setBackfillError("Choose a date.");
      return;
    }
    setBackfilling(true);
    const previousStreak = habit?.currentStreak ?? 0;
    try {
      const { checkIn, habit: updated } = await createCheckIn(id, backfillDate);
      setHabit(updated);
      setCheckIns((prev) =>
        prev ? [checkIn, ...prev].sort((a, b) => (a.localDay < b.localDay ? 1 : -1)) : [checkIn]
      );
      setBackfillDate("");
      if (updated.currentStreak > previousStreak) {
        triggerCelebration();
      }
    } catch (err) {
      setBackfillError(extractErrorMessage(err));
    } finally {
      setBackfilling(false);
    }
  }

  async function handleDeleteCheckIn(checkInId: string) {
    if (!id) return;
    setError(null);
    try {
      const updated = await deleteCheckIn(id, checkInId);
      setHabit(updated);
      setCheckIns((prev) => prev?.filter((c) => c.id !== checkInId) ?? null);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setSavingEdit(true);
    setError(null);
    try {
      const updated = await updateHabit(id, { name: name.trim(), description: description.trim() });
      setHabit(updated);
      setEditing(false);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteHabit() {
    if (!id) return;
    if (!confirm("Delete this habit and all of its check-ins? This cannot be undone.")) return;
    try {
      await deleteHabit(id);
      navigate("/");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  if (error && !habit) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} />
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to habits
        </Link>
      </div>
    );
  }

  if (!habit) {
    return (
      <div className="flex justify-center py-24 text-zinc-600">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const today = user ? todayInTimezone(user.timezone) : undefined;
  const habitCreatedDay = user ? utcInstantToLocalDay(habit.createdAt, user.timezone) : undefined;
  const noBackfillableDays = Boolean(habitCreatedDay && today && habitCreatedDay >= today);
  const checkedInDays = new Set((checkIns ?? []).map((c) => c.localDay));

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to habits
      </Link>

      <div className="mb-6">
        <ErrorBanner message={error} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-6 lg:col-span-2">
          {/* Habit header card */}
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 shadow-lg shadow-black/20 backdrop-blur-xl sm:p-8">
            {editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-lg font-semibold text-white shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description (optional)"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <div className="flex gap-2">
                  <InteractiveHoverButton type="submit" disabled={savingEdit}>
                    Save
                  </InteractiveHoverButton>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {habit.name}
                  </h1>
                  {habit.description && <p className="mt-1.5 text-zinc-400">{habit.description}</p>}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600">
                    <Clock className="h-3.5 w-3.5" />
                    Created {habitCreatedDay ? formatLocalDay(habitCreatedDay) : "—"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => setEditing(true)}
                    className="flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                  <button
                    onClick={handleDeleteHabit}
                    className="flex items-center gap-1.5 rounded-full border border-red-500/30 px-3 py-1.5 text-sm font-medium text-red-400 transition hover:border-red-500/60 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6">
              {habit.completedToday ? (
                <span className="flex w-fit items-center justify-center gap-2 rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-300">
                  <Check className="h-4 w-4" />
                  Done today
                </span>
              ) : (
                <InteractiveHoverButton onClick={handleCheckInToday} disabled={checkingIn}>
                  {checkingIn && <Spinner className="h-4 w-4" />}
                  Check in for today
                </InteractiveHoverButton>
              )}
            </div>
          </div>

          {/* Streak counter */}
          {today && (
            <StreakCounter
              habit={habit}
              checkIns={checkIns}
              todayLocalDay={today}
              celebrating={celebrating}
            />
          )}

          {/* Backfill card */}
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 shadow-lg shadow-black/20 backdrop-blur-xl sm:p-8">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300">
                <CalendarPlus className="h-4 w-4" />
              </span>
              <h2 className="text-base font-semibold text-white">Backfill a past date</h2>
            </div>
            <ErrorBanner message={backfillError} />
            {noBackfillableDays ? (
              <p className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-500">
                This habit was created today, so there's no earlier date to backfill yet. Check
                back tomorrow.
              </p>
            ) : (
              <form
                onSubmit={handleBackfill}
                className="mt-2 flex flex-col items-start gap-4 sm:flex-row sm:items-start"
              >
                <Calendar
                  value={backfillDate}
                  onChange={setBackfillDate}
                  minDate={habitCreatedDay}
                  maxDate={today}
                  todayDate={today ?? ""}
                  markedDates={checkedInDays}
                />
                <div className="flex flex-col gap-2 sm:pt-1">
                  <InteractiveHoverButton type="submit" disabled={backfilling || !backfillDate}>
                    {backfilling && <Spinner className="h-4 w-4" />}
                    Add check-in
                  </InteractiveHoverButton>
                  <p className="max-w-[16rem] text-xs text-zinc-600">
                    Dates before this habit was created, in your local future, or already checked
                    in are rejected by the server and disabled above.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* History timeline */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 shadow-lg shadow-black/20 backdrop-blur-xl sm:p-8 lg:sticky lg:top-20">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300">
              <HistoryIcon className="h-4 w-4" />
            </span>
            <h2 className="text-base font-semibold text-white">History</h2>
          </div>

          {checkIns === null && (
            <div className="flex justify-center py-8 text-zinc-600">
              <Spinner className="h-5 w-5" />
            </div>
          )}
          {checkIns !== null && checkIns.length === 0 && (
            <p className="py-4 text-sm text-zinc-500">No check-ins yet.</p>
          )}

          <ul className="max-h-[28rem] overflow-y-auto pr-1">
            {checkIns?.map((c, i) => (
              <li key={c.id} className="group flex gap-3 rounded-lg px-2 transition hover:bg-zinc-800/60">
                <span className="relative flex shrink-0 flex-col items-center pt-3.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white" />
                  {i < checkIns.length - 1 && <span className="h-6 w-px bg-zinc-800" aria-hidden />}
                </span>
                <span className="flex-1 py-3 text-sm font-medium text-zinc-300">
                  {formatLocalDay(c.localDay)}
                </span>
                <button
                  onClick={() => handleDeleteCheckIn(c.id)}
                  title="Remove check-in"
                  className="my-auto rounded-md p-1.5 text-zinc-600 opacity-70 transition hover:bg-red-500/10 hover:text-red-400 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
