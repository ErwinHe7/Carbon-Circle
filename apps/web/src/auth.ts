import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { createSessionBridgeToken } from "@/lib/bridge";
import { serverApiBaseUrl } from "@/lib/runtime-config";

for (const envKey of ["AUTH_URL", "NEXTAUTH_URL", "NEXTAUTH_URL_INTERNAL", "VERCEL_URL"] as const) {
  if (process.env[envKey] === "") {
    delete process.env[envKey];
  }
}

const hostedAuthOrigin =
  process.env.AUTH_URL ??
  process.env.NEXTAUTH_URL ??
  process.env.VERCEL_PROJECT_PRODUCTION_URL ??
  process.env.VERCEL_BRANCH_URL ??
  process.env.VERCEL_URL;

if (hostedAuthOrigin && !process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = hostedAuthOrigin.startsWith("http")
    ? hostedAuthOrigin
    : `https://${hostedAuthOrigin}`;
}

async function syncUser(user: { email?: string | null; name?: string | null }) {
  if (!user.email) {
    return false;
  }

  const bridge = await createSessionBridgeToken({
    user: {
      email: user.email,
      name: user.name ?? user.email,
    },
    expires: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  });

  try {
    const response = await fetch(`${serverApiBaseUrl}/auth/sync`, {
      method: "POST",
      headers: {
        "x-internal-session": bridge,
      },
      cache: "no-store",
    });

    return response.ok;
  } catch {
    return false;
  }
}

const providers = [];
const googleClientId = process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID;
const googleClientSecret =
  process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET;

providers.push(
  CredentialsProvider({
    id: "guest",
    name: "Guest Preview",
    credentials: {},
    async authorize() {
      return {
        id: "guest-viewer",
        email: process.env.DEV_BYPASS_EMAIL ?? "demo@agenthuman.local",
        name: "Guest Viewer",
      };
    },
  }),
);

if (googleClientId && googleClientSecret) {
  providers.push(
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  );
}

export const authOptions: NextAuthOptions = {
  secret:
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    "agent-human-demo-secret",
  providers,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user }) {
      await syncUser(user);
      return true;
    },
  },
};

export default NextAuth(authOptions);
