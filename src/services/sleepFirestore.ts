import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedSleepEntries } from '../data/seedSleepData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { SLEEP_FACTORS, SleepEntry, SleepFactorId } from '../types/sleep';

const VALID_FACTOR_IDS = new Set<string>(SLEEP_FACTORS.map((f) => f.id));

function sanitizeSleepPayload(
  entryData: Omit<SleepEntry, 'id' | 'createdAt'>
): Omit<SleepEntry, 'id' | 'createdAt'> {
  const safeFactors = entryData.factors
    .filter((f): f is SleepFactorId => VALID_FACTOR_IDS.has(f))
    .slice(0, 8);

  return {
    date: /^\d{4}-\d{2}-\d{2}$/.test(entryData.date)
      ? entryData.date
      : new Date().toISOString().slice(0, 10),
    bedtime: /^\d{2}:\d{2}$/.test(entryData.bedtime) ? entryData.bedtime : '22:45',
    wakeTime: /^\d{2}:\d{2}$/.test(entryData.wakeTime) ? entryData.wakeTime : '06:55',
    durationMinutes: Math.max(1, Math.min(1440, Math.round(entryData.durationMinutes))),
    quality: Math.max(1, Math.min(10, Number(entryData.quality.toFixed(1)))),
    energy: Math.max(1, Math.min(10, Number(entryData.energy.toFixed(1)))),
    latencyMinutes: Math.max(0, Math.min(600, Math.round(entryData.latencyMinutes))),
    wakeups: Math.max(0, Math.min(50, Math.round(entryData.wakeups))),
    factors: safeFactors,
    notes: entryData.notes.trim().slice(0, 1000),
  };
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  targetHours: number;
  targetBedtime: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_PROFILE: Omit<UserProfile, 'uid'> = {
  displayName: '',
  email: '',
  targetHours: 8,
  targetBedtime: '22:30',
};

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const displayName = (
        user.displayName ||
        user.email?.split('@')[0] ||
        'Somnara User'
      )
        .trim()
        .slice(0, 100);
      const email = (user.email || 'user@somnara.app').trim().slice(0, 254);

      const profilePayload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        targetHours: DEFAULT_PROFILE.targetHours,
        targetBedtime: DEFAULT_PROFILE.targetBedtime,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL && user.photoURL.length <= 500) {
        profilePayload.photoURL = user.photoURL;
      }
      await setDoc(userRef, profilePayload);
      return { uid: user.uid, displayName, email, targetHours: DEFAULT_PROFILE.targetHours, targetBedtime: DEFAULT_PROFILE.targetBedtime };
    }
    const data = snap.data();
    const rawBedtime = typeof data.targetBedtime === 'string' ? data.targetBedtime : DEFAULT_PROFILE.targetBedtime;
    return {
      uid: user.uid,
      displayName: String(data.displayName ?? ''),
      email: String(data.email ?? ''),
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
      targetHours:
        typeof data.targetHours === 'number' && data.targetHours >= 4 && data.targetHours <= 14
          ? data.targetHours
          : DEFAULT_PROFILE.targetHours,
      targetBedtime: /^\d{2}:\d{2}$/.test(rawBedtime) ? rawBedtime : DEFAULT_PROFILE.targetBedtime,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  throw new Error('Unable to load user profile.');
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Pick<UserProfile, 'displayName' | 'photoURL' | 'targetHours' | 'targetBedtime'>>
): Promise<void> {
  const path = `users/${uid}`;
  const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) {
    const name = patch.displayName.trim().slice(0, 100);
    if (name.length >= 1) safe.displayName = name;
  }
  if (patch.photoURL !== undefined) {
    if (patch.photoURL === null || patch.photoURL === '') {
      // No-op; rules disallow removing the field, so leave unchanged if absent.
    } else if (typeof patch.photoURL === 'string' && patch.photoURL.length <= 500) {
      safe.photoURL = patch.photoURL;
    }
  }
  if (patch.targetHours !== undefined) {
    const hours = Number(patch.targetHours);
    if (Number.isFinite(hours) && hours >= 4 && hours <= 14) {
      safe.targetHours = Math.round(hours * 10) / 10;
    }
  }
  if (patch.targetBedtime !== undefined) {
    if (typeof patch.targetBedtime === 'string' && /^\d{2}:\d{2}$/.test(patch.targetBedtime)) {
      safe.targetBedtime = patch.targetBedtime;
    }
  }
  try {
    await updateDoc(doc(db, 'users', uid), safe);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserSleepEntries(
  uid: string,
  onData: (entries: SleepEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/entries`;
  const q = query(
    collection(db, 'users', uid, 'entries'),
    where('userId', '==', uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: SleepEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAtVal = data.createdAt;
        const createdAt =
          createdAtVal instanceof Timestamp
            ? createdAtVal.toDate().toISOString()
            : typeof createdAtVal === 'string'
              ? createdAtVal
              : new Date().toISOString();

        return {
          id: d.id,
          date: String(data.date ?? ''),
          bedtime: String(data.bedtime ?? '22:45'),
          wakeTime: String(data.wakeTime ?? '06:55'),
          durationMinutes: Number(data.durationMinutes ?? 480),
          quality: Number(data.quality ?? 7),
          energy: Number(data.energy ?? 7),
          latencyMinutes: Number(data.latencyMinutes ?? 15),
          wakeups: Number(data.wakeups ?? 0),
          factors: Array.isArray(data.factors)
            ? data.factors.filter((f): f is SleepFactorId => VALID_FACTOR_IDS.has(String(f)))
            : [],
          notes: String(data.notes ?? ''),
          createdAt,
        };
      });

      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveUserSleepEntry(
  uid: string,
  entryData: Omit<SleepEntry, 'id' | 'createdAt'>,
  existingId?: string
): Promise<void> {
  const safe = sanitizeSleepPayload(entryData);
  if (existingId) {
    const path = `users/${uid}/entries/${existingId}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'entries', existingId), {
        ...safe,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const entryId = `entry-${safe.date}-${Date.now().toString(36)}`;
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'entries', entryId), {
      userId: uid,
      ...safe,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExistingSleepEntryById(
  uid: string,
  entryId: string,
  entryData: Omit<SleepEntry, 'id' | 'createdAt'>
): Promise<void> {
  const safe = sanitizeSleepPayload(entryData);
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserSleepEntry(
  uid: string,
  entryId: string
): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleEntriesForUser(uid: string): Promise<void> {
  const path = `users/${uid}/entries`;
  try {
    // Explicit user-triggered sample load capped at 7 entries for quota efficiency
    const sampleSubset = createSeedSleepEntries().slice(0, 7);
    const batch = writeBatch(db);
    for (const item of sampleSubset) {
      const safe = sanitizeSleepPayload({
        date: item.date,
        bedtime: item.bedtime,
        wakeTime: item.wakeTime,
        durationMinutes: item.durationMinutes,
        quality: item.quality,
        energy: item.energy,
        latencyMinutes: item.latencyMinutes,
        wakeups: item.wakeups,
        factors: item.factors,
        notes: item.notes,
      });
      const entryId = `sample-${safe.date}`;
      batch.set(doc(db, 'users', uid, 'entries', entryId), {
        userId: uid,
        ...safe,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllUserEntries(
  uid: string,
  entryIds: string[]
): Promise<void> {
  const path = `users/${uid}/entries`;
  try {
    const batch = writeBatch(db);
    for (const id of entryIds) {
      batch.delete(doc(db, 'users', uid, 'entries', id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
