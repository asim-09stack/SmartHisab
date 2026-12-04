import * as Crypto from 'expo-crypto';

/** Generate a RFC4122 v4 UUID using the platform crypto implementation. */
export function newId(): string {
  return Crypto.randomUUID();
}
