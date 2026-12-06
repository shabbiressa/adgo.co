'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & {digest?: string};
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-6 text-[#161412] antialiased">
        <div className="w-full max-w-md rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center shadow-sm">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#9A6F42]">
            ADGO Digital
          </p>
          <h1 className="mt-3 text-xl font-bold text-[#161412]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#4A453F]">
            An unexpected error interrupted this page. Please try reloading.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
