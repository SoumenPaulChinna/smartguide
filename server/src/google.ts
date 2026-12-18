import { OAuth2Client } from "google-auth-library";
import { config } from "./config";

/** What we keep from a Google ID token after it has been checked. */
export type GoogleProfile = { googleId: string; email: string; name: string; emailVerified: boolean };

let client: OAuth2Client | undefined;

/**
 * Checks a Google ID token (the "credential" from the Sign in with Google button):
 * signature, expiry, issuer and that it was made for OUR client id.
 */
async function verifyWithGoogle(idToken: string): Promise<GoogleProfile> {
  if (!config.GOOGLE_CLIENT_ID) {
    throw Object.assign(new Error("Google sign-in is not set up on the server (GOOGLE_CLIENT_ID is empty)"), { status: 503 });
  }
  client ??= new OAuth2Client(config.GOOGLE_CLIENT_ID);
  let p;
  try {
    p = (await client.verifyIdToken({ idToken, audience: config.GOOGLE_CLIENT_ID })).getPayload();
  } catch {
    throw Object.assign(new Error("Google sign-in failed. Please try again"), { status: 401 });
  }
  if (!p?.sub || !p.email) throw Object.assign(new Error("Google did not share your email address"), { status: 401 });
  return { googleId: p.sub, email: p.email.toLowerCase(), name: p.name || p.email.split("@")[0], emailVerified: p.email_verified === true };
}

let verifier: (idToken: string) => Promise<GoogleProfile> = verifyWithGoogle;

export const verifyGoogleToken = (idToken: string) => verifier(idToken);

/** Tests replace the real Google check with a fake one, so they run offline. */
export function setGoogleVerifier(fn?: (idToken: string) => Promise<GoogleProfile>) {
  verifier = fn ?? verifyWithGoogle;
}
