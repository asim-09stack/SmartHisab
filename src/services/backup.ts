/**
 * Encrypted whole-database backup and restore.
 *
 * The file is JSON with a plaintext header and an encrypted payload:
 *
 *   { format, formatVersion, dbVersion, createdAt, appVersion,
 *     cipher: 'aes-256-gcm', kdf: { ... }, payload: '<base64>' }
 *
 * The header has to stay readable so a file can be identified and version-
 * checked before the user is asked for a password. It is passed to AES-GCM as
 * additional authenticated data, so editing any header field makes the payload
 * fail to decrypt rather than silently restoring under false pretences.
 *
 * Known limitation — read before trusting this with a weak password: the key is
 * derived by iterating SHA-256, because expo-crypto exposes no password
 * stretching primitive (no PBKDF2/scrypt/Argon2). The iteration count is capped
 * by UX, since every round is a separate JS->native call, and 2048 rounds cost
 * an attacker with native code only single-digit milliseconds. So this stops
 * someone casually reading a backup that turns up in a chat thread or a cloud
 * folder; it does not stop a determined offline attack on a short password.
 * Replacing the KDF with a native one is the upgrade path.
 */
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { backupRepo } from '@/database/repositories';
import type { DatabaseDump } from '@/database/repositories/backup';
import { utf8Decode, utf8Encode } from '@/utils/bytes';
import { logError } from '@/utils/errors';

const FORMAT = 'smart-hisab-backup';
const FORMAT_VERSION = 1;
const CIPHER = 'aes-256-gcm';
const KDF_ALGORITHM = 'sha256-iterated';
const KDF_ITERATIONS = 2048;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

export const MIN_PASSWORD_LENGTH = 6;

export type BackupErrorCode =
  | 'badFile'
  | 'newerVersion'
  | 'badPassword'
  | 'empty'
  | 'io';

export class BackupError extends Error {
  code: BackupErrorCode;

  constructor(code: BackupErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'BackupError';
    this.code = code;
  }
}

interface KdfParams {
  algorithm: string;
  iterations: number;
  salt: string;
}

interface BackupHeader {
  format: string;
  formatVersion: number;
  dbVersion: number;
  createdAt: number;
  appVersion: string;
  cipher: string;
  kdf: KdfParams;
}

interface BackupFile extends BackupHeader {
  payload: string;
}

export interface PickedBackup {
  uri: string;
  name: string;
  createdAt: number;
}

export interface RestoreCounts {
  transactions: number;
  customers: number;
}

/**
 * Canonical header bytes used as AES-GCM additional authenticated data. Field
 * order is fixed by hand so both sides produce identical bytes regardless of
 * how the JSON happened to be serialised.
 */
function headerAad(header: BackupHeader): Uint8Array {
  return utf8Encode(
    [
      header.format,
      header.formatVersion,
      header.dbVersion,
      header.createdAt,
      header.cipher,
      header.kdf.algorithm,
      header.kdf.iterations,
      header.kdf.salt,
    ].join('|'),
  );
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0');
  return out;
}

/** Derive a 256-bit AES key from a password and salt. */
async function deriveKey(
  password: string,
  salt: string,
  iterations: number,
): Promise<Crypto.AESEncryptionKey> {
  let hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
    { encoding: Crypto.CryptoEncoding.HEX },
  );
  for (let i = 1; i < iterations; i += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      hash,
      { encoding: Crypto.CryptoEncoding.HEX },
    );
  }
  return Crypto.AESEncryptionKey.import(hash, 'hex');
}

function appVersion(): string {
  return (
    Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0'
  );
}

function timestampSlug(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(
    d.getHours(),
  )}${pad(d.getMinutes())}`;
}

/**
 * Dumps the database, encrypts it under `password`, and hands the file to the
 * share sheet. Returns false if the user has nothing worth backing up.
 */
export async function createBackup(password: string): Promise<boolean> {
  const dump = await backupRepo.dumpAll();
  if (dump.txn.length === 0 && dump.customer.length === 0) return false;

  const createdAt = Date.now();
  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const header: BackupHeader = {
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    dbVersion: backupRepo.DUMP_DB_VERSION,
    createdAt,
    appVersion: appVersion(),
    cipher: CIPHER,
    kdf: {
      algorithm: KDF_ALGORITHM,
      iterations: KDF_ITERATIONS,
      salt: toHex(saltBytes),
    },
  };

  const key = await deriveKey(password, header.kdf.salt, header.kdf.iterations);
  const sealed = await Crypto.aesEncryptAsync(
    utf8Encode(JSON.stringify(dump)),
    key,
    { tagLength: TAG_LENGTH, additionalData: headerAad(header) },
  );
  const payload = await sealed.combined('base64');

  const file: BackupFile = { ...header, payload };
  const filename = `smart-hisab-backup-${timestampSlug(createdAt)}.json`;

  const target = new File(Paths.cache, filename);
  try {
    if (target.exists) target.delete();
    target.create();
    await target.write(JSON.stringify(file));
  } catch (err) {
    logError('createBackup:write', err);
    throw new BackupError('io');
  }

  if (!(await Sharing.isAvailableAsync())) throw new BackupError('io');
  await Sharing.shareAsync(target.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: filename,
  });
  return true;
}

function parseBackupFile(text: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError('badFile');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new BackupError('badFile');
  }
  const file = parsed as Partial<BackupFile>;
  if (
    file.format !== FORMAT ||
    typeof file.formatVersion !== 'number' ||
    typeof file.dbVersion !== 'number' ||
    typeof file.createdAt !== 'number' ||
    typeof file.payload !== 'string' ||
    file.cipher !== CIPHER ||
    typeof file.kdf !== 'object' ||
    file.kdf === null ||
    typeof file.kdf.salt !== 'string' ||
    typeof file.kdf.iterations !== 'number' ||
    typeof file.kdf.algorithm !== 'string'
  ) {
    throw new BackupError('badFile');
  }

  // A file from a future app version may use a schema this build cannot map.
  if (
    file.formatVersion > FORMAT_VERSION ||
    file.dbVersion > backupRepo.DUMP_DB_VERSION
  ) {
    throw new BackupError('newerVersion');
  }
  if (file.kdf.algorithm !== KDF_ALGORITHM) {
    throw new BackupError('newerVersion');
  }

  return file as BackupFile;
}

function readFileText(uri: string): string {
  try {
    return new File(uri).textSync();
  } catch (err) {
    logError('backup:read', err);
    throw new BackupError('io');
  }
}

/**
 * Opens the system file picker and validates that the chosen file is a backup
 * this build can read. Returns null if the user cancelled.
 */
export async function pickBackupFile(): Promise<PickedBackup | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Providers report backup files inconsistently, so accept anything and
    // reject on content instead of on the advertised MIME type.
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;

  const asset = result.assets?.[0];
  if (!asset) return null;

  const file = parseBackupFile(readFileText(asset.uri));
  return { uri: asset.uri, name: asset.name, createdAt: file.createdAt };
}

function validateDump(value: unknown): DatabaseDump {
  if (typeof value !== 'object' || value === null) {
    throw new BackupError('badFile');
  }
  const dump = value as Partial<DatabaseDump>;
  const tables = ['business', 'customer', 'category', 'txn', 'settings'] as const;
  for (const table of tables) {
    if (!Array.isArray(dump[table])) throw new BackupError('badFile');
  }

  const txns = dump.txn ?? [];
  for (const row of txns) {
    if (
      typeof row?.id !== 'string' ||
      typeof row?.type !== 'string' ||
      typeof row?.amount !== 'number' ||
      typeof row?.transaction_date !== 'number'
    ) {
      throw new BackupError('badFile');
    }
  }

  if (txns.length === 0 && (dump.customer ?? []).length === 0) {
    throw new BackupError('empty');
  }

  return dump as DatabaseDump;
}

/**
 * Decrypts a picked backup without touching the database, so the user can be
 * shown what the restore will contain before committing to it.
 */
export async function decryptBackup(
  uri: string,
  password: string,
): Promise<DatabaseDump> {
  const file = parseBackupFile(readFileText(uri));
  const key = await deriveKey(password, file.kdf.salt, file.kdf.iterations);

  let plaintext: Uint8Array;
  try {
    const sealed = Crypto.AESSealedData.fromCombined(file.payload, {
      ivLength: IV_LENGTH,
      tagLength: TAG_LENGTH,
    });
    plaintext = await Crypto.aesDecryptAsync(sealed, key, {
      output: 'bytes',
      additionalData: headerAad(file),
    });
  } catch (err) {
    // GCM authentication failure: wrong password, or the file was altered.
    logError('backup:decrypt', err);
    throw new BackupError('badPassword');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(utf8Decode(plaintext));
  } catch {
    throw new BackupError('badFile');
  }
  return validateDump(parsed);
}

/** Commits a decrypted dump over the live database. */
export async function applyBackup(dump: DatabaseDump): Promise<RestoreCounts> {
  await backupRepo.replaceAll(dump);
  return {
    transactions: dump.txn.length,
    customers: dump.customer.length,
  };
}
