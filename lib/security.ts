import * as Crypto from 'expo-crypto';

// Simple hash using expo-crypto's digestString. For a real production app you'd
// use Argon2/bcrypt via a native module; expo-crypto gives us SHA-256 which is
// adequate for the local PIN/password check in this offline demo.
export async function hashSecret(secret: string): Promise<string> {
  const salt = 'secure-election-2026';
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${secret}`,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  return digest;
}

export async function verifySecret(secret: string, hash: string): Promise<boolean> {
  const computed = await hashSecret(secret);
  return computed === hash;
}

export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function generateDeviceId(): string {
  return `DEV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function generateElectionId(): string {
  return `ELEC-${Date.now().toString(36).toUpperCase()}`;
}

// Device hash used to stamp votes for tamper detection.
export async function deviceHash(deviceId: string): Promise<string> {
  return await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `device:${deviceId}`,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
}
