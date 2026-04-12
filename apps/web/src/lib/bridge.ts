import { SignJWT } from "jose";
import type { Session } from "next-auth";

const secret = new TextEncoder().encode(
  process.env.INTERNAL_API_SECRET ?? "replace-me-too",
);

interface BridgeIdentity {
  email: string;
  name: string;
  teamSlug?: string;
  role?: string;
}

async function signBridgeToken(identity: BridgeIdentity) {
  return new SignJWT({
    email: identity.email,
    name: identity.name,
    team_slug: identity.teamSlug ?? "northstar-advisory",
    role: identity.role ?? "owner",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .setSubject(identity.email)
    .sign(secret);
}

export async function createSessionBridgeToken(session: Session) {
  const email = session.user?.email;
  if (!email) {
    throw new Error("Missing session email");
  }

  return signBridgeToken({
    email,
    name: session.user?.name ?? email,
  });
}

export async function createGuestBridgeToken() {
  const email = process.env.DEV_BYPASS_EMAIL ?? "demo@agenthuman.local";
  const name = process.env.DEV_BYPASS_NAME ?? "Demo Operator";

  return signBridgeToken({
    email,
    name,
  });
}
