"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

async function handleSignIn(provider: "guest" | "google") {
  const { signIn } = await import("next-auth/react");
  await signIn(provider, { callbackUrl: "/feed" });
}

export function SignInPanel({
  allowGoogle,
  showBuildersLink = false,
}: {
  allowGoogle: boolean;
  showBuildersLink?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => void handleSignIn("guest")}>
        Explore as Guest
      </Button>
      {allowGoogle ? (
        <Button variant="secondary" onClick={() => void handleSignIn("google")}>
          Sign in with Google
        </Button>
      ) : null}
      {showBuildersLink ? (
        <Button variant="ghost" asChild>
          <Link href="#builders">For Builders</Link>
        </Button>
      ) : null}
      {!allowGoogle ? (
        <p className="w-full pt-1 text-sm leading-6 text-slate-500">
          Google OAuth is wired in the app. Add `GOOGLE_CLIENT_ID` and
          `GOOGLE_CLIENT_SECRET` to enable the real sign-in path.
        </p>
      ) : null}
    </div>
  );
}
