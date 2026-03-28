import { SignJWT, jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'restaurant-insights-secret-key-dev-only'
);

const ALG = 'HS256';

export interface JWTPayload {
  email: string;
  iat?: number;
  exp?: number;
}

export async function signToken(email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(SECRET_KEY);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, { algorithms: [ALG] });
    return payload as JWTPayload;
  } catch {
    return null;
  }
}
