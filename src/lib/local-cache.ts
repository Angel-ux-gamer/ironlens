import Dexie, { type Table } from 'dexie';
import type { UserPreferences, WorkoutLog, WorkoutProfile } from './types';

export interface CachedUserDashboard {
  userId: string;
  profiles: WorkoutProfile[];
  logs: WorkoutLog[];
  preferences: UserPreferences;
  updatedAt: number;
}

class IronLensCacheDB extends Dexie {
  userDashboards!: Table<CachedUserDashboard, string>;

  constructor() {
    super('ironlens-cache-db');
    this.version(1).stores({
      userDashboards: '&userId, updatedAt',
    });
  }
}

let dbInstance: IronLensCacheDB | null = null;

function getCacheDb(): IronLensCacheDB | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!dbInstance) {
      dbInstance = new IronLensCacheDB();
    }
    return dbInstance;
  } catch {
    return null;
  }
}

export async function readCachedDashboard(
  userId: string
): Promise<CachedUserDashboard | null> {
  const db = getCacheDb();
  if (!db || !userId) return null;
  try {
    return (await db.userDashboards.get(userId)) ?? null;
  } catch {
    return null;
  }
}

export async function writeCachedDashboard(
  userId: string,
  data: {
    profiles: WorkoutProfile[];
    logs: WorkoutLog[];
    preferences: UserPreferences;
  }
): Promise<void> {
  const db = getCacheDb();
  if (!db || !userId) return;
  try {
    await db.userDashboards.put({
      userId,
      profiles: data.profiles,
      logs: data.logs,
      preferences: data.preferences,
      updatedAt: Date.now(),
    });
  } catch {
    // Ignore IndexedDB quota/private-mode errors
  }
}

export async function clearCachedDashboard(userId?: string): Promise<void> {
  const db = getCacheDb();
  if (!db) return;
  try {
    if (userId) {
      await db.userDashboards.delete(userId);
    } else {
      await db.userDashboards.clear();
    }
  } catch {
    // Ignore IndexedDB errors
  }
}
