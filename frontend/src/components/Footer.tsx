import { Flame } from "lucide-react";

function FooterLink({ children }: { children: string }) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className="text-zinc-500 transition hover:text-zinc-200"
    >
      {children}
    </a>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center gap-3 px-4 py-8 text-center sm:flex-row sm:justify-between sm:gap-4 sm:px-6 sm:text-left lg:px-10">
        <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 ring-1 ring-inset ring-zinc-700">
            <Flame className="h-3.5 w-3.5 text-indigo-400" strokeWidth={2.5} />
          </span>
          <span className="text-sm font-semibold text-zinc-100">HabitFlow</span>
          <span className="hidden text-zinc-700 sm:inline">·</span>
          <span className="text-xs text-zinc-500 sm:text-sm">
            Build consistency, one day at a time.
          </span>
        </div>

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-5">
          <nav className="flex items-center gap-4 text-sm font-medium">
            <FooterLink>About</FooterLink>
            <FooterLink>Privacy</FooterLink>
          </nav>
          <span className="hidden text-zinc-700 sm:inline">·</span>
          <p className="text-xs text-zinc-600">© 2026 HabitFlow</p>
        </div>
      </div>
    </footer>
  );
}
