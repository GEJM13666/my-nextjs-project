import { SignJWT, jwtVerify, JWTPayload } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const secretKey = process.env.SESSION_SECRET;

// It's crucial to ensure the secret key is defined.
if (!secretKey) {
  throw new Error('The environment variable SESSION_SECRET is not set.');
}
const key = new TextEncoder().encode(secretKey);


// Define a type for our session payload for better type safety
interface SessionPayload extends JWTPayload {
    userId: string;
    role: string;
}

export async function encrypt(payload: { userId: string; role: string }) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h') // Session expires in 1 hour
    .sign(key);
}

export async function decrypt(input: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify<SessionPayload>(input, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch {
    // Handles expired or invalid tokens by returning null
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get('session')?.value;
  if (!session) return null;
  return await decrypt(session);
}

export async function updateSession(request: NextRequest) {
  const session = request.cookies.get('session')?.value;
  if (!session) return;

  // Refresh the session so it doesn't expire while the user is active
  const parsed = await decrypt(session);
  // If the session is invalid or expired, `decrypt` returns null, so we do nothing.
  if (!parsed) {
    return;
  }
  
  const expires = new Date(Date.now() + 60 * 60 * 1000); // Expires in 1 hour
  const res = NextResponse.next();
  
  res.cookies.set({
    name: 'session',
    // Re-encrypt the essential payload data to get a new expiration time
    value: await encrypt({ userId: parsed.userId, role: parsed.role }),
    httpOnly: true,
    expires: expires,
  });
  return res;
}
