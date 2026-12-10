import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <main className="grid flex-1 place-items-center px-4 py-16">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  );
}
