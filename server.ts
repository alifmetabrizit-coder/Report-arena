import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import type {
  DailyReport,
  DailyTargets,
  LeaderboardEntry,
  UserProfile,
} from './src/types.js';

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_ATTEMPTS = new Map<string, {count: number; resetAt: number}>();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reports.json');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const DAYSHIFT_FLAG = path.join(DATA_DIR, '.dayshift-v2-seeded');
const DAYSHIFT_V3_FLAG = path.join(DATA_DIR, '.dayshift-v3-real-team');

const DEFAULT_TARGETS: DailyTargets = {
  postsTarget: 30,
  leadsTarget: 5,
};

const OLD_SEED_IDS = new Set([
  'seed-alif-1',
  'seed-dayshift-tanvir',
  'seed-dayshift-sakib',
  'seed-dayshift-rafi',
  'seed-dayshift-nabil',
  'seed-dayshift-fahim',
  'seed-dayshift-siam',
]);

const SEED_REPORTS: DailyReport[] = [
  {
    id: 'seed-dayshift-mahin',
    name: 'Mahin',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:30:00.000Z',
  },
  {
    id: 'seed-dayshift-yeamin',
    name: 'Yeamin',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:25:00.000Z',
  },
  {
    id: 'seed-dayshift-abir',
    name: 'Abir',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:20:00.000Z',
  },
  {
    id: 'seed-dayshift-mahfuz',
    name: 'Mahfuz',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:15:00.000Z',
  },
  {
    id: 'seed-dayshift-ratul',
    name: 'Ratul',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:10:00.000Z',
  },
  {
    id: 'seed-dayshift-shourov',
    name: 'Shourov',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:05:00.000Z',
  },
  {
    id: 'seed-dayshift-alif',
    name: 'Alif',
    reportDate: '2026-12-05',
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
    note: 'Day Shift',
    submissionType: 'full',
    createdAt: '2026-12-05T10:00:00.000Z',
  },
];

function ensureStore(): DailyReport[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }

  let current: DailyReport[] = [];
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        current = parsed;
      }
    } catch {
      current = [];
    }
  }

  if (!fs.existsSync(DAYSHIFT_V3_FLAG)) {
    // Remove placeholder v2 seed records while preserving any custom user reports
    current = current.filter((r) => !OLD_SEED_IDS.has(r.id));
    const existingNames = new Set(
      current.map((r) => r.name.trim().toLowerCase()),
    );
    for (const seed of SEED_REPORTS) {
      if (!existingNames.has(seed.name.trim().toLowerCase())) {
        current.push(seed);
      }
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(current, null, 2), 'utf-8');
    if (!fs.existsSync(DAYSHIFT_FLAG)) {
      fs.writeFileSync(DAYSHIFT_FLAG, new Date().toISOString(), 'utf-8');
    }
    fs.writeFileSync(DAYSHIFT_V3_FLAG, new Date().toISOString(), 'utf-8');

    // Prune stray empty numeric keys from earlier testing if they have no avatar
    const profiles = ensureProfiles();
    let pruned = false;
    for (const key of Object.keys(profiles)) {
      if (/^\d+$/.test(key) && !profiles[key]?.avatar) {
        delete profiles[key];
        pruned = true;
      }
    }
    if (pruned) {
      saveProfiles(profiles);
    }
  }

  return current;
}

function saveStore(reports: DailyReport[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(reports, null, 2), 'utf-8');
}

function ensureProfiles(): Record<string, UserProfile> {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(PROFILES_FILE)) {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify({}, null, 2), 'utf-8');
    return {};
  }
  try {
    const raw = fs.readFileSync(PROFILES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, UserProfile>;
    }
  } catch {
    // ignore corrupt profile file
  }
  return {};
}

function saveProfiles(profiles: Record<string, UserProfile>): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(profiles, null, 2), 'utf-8');
}

interface ServerConfig {
  postsTarget: number;
  leadsTarget: number;
  adminPinHash?: string;
}

function readServerConfig(): ServerConfig {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(CONFIG_FILE)) {
    const initial: ServerConfig = {...DEFAULT_TARGETS};
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ServerConfig>;
    return {
      postsTarget: Math.max(1, toSafeInt(parsed?.postsTarget, DEFAULT_TARGETS.postsTarget)),
      leadsTarget: Math.max(1, toSafeInt(parsed?.leadsTarget, DEFAULT_TARGETS.leadsTarget)),
      adminPinHash:
        typeof parsed?.adminPinHash === 'string' && parsed.adminPinHash.startsWith('scrypt:')
          ? parsed.adminPinHash
          : undefined,
    };
  } catch {
    return {...DEFAULT_TARGETS};
  }
}

function writeServerConfig(config: ServerConfig): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

function ensureTargets(): DailyTargets {
  const cfg = readServerConfig();
  return {
    postsTarget: cfg.postsTarget,
    leadsTarget: cfg.leadsTarget,
  };
}

function saveTargets(targets: DailyTargets): void {
  const existing = readServerConfig();
  writeServerConfig({
    ...existing,
    postsTarget: targets.postsTarget,
    leadsTarget: targets.leadsTarget,
  });
}

function getEnvAdminPin(): string {
  return (process.env.ADMIN_PIN || '').trim();
}

function hashAdminPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function timingSafeShaEqual(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest();
  const db = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(da, db);
}

function verifyPinAgainstHash(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexDigest] = parts;
  try {
    const derived = crypto.scryptSync(pin, salt, 64);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyAdminPin(pin: string): boolean {
  const envPin = getEnvAdminPin();
  if (envPin.length > 0) {
    return timingSafeShaEqual(pin, envPin);
  }
  const cfg = readServerConfig();
  if (!cfg.adminPinHash) return false;
  return verifyPinAgainstHash(pin, cfg.adminPinHash);
}

function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    }),
    'utf-8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8'),
    ) as {role?: string; exp?: number};
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function extractBearerToken(req: express.Request): string {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const token = extractBearerToken(req);
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({error: 'Admin PIN verification required'});
    return;
  }
  next();
}

function isValidAvatarDataUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  if (val === '') return true;
  const allowed =
    val.startsWith('data:image/jpeg;base64,') ||
    val.startsWith('data:image/png;base64,') ||
    val.startsWith('data:image/webp;base64,') ||
    val.startsWith('data:image/gif;base64,');
  return allowed && val.length <= 700_000;
}

function toSafeInt(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return fallback;
  }
  return Math.min(Math.floor(num), 999999);
}

function computeLeaderboard(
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
    const totalLeads = userReports.reduce((sum, r) => sum + toSafeInt(r.totalLead), 0);
    const totalPosts = userReports.reduce((sum, r) => sum + toSafeInt(r.posts), 0);
    const totalDlSubmitted = userReports.reduce((sum, r) => sum + toSafeInt(r.dlSubmitted), 0);
    const totalDlSuccessful = userReports.reduce((sum, r) => sum + toSafeInt(r.dlSuccessful), 0);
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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/reports', (req, res) => {
    const reports = ensureStore();
    const profiles = ensureProfiles();
    const targets = ensureTargets();
    const nameFilter = typeof req.query.name === 'string' ? req.query.name.trim().toLowerCase() : '';
    const sorted = [...reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    const users = Array.from(new Set(sorted.map((r) => r.name))).filter(Boolean);
    const filtered = nameFilter
      ? sorted.filter((r) => r.name.toLowerCase() === nameFilter)
      : sorted;

    res.json({reports: filtered, users, profiles, targets});
  });

  app.get('/api/admin/status', (req, res) => {
    const envPin = getEnvAdminPin();
    const cfg = readServerConfig();
    const configured = envPin.length > 0 || Boolean(cfg.adminPinHash);
    const token = extractBearerToken(req);
    const isAdmin = Boolean(token && verifyAdminToken(token));
    res.json({
      configured,
      envOverride: envPin.length > 0,
      isAdmin,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envPin = getEnvAdminPin();
    const cfg = readServerConfig();
    if (envPin.length > 0 || cfg.adminPinHash) {
      res.status(409).json({error: 'Admin PIN is already configured'});
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (pin.length < 4 || pin.length > 24) {
      res.status(400).json({error: 'PIN must be between 4 and 24 characters'});
      return;
    }

    writeServerConfig({
      ...cfg,
      adminPinHash: hashAdminPin(pin),
    });

    const token = issueAdminToken();
    res.status(201).json({token, isAdmin: true, configured: true});
  });

  app.post('/api/admin/login', (req, res) => {
    const clientKey = req.ip || 'unknown';
    const now = Date.now();
    const record = LOGIN_ATTEMPTS.get(clientKey);
    if (record && now < record.resetAt && record.count >= 10) {
      res.status(429).json({error: 'অনেকবার ভুল চেষ্টা হয়েছে, ১ মিনিট পর চেষ্টা করুন'});
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin) {
      res.status(400).json({error: 'PIN required'});
      return;
    }

    if (!verifyAdminPin(pin)) {
      const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
      LOGIN_ATTEMPTS.set(clientKey, {
        count: nextCount,
        resetAt: record && now < record.resetAt ? record.resetAt : now + 60_000,
      });
      res.status(401).json({error: 'ভুল অ্যাডমিন পিন!'});
      return;
    }

    LOGIN_ATTEMPTS.delete(clientKey);
    const token = issueAdminToken();
    res.json({token, isAdmin: true});
  });

  app.post('/api/admin/change-pin', requireAdmin, (req, res) => {
    if (getEnvAdminPin().length > 0) {
      res.status(400).json({error: 'Environment secret ADMIN_PIN cannot be changed here'});
      return;
    }
    const newPin = typeof req.body?.newPin === 'string' ? req.body.newPin.trim() : '';
    if (newPin.length < 4 || newPin.length > 24) {
      res.status(400).json({error: 'PIN must be between 4 and 24 characters'});
      return;
    }
    const cfg = readServerConfig();
    writeServerConfig({
      ...cfg,
      adminPinHash: hashAdminPin(newPin),
    });
    res.json({ok: true});
  });

  app.get('/api/targets', (_req, res) => {
    const targets = ensureTargets();
    res.json({targets});
  });

  app.put('/api/targets', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const postsTarget = Math.min(Math.max(1, toSafeInt(body.postsTarget, DEFAULT_TARGETS.postsTarget)), 9999);
    const leadsTarget = Math.min(Math.max(1, toSafeInt(body.leadsTarget, DEFAULT_TARGETS.leadsTarget)), 9999);
    const nextTargets: DailyTargets = {postsTarget, leadsTarget};
    saveTargets(nextTargets);
    res.json({targets: nextTargets});
  });

  app.post('/api/reports', (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '';
    if (!name) {
      res.status(400).json({error: 'Name is required'});
      return;
    }

    const liveId = toSafeInt(body.liveId);
    const warmupId = toSafeInt(body.warmupId);
    const totalId =
      body.totalId !== undefined ? toSafeInt(body.totalId) : liveId + warmupId;

    const reportDate =
      typeof body.reportDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.reportDate)
        ? body.reportDate
        : new Date().toISOString().slice(0, 10);

    const newReport: DailyReport = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      reportDate,
      totalId,
      usaId: toSafeInt(body.usaId),
      bdId: toSafeInt(body.bdId),
      warmupId,
      dlSubmitted: toSafeInt(body.dlSubmitted),
      dlSuccessful: toSafeInt(body.dlSuccessful),
      liveId,
      posts: toSafeInt(body.posts),
      totalLead: toSafeInt(body.totalLead),
      idCreated: toSafeInt(body.idCreated),
      note: typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '',
      submissionType: body.submissionType === 'full' ? 'full' : 'quick',
      createdAt: new Date().toISOString(),
    };

    const reports = ensureStore();
    reports.unshift(newReport);
    saveStore(reports);

    res.status(201).json({report: newReport});
  });

  app.put('/api/reports/:id', requireAdmin, (req, res) => {
    const {id} = req.params;
    const reports = ensureStore();
    const index = reports.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({error: 'Report not found'});
      return;
    }

    const body = req.body ?? {};
    const existing = reports[index];
    const updated: DailyReport = {
      ...existing,
      name:
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim().slice(0, 40)
          : existing.name,
      reportDate:
        typeof body.reportDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.reportDate)
          ? body.reportDate
          : existing.reportDate,
      totalId: body.totalId !== undefined ? toSafeInt(body.totalId) : existing.totalId,
      usaId: body.usaId !== undefined ? toSafeInt(body.usaId) : existing.usaId,
      bdId: body.bdId !== undefined ? toSafeInt(body.bdId) : existing.bdId,
      warmupId: body.warmupId !== undefined ? toSafeInt(body.warmupId) : existing.warmupId,
      dlSubmitted:
        body.dlSubmitted !== undefined ? toSafeInt(body.dlSubmitted) : existing.dlSubmitted,
      dlSuccessful:
        body.dlSuccessful !== undefined ? toSafeInt(body.dlSuccessful) : existing.dlSuccessful,
      liveId: body.liveId !== undefined ? toSafeInt(body.liveId) : existing.liveId,
      posts: body.posts !== undefined ? toSafeInt(body.posts) : existing.posts,
      totalLead: body.totalLead !== undefined ? toSafeInt(body.totalLead) : existing.totalLead,
      idCreated: body.idCreated !== undefined ? toSafeInt(body.idCreated) : existing.idCreated ?? 0,
      note:
        typeof body.note === 'string' ? body.note.trim().slice(0, 300) : existing.note,
      submissionType:
        body.submissionType === 'full' || body.submissionType === 'quick'
          ? body.submissionType
          : existing.submissionType,
    };

    reports[index] = updated;
    saveStore(reports);
    res.json({report: updated});
  });

  app.delete('/api/reports/:id', requireAdmin, (req, res) => {
    const {id} = req.params;
    const reports = ensureStore();
    const next = reports.filter((r) => r.id !== id);
    if (next.length === reports.length) {
      res.status(404).json({error: 'Report not found'});
      return;
    }
    saveStore(next);
    res.json({ok: true});
  });

  app.patch('/api/users/rename', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const oldName = typeof body.oldName === 'string' ? body.oldName.trim() : '';
    const newName = typeof body.newName === 'string' ? body.newName.trim().slice(0, 40) : '';
    if (!oldName || !newName) {
      res.status(400).json({error: 'Both oldName and newName are required'});
      return;
    }
    const reports = ensureStore();
    let changed = 0;
    const updated = reports.map((r) => {
      if (r.name.trim().toLowerCase() === oldName.toLowerCase()) {
        changed += 1;
        return {...r, name: newName};
      }
      return r;
    });
    saveStore(updated);

    const profiles = ensureProfiles();
    const oldKey = oldName.toLowerCase();
    const newKey = newName.toLowerCase();
    if (profiles[oldKey]) {
      const moved = {...profiles[oldKey], name: newName};
      if (oldKey !== newKey) {
        delete profiles[oldKey];
      }
      profiles[newKey] = moved;
      saveProfiles(profiles);
    }

    res.json({ok: true, changed});
  });

  app.put('/api/profiles', (req, res) => {
    const body = req.body ?? {};
    const oldName = typeof body.oldName === 'string' ? body.oldName.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '';
    if (!name) {
      res.status(400).json({error: 'Name is required'});
      return;
    }

    if (body.avatar !== undefined && !isValidAvatarDataUrl(body.avatar)) {
      res.status(400).json({error: 'Invalid or too large avatar image'});
      return;
    }

    // Handle rename across reports if oldName differs
    if (oldName && oldName.toLowerCase() !== name.toLowerCase()) {
      const reports = ensureStore();
      const updatedReports = reports.map((r) =>
        r.name.trim().toLowerCase() === oldName.toLowerCase()
          ? {...r, name}
          : r,
      );
      saveStore(updatedReports);
    }

    const profiles = ensureProfiles();
    const oldKey = oldName ? oldName.toLowerCase() : name.toLowerCase();
    const newKey = name.toLowerCase();
    const existingAvatar = profiles[oldKey]?.avatar ?? profiles[newKey]?.avatar;

    if (oldKey && oldKey !== newKey) {
      delete profiles[oldKey];
    }

    profiles[newKey] = {
      name,
      avatar:
        body.avatar !== undefined
          ? body.avatar || undefined
          : existingAvatar,
    };
    saveProfiles(profiles);

    res.json({profile: profiles[newKey], profiles});
  });

  app.get('/api/leaderboard', (_req, res) => {
    const reports = ensureStore();
    const profiles = ensureProfiles();
    const leaderboard = computeLeaderboard(reports, profiles);
    res.json({leaderboard});
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
