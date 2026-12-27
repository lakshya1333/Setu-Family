/** Account passwords are never stored: only a salted scrypt hash. Bank passwords, PINs and OTPs are never asked for. */
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hash(secret: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(secret, salt, 32)).toString("base64url")}`;
}

export async function matches(secret: string, stored: string) {
  const [salt = "", key = ""] = stored.split(".");
  const expected = Buffer.from(key, "base64url");
  const given = await derive(secret, Buffer.from(salt, "base64url"), 32);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Letters and digits that cannot be mistaken for each other when read aloud. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const code = (length: number) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
/** "abcd-efgh 1" and "ABCDEFGH1" are the same code. */
export const tidy = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const token = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("base64url");
