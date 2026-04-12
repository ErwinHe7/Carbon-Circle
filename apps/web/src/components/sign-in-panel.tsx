"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function SignInPanel({
  allowGoogle,
  showBuildersLink = false,
}: {
  allowGoogle: boolean;
  showBuildersLink?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => signIn("guest", { callbackUrl: "/feed" })}>
        Explore as Guest
      </Button>
      {allowGoogle ? (
        <Button variant="secondary" onClick={() => signIn("google", { callbackUrl: "/feed" })}>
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
