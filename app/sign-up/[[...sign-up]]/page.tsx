import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

// Invitation links land here; <SignUp /> reads the invitation ticket from the URL.
export default function SignUpPage() {
  return (
    <main className="grid flex-1 place-items-center px-4 py-16">
      <Suspense>
        <SignUp />
      </Suspense>
    </main>
  );
}
