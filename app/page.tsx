import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4">
      <main className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
          NIFTY Options Analytics
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Open the dashboard to view market context, wall levels, ATM activity,
          OI history, and cluster events.
        </p>
        <div className="mt-5">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-xl bg-zinc-100 px-4 py-2 text-sm font-medium text-black hover:bg-white"
          >
            Go to Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
