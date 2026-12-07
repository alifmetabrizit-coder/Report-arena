import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import type {
  DailyReport,
  DailyTargets,
  LeaderboardEntry,
  ReportMetrics,
  UserProfile,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'alifmetabrizit@gmail.com';
export const DEFAULT_TARGETS: DailyTargets = {
  postsTarget: 30,
  leadsTarget: 5,
};

export interface AppSettingsDoc {
  postsTarget: number;
  leadsTarget: number;
  pinConfigured: boolean;
  seeded: boolean;
  restrictToTeamEmails: boolean;
}

export function toSafeInt(value: unknown, fallback = 0, max = 999999): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(Math.floor(num), max);
}

export function normalizeProfileId(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (base.length >= 1) {
    return base.slice(0, 64);
  }
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return `member_${hash.toString(36)}`;
}

export function formatFirestoreTimestamp(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as {toDate: () => Date}).toDate === 'function'
  ) {
    return (value as {toDate: () => Date}).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

export async function hashAdminPin(pin: string): Promise<string> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = Array.from(saltBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  const hashHex = Array.from(new Uint8Array(derivedBits), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  return `pbkdf2:${saltHex}:${hashHex}`;
}

export async function verifyAdminPinHash(
  pin: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex || saltHex.length % 2 !== 0) return false;
  const saltBytes = new Uint8Array(
    saltHex.match(/.{2}/g)!.map((byte) => parseInt(byte, 16)),
  );
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  const derivedHex = Array.from(new Uint8Array(derivedBits), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  if (derivedHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < derivedHex.length; i += 1) {
    diff |= derivedHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export async function checkIsServerAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean,
): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function readAdminPinHash(): Promise<string | null> {
  const path = 'admin_config/pin';
  try {
    const snap = await getDoc(doc(db, 'admin_config', 'pin'));
    if (!snap.exists()) return null;
    const data = snap.data() as {pinHash?: string};
    return typeof data.pinHash === 'string' ? data.pinHash : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAdminPinAndSettings(
  uid: string,
  pin: string,
  currentSettings: AppSettingsDoc,
): Promise<string> {
  const pinHash = await hashAdminPin(pin);
  const pinRef = doc(db, 'admin_config', 'pin');
  const settingsRef = doc(db, 'settings', 'app');

  try {
    const batch = writeBatch(db);
    batch.set(pinRef, {
      pinHash,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(settingsRef, {
      postsTarget: toSafeInt(currentSettings.postsTarget, DEFAULT_TARGETS.postsTarget, 9999) || 1,
      leadsTarget: toSafeInt(currentSettings.leadsTarget, DEFAULT_TARGETS.leadsTarget, 9999) || 1,
      pinConfigured: true,
      seeded: Boolean(currentSettings.seeded),
      restrictToTeamEmails: Boolean(currentSettings.restrictToTeamEmails),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return pinHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_config/pin');
  }
}

export async function saveAppTargets(
  uid: string,
  nextTargets: DailyTargets,
  currentSettings: AppSettingsDoc,
): Promise<DailyTargets> {
  const postsTarget = Math.min(Math.max(1, toSafeInt(nextTargets.postsTarget, 30, 9999)), 9999);
  const leadsTarget = Math.min(Math.max(1, toSafeInt(nextTargets.leadsTarget, 5, 9999)), 9999);
  const path = 'settings/app';
  try {
    await setDoc(doc(db, 'settings', 'app'), {
      postsTarget,
      leadsTarget,
      pinConfigured: Boolean(currentSettings.pinConfigured),
      seeded: Boolean(currentSettings.seeded),
      restrictToTeamEmails: Boolean(currentSettings.restrictToTeamEmails),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    return {postsTarget, leadsTarget};
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRestrictTeamEmailsSetting(
  uid: string,
  restrictToTeamEmails: boolean,
  currentSettings: AppSettingsDoc,
): Promise<void> {
  const path = 'settings/app';
  try {
    await setDoc(doc(db, 'settings', 'app'), {
      postsTarget:
        toSafeInt(currentSettings.postsTarget, DEFAULT_TARGETS.postsTarget, 9999) || 30,
      leadsTarget:
        toSafeInt(currentSettings.leadsTarget, DEFAULT_TARGETS.leadsTarget, 9999) || 5,
      pinConfigured: Boolean(currentSettings.pinConfigured),
      seeded: Boolean(currentSettings.seeded),
      restrictToTeamEmails,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMemberEmailsBatch(
  uid: string,
  entries: Array<{memberName: string; email: string}>,
): Promise<void> {
  const path = 'member_emails';
  try {
    const batch = writeBatch(db);
    for (const item of entries) {
      const cleanName = item.memberName.trim().slice(0, 40);
      const cleanEmail = item.email.trim().toLowerCase().slice(0, 120);
      if (!cleanName) continue;
      const entryId = normalizeProfileId(cleanName);
      const ref = doc(db, 'member_emails', entryId);
      if (!cleanEmail) {
        batch.delete(ref);
      } else {
        batch.set(ref, {
          memberName: cleanName,
          email: cleanEmail,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitReportToFirestore(payload: {
  uid: string;
  name: string;
  reportDate: string;
  metrics: ReportMetrics;
  note: string;
  submissionType: 'quick' | 'full';
}): Promise<string> {
  const cleanName = payload.name.trim().slice(0, 40) || 'Alif';
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(payload.reportDate)
    ? payload.reportDate
    : new Date().toISOString().slice(0, 10);
  const reportId = `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `reports/${reportId}`;

  const liveId = toSafeInt(payload.metrics.liveId);
  const warmupId = toSafeInt(payload.metrics.warmupId);
  const totalId =
    payload.metrics.totalId !== undefined
      ? toSafeInt(payload.metrics.totalId)
      : liveId + warmupId;

  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      name: cleanName,
      reportDate: cleanDate,
      totalId,
      usaId: toSafeInt(payload.metrics.usaId),
      bdId: toSafeInt(payload.metrics.bdId),
      warmupId,
      dlSubmitted: toSafeInt(payload.metrics.dlSubmitted),
      dlSuccessful: toSafeInt(payload.metrics.dlSuccessful),
      liveId,
      posts: toSafeInt(payload.metrics.posts),
      totalLead: toSafeInt(payload.metrics.totalLead),
      idCreated: toSafeInt(payload.metrics.idCreated),
      note: payload.note.trim().slice(0, 300),
      submissionType: payload.submissionType === 'full' ? 'full' : 'quick',
      createdByUid: payload.uid,
      teamId: 'day-shift',
      createdAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveProfileToFirestore(payload: {
  uid: string;
  isAdmin: boolean;
  oldName: string;
  newName: string;
  avatar: string | undefined;
  reports: DailyReport[];
}): Promise<string> {
  const requestedName = payload.newName.trim().slice(0, 40);
  const cleanOldName = payload.oldName.trim().slice(0, 40);
  const cleanNewName = payload.isAdmin
    ? requestedName
    : cleanOldName || requestedName;
  if (!cleanNewName) {
    throw new Error('নাম খালি রাখা যাবে না');
  }
  const cleanAvatar = (payload.avatar ?? '').slice(0, 200000);
  const oldId = normalizeProfileId(cleanOldName || cleanNewName);
  const newId = normalizeProfileId(cleanNewName);
  const targetRef = doc(db, 'profiles', newId);
  const path = `profiles/${newId}`;

  try {
    const existingSnap = await getDoc(targetRef);
    const oldSnap = oldId !== newId ? await getDoc(doc(db, 'profiles', oldId)) : null;
    const oldData = oldSnap?.exists()
      ? (oldSnap.data() as {ownerUid?: string; avatar?: string})
      : null;

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as {ownerUid?: string};
      await updateDoc(targetRef, {
        name: cleanNewName,
        avatar: cleanAvatar,
        ownerUid: existingData.ownerUid || oldData?.ownerUid || payload.uid,
        updatedByUid: payload.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(targetRef, {
        name: cleanNewName,
        avatar: cleanAvatar,
        ownerUid: oldData?.ownerUid || payload.uid,
        updatedByUid: payload.uid,
        teamId: 'day-shift',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (oldId !== newId && oldSnap?.exists() && payload.isAdmin) {
      await deleteDoc(doc(db, 'profiles', oldId));
    }

    if (
      payload.isAdmin &&
      cleanOldName &&
      cleanOldName.toLowerCase() !== cleanNewName.toLowerCase()
    ) {
      const matching = payload.reports.filter(
        (r) => r.name.trim().toLowerCase() === cleanOldName.toLowerCase(),
      );
      if (matching.length > 0) {
        const batch = writeBatch(db);
        for (const r of matching.slice(0, 400)) {
          batch.update(doc(db, 'reports', r.id), {name: cleanNewName});
        }
        await batch.commit();
      }
    }
    return cleanNewName;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMemberFromFirestore(
  memberName: string,
  reports: DailyReport[],
): Promise<void> {
  const cleanName = memberName.trim();
  if (!cleanName) return;
  const profileId = normalizeProfileId(cleanName);
  const path = `profiles/${profileId}`;

  try {
    const matching = reports.filter(
      (r) => r.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    const batch = writeBatch(db);
    batch.delete(doc(db, 'profiles', profileId));
    batch.delete(doc(db, 'member_emails', profileId));
    for (const r of matching.slice(0, 400)) {
      batch.delete(doc(db, 'reports', r.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialDayShiftTeam(
  uid: string,
  currentSettings: AppSettingsDoc,
): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const seedMembers: Array<{id: string; name: string} & ReportMetrics> = [
    {
      id: 'seed-dayshift-mahin',
      name: 'Mahin',
      totalId: 57,
      usaId: 32,
      bdId: 25,
      warmupId: 31,
      dlSubmitted: 24,
      dlSuccessful: 20,
      liveId: 26,
      posts: 31,
      totalLead: 18,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-yeamin',
      name: 'Yeamin',
      totalId: 28,
      usaId: 15,
      bdId: 13,
      warmupId: 23,
      dlSubmitted: 18,
      dlSuccessful: 12,
      liveId: 5,
      posts: 14,
      totalLead: 2,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-abir',
      name: 'Abir',
      totalId: 31,
      usaId: 18,
      bdId: 13,
      warmupId: 16,
      dlSubmitted: 20,
      dlSuccessful: 16,
      liveId: 15,
      posts: 25,
      totalLead: 12,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-mahfuz',
      name: 'Mahfuz',
      totalId: 65,
      usaId: 38,
      bdId: 27,
      warmupId: 50,
      dlSubmitted: 30,
      dlSuccessful: 24,
      liveId: 15,
      posts: 38,
      totalLead: 62,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-ratul',
      name: 'Ratul',
      totalId: 55,
      usaId: 30,
      bdId: 25,
      warmupId: 35,
      dlSubmitted: 26,
      dlSuccessful: 21,
      liveId: 20,
      posts: 34,
      totalLead: 32,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-shourov',
      name: 'Shourov',
      totalId: 48,
      usaId: 26,
      bdId: 22,
      warmupId: 35,
      dlSubmitted: 24,
      dlSuccessful: 18,
      liveId: 13,
      posts: 22,
      totalLead: 8,
      idCreated: 0,
    },
    {
      id: 'seed-dayshift-alif',
      name: 'Alif',
      totalId: 34,
      usaId: 20,
      bdId: 14,
      warmupId: 0,
      dlSubmitted: 10,
      dlSuccessful: 8,
      liveId: 28,
      posts: 18,
      totalLead: 4,
      idCreated: 0,
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const member of seedMembers) {
      batch.set(doc(db, 'reports', member.id), {
        id: member.id,
        name: member.name,
        reportDate: today,
        totalId: member.totalId,
        usaId: member.usaId,
        bdId: member.bdId,
        warmupId: member.warmupId,
        dlSubmitted: member.dlSubmitted,
        dlSuccessful: member.dlSuccessful,
        liveId: member.liveId,
        posts: member.posts,
        totalLead: member.totalLead,
        idCreated: member.idCreated,
        note: 'Day Shift',
        submissionType: 'full',
        createdByUid: uid,
        teamId: 'day-shift',
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'settings', 'app'), {
      postsTarget: currentSettings.postsTarget || 30,
      leadsTarget: currentSettings.leadsTarget || 5,
      pinConfigured: Boolean(currentSettings.pinConfigured),
      seeded: true,
      restrictToTeamEmails: Boolean(currentSettings.restrictToTeamEmails),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reports');
  }
}

export function computeLeaderboardFromReports(
  reports: DailyReport[],
  profiles: Record<string, UserProfile>,
): LeaderboardEntry[] {
  const byUser = new Map<string, DailyReport[]>();

  for (const report of reports) {
    const key = report.name.trim() || 'Anonymous';
    const list = byUser.get(key) ?? [];
    list.push(report);
    byUser.set(key, list);
  }

  const entries: Omit<LeaderboardEntry, 'rank'>[] = [];
  for (const [name, userReports] of byUser.entries()) {
    const sorted = [...userReports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    const latest = sorted[0];

    // Keep only the latest submission per calendar date so updating a report never double-counts totals
    const latestPerDateMap = new Map<string, DailyReport>();
    for (const r of sorted) {
      if (!latestPerDateMap.has(r.reportDate)) {
        latestPerDateMap.set(r.reportDate, r);
      }
    }
    const uniqueDateReports = Array.from(latestPerDateMap.values());

    const totalLeads = uniqueDateReports.reduce(
      (sum, r) => sum + toSafeInt(r.totalLead),
      0,
    );
    const totalPosts = uniqueDateReports.reduce(
      (sum, r) => sum + toSafeInt(r.posts),
      0,
    );
    const totalDlSubmitted = uniqueDateReports.reduce(
      (sum, r) => sum + toSafeInt(r.dlSubmitted),
      0,
    );
    const totalDlSuccessful = uniqueDateReports.reduce(
      (sum, r) => sum + toSafeInt(r.dlSuccessful),
      0,
    );
    const profileKey = name.toLowerCase();
    const avatar = profiles[profileKey]?.avatar;

    entries.push({
      name,
      avatar: avatar || undefined,
      latestTotalId: latest.totalId,
      latestLiveId: latest.liveId,
      latestWarmupId: latest.warmupId,
      totalLeads,
      totalPosts,
      totalDlSubmitted,
      totalDlSuccessful,
      reportCount: userReports.length,
      lastUpdated: latest.createdAt,
    });
  }

  entries.sort((a, b) => {
    if (b.totalLeads !== a.totalLeads) return b.totalLeads - a.totalLeads;
    if (b.latestLiveId !== a.latestLiveId) return b.latestLiveId - a.latestLiveId;
    if (b.latestTotalId !== a.latestTotalId) return b.latestTotalId - a.latestTotalId;
    return a.name.localeCompare(b.name);
  });

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
