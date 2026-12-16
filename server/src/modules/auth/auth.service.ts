import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { log } from '../../lib/logger.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { User, type UserDocument } from './user.model.js';

const BCRYPT_COST = 12;
const DUPLICATE_KEY = 11000;

// Compared against when the email is unknown, so login takes as long as for a known one.
const UNKNOWN_USER_HASH = await bcrypt.hash(randomUUID(), BCRYPT_COST);

/**
 * Creates the user unless the email is already registered. The caller is deliberately not told
 * which happened, so that the response cannot reveal it.
 */
export async function register(input: RegisterInput, requestId: string): Promise<void> {
  const { name, email, password } = input;
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  let outcome = 'created';
  try {
    await User.create({ name, email, passwordHash });
  } catch (error) {
    if ((error as { code?: unknown }).code !== DUPLICATE_KEY) throw error;
    outcome = 'already_registered';
  }
  log('info', 'registration', { requestId, outcome, email });
}

/** Returns the user, or null if the email is unknown or the password is wrong. */
export async function login(input: LoginInput, requestId: string): Promise<UserDocument | null> {
  const { email, password } = input;
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);

  if (!user || !matches) {
    log('warn', 'login_failed', { requestId, email });
    return null;
  }
  log('info', 'login_succeeded', { requestId, userId: user.id, email });
  return user;
}
