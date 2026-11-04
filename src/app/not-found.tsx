import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background">
      <h2 className="text-2xl font-bold">404 — Page Not Found</h2>
      <Link href="/" className="text-sm underline text-primary">
        Return Home
      </Link>
    </div>
  );
}
