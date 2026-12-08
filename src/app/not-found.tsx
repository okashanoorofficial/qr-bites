import Link from "next/link";
import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-primary">
        <Compass className="h-7 w-7" aria-hidden />
      </div>

      <h1 className="mt-5 text-3xl font-bold text-foreground">
        This page wandered off
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The link may be old, or this table&apos;s QR code may have been
        replaced. Head back to the start and scan the QR on your table again.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/">Back to start</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/kitchen">Kitchen board</Link>
        </Button>
      </div>
    </main>
  );
}
