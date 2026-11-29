import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

/** Hashes a plaintext password using bcrypt. */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Verifies a plaintext password against a stored bcrypt hash. */
export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return await bcrypt.compare(password, passwordHash);
}
