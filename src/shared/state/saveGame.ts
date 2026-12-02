import type { Result } from '../utils/result';
import type { MetaState } from './metaState';

/**
 * Save game concept (M1: interface only, no implementation).
 * Every persisted value is wrapped in a versioned envelope and validated at the
 * boundary before it is treated as typed data.
 */
export const CURRENT_SAVE_VERSION = 1;

export const STORAGE_KEYS = {
  save: 'abyss.save',
  settings: 'abyss.settings',
} as const;

export interface SaveEnvelope<TData> {
  /** Schema version of `data`; increases with every breaking change. */
  readonly version: number;
  /** ISO 8601 timestamp of the last write. */
  readonly savedAt: string;
  readonly data: TData;
}

export type SaveGame = SaveEnvelope<MetaState>;

export type SaveErrorCode =
  | 'not_found'
  | 'parse_failed'
  | 'invalid_data'
  | 'unsupported_version'
  | 'storage_unavailable'
  | 'quota_exceeded';

export interface SaveError {
  readonly code: SaveErrorCode;
  readonly message: string;
}

/** Upgrades raw data from `fromVersion` to `fromVersion + 1`. Pure function. */
export interface SaveMigration {
  readonly fromVersion: number;
  migrate(data: unknown): unknown;
}

/** Storage port (localStorage in the browser, in-memory in tests). */
export interface PersistentStore<TValue> {
  load(): Result<TValue, SaveError>;
  save(value: TValue): Result<void, SaveError>;
  clear(): Result<void, SaveError>;
}
