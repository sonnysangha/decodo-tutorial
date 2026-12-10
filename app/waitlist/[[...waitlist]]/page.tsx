import { Waitlist } from "@clerk/nextjs";
import { Suspense } from "react";

export default function WaitlistPage() {
  return (
    <main className="grid flex-1 place-items-center px-4 py-16">
      <Suspense>
        <Waitlist />
      </Suspense>
    </main>
  );
}
