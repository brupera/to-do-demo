import jwt from 'jsonwebtoken';

const ALGORITHM = 'HS256';

export function signToken(userId: string, secret: string): string {
  return jwt.sign({}, secret, { algorithm: ALGORITHM, subject: userId, expiresIn: '1h' });
}

/** Returns the user ID, or null if the token is invalid or expired. */
export function verifyToken(token: string, secret: string): string | null {
  try {
    const claims = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
    return typeof claims === 'object' ? (claims.sub ?? null) : null;
  } catch {
    return null;
  }
}
