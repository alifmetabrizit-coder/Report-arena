import {useCallback, useEffect, useMemo, useState} from 'react';
import {AlertCircle, CheckCircle2, Loader2, LogOut, ShieldAlert, Users} from 'lucide-react';
import {onAuthStateChanged, signOut, type User} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  AdminStatus,
  DailyReport,
  DailyTargets,
  MemberEmailMapping,
  ReportMetrics,
  ThemeMode,
  UserProfile,
} from './types';
import {
  checkIsServerAdmin,
  computeLeaderboardFromReports,
  DEFAULT_TARGETS,
  deleteMemberFromFirestore,
  formatFirestoreTimestamp,
  readAdminPinHash,
  saveAdminPinAndSettings,
  saveAppTargets,
  saveMemberEmailsBatch,
  saveProfileToFirestore,
  saveRestrictTeamEmailsSetting,
  seedInitialDayShiftTeam,
  submitReportToFirestore,
  toSafeInt,
  verifyAdminPinHash,
  type AppSettingsDoc,
} from './services/firestoreStore';
import {AuthScreen} from './components/AuthScreen';
import {BannerHeader} from './components/BannerHeader';
import {QuickReportCard} from './components/QuickReportCard';
import {BossModal} from './components/BossMonitor';
import {
  DailyTargetCard,
  TargetCelebrationModal,
} from './components/DailyTargetCard';
import {WhatsAppReportSection} from './components/WhatsAppReportSection';
import {ShiftSummaryView} from './components/ShiftSummaryView';
import {LeaderboardView} from './components/LeaderboardView';
import {ProfileModal} from './components/ProfileModal';
import {AdminModal} from './components/AdminModal';
import {getTodayDateString} from './utils/formatters';

const ZERO_METRICS: ReportMetrics = {
  totalId: 0,
  usaId: 0,
  bdId: 0,
  warmupId: 0,
  dlSubmitted: 0,
  dlSuccessful: 0,
  liveId: 0,
  posts: 0,
  totalLead: 0,
  idCreated: 0,
};

function reportToMetrics(report: DailyReport): ReportMetrics {
  return {
    totalId: report.totalId,
    usaId: report.usaId,
    bdId: report.bdId,
    warmupId: report.warmupId,
    dlSubmitted: report.dlSubmitted,
    dlSuccessful: report.dlSuccessful,
    liveId: report.liveId,
    posts: report.posts,
    totalLead: report.totalLead,
    idCreated: report.idCreated,
  };
}

const ADMIN_UNLOCK_STORAGE_KEY = 'dayshift_admin_unlock';

function readStoredAdminUnlock(uid: string): string | null {
  try {
    const raw = localStorage.getItem(ADMIN_UNLOCK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {uid?: string; pinSig?: string};
    if (parsed.uid === uid && typeof parsed.pinSig === 'string') {
      return parsed.pinSig;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredAdminUnlock(uid: string, pinHash: string): void {
  try {
    localStorage.setItem(
      ADMIN_UNLOCK_STORAGE_KEY,
      JSON.stringify({uid, pinSig: pinHash.slice(0, 24)}),
    );
  } catch {
    // ignore storage errors
  }
}

function clearStoredAdminUnlock(): void {
  try {
    localStorage.removeItem(ADMIN_UNLOCK_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [userName, setUserName] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const urlUser = params.get('user')?.trim();
    if (urlUser) {
      localStorage.setItem('daily_update_user_name', urlUser);
      return urlUser;
    }
    return localStorage.getItem('daily_update_user_name') || 'Alif';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('daily_update_theme');
    return saved === 'cream' ? 'cream' : 'dark';
  });

  const [activeTab, setActiveTab] = useState<'report' | 'shift' | 'leaderboard'>(
    'report',
  );
  const [isWhatsAppExpanded, setIsWhatsAppExpanded] = useState<boolean>(true);
  const [reportDate, setReportDate] = useState<string>(() => getTodayDateString());
  const [shiftDate, setShiftDate] = useState<string>(() => getTodayDateString());
  const [metrics, setMetrics] = useState<ReportMetrics>(ZERO_METRICS);
  const [note, setNote] = useState<string>('');

  const [allReports, setAllReports] = useState<DailyReport[]>([]);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [appSettings, setAppSettings] = useState<AppSettingsDoc>({
    postsTarget: DEFAULT_TARGETS.postsTarget,
    leadsTarget: DEFAULT_TARGETS.leadsTarget,
    pinConfigured: false,
    seeded: false,
    restrictToTeamEmails: false,
  });
  const [isServerAdmin, setIsServerAdmin] = useState<boolean>(false);
  const [storedPinHash, setStoredPinHash] = useState<string | null>(null);
  const [isPinUnlocked, setIsPinUnlocked] = useState<boolean>(false);
  const [memberEmails, setMemberEmails] = useState<MemberEmailMapping[]>([]);
  const [myMappedMemberName, setMyMappedMemberName] = useState<string | null>(null);
  const [emailCheckReady, setEmailCheckReady] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmittingQuick, setIsSubmittingQuick] = useState<boolean>(false);
  const [isSubmittingFull, setIsSubmittingFull] = useState<boolean>(false);
  const [isSeedingTeam, setIsSeedingTeam] = useState<boolean>(false);
  const [appliedMetricsForUser, setAppliedMetricsForUser] = useState<string | null>(
    null,
  );
  const [justSubmitted, setJustSubmitted] = useState<boolean>(false);
  const [bossModalOpen, setBossModalOpen] = useState<boolean>(false);
  const [celebrationOpen, setCelebrationOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [profileModalTarget, setProfileModalTarget] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({message, type});
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3200);
    },
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('daily_update_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('daily_update_user_name', userName);
  }, [userName]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setIsServerAdmin(false);
        setStoredPinHash(null);
        setIsPinUnlocked(false);
        setMemberEmails([]);
        setMyMappedMemberName(null);
        setEmailCheckReady(false);
        setAllReports([]);
        setProfiles({});
        setIsLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = firebaseUser?.uid ?? '';
  const userEmail = firebaseUser?.email ?? '';
  const emailVerified = Boolean(firebaseUser?.emailVerified);

  // Resolve server admin status & persistent PIN state
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    let cancelled = false;

    const loadAdminState = async () => {
      try {
        const serverAdmin = await checkIsServerAdmin(uid, userEmail, emailVerified);
        if (cancelled) return;
        setIsServerAdmin(serverAdmin);

        if (serverAdmin) {
          const pinHash = await readAdminPinHash();
          if (cancelled) return;
          setStoredPinHash(pinHash);
          if (pinHash) {
            const unlockedSig = readStoredAdminUnlock(uid);
            setIsPinUnlocked(unlockedSig === pinHash.slice(0, 24));
          } else {
            setIsPinUnlocked(false);
          }
        } else {
          setStoredPinHash(null);
          setIsPinUnlocked(false);
        }
      } catch (err) {
        console.error('Admin check error:', err);
      }
    };

    void loadAdminState();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userEmail, emailVerified]);

  // Attach real-time Firestore listeners only when authenticated & verified
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    setIsLoading(true);

    const reportsQuery = query(
      collection(db, 'reports'),
      where('teamId', '==', 'day-shift'),
      limit(500),
    );
    const unsubReports = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const nextReports: DailyReport[] = snapshot.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              id: typeof raw.id === 'string' ? raw.id : d.id,
              name: typeof raw.name === 'string' ? raw.name : 'Member',
              reportDate:
                typeof raw.reportDate === 'string'
                  ? raw.reportDate
                  : getTodayDateString(),
              totalId: toSafeInt(raw.totalId),
              usaId: toSafeInt(raw.usaId),
              bdId: toSafeInt(raw.bdId),
              warmupId: toSafeInt(raw.warmupId),
              dlSubmitted: toSafeInt(raw.dlSubmitted),
              dlSuccessful: toSafeInt(raw.dlSuccessful),
              liveId: toSafeInt(raw.liveId),
              posts: toSafeInt(raw.posts),
              totalLead: toSafeInt(raw.totalLead),
              idCreated: toSafeInt(raw.idCreated),
              note: typeof raw.note === 'string' ? raw.note : '',
              submissionType:
                raw.submissionType === 'full'
                  ? ('full' as const)
                  : ('quick' as const),
              createdByUid:
                typeof raw.createdByUid === 'string'
                  ? raw.createdByUid
                  : undefined,
              createdAt: formatFirestoreTimestamp(raw.createdAt),
            };
          })
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
        setAllReports(nextReports);
        setIsLoading(false);
      },
      (error) => {
        setIsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'reports');
      },
    );

    const profilesQuery = query(
      collection(db, 'profiles'),
      where('teamId', '==', 'day-shift'),
      limit(100),
    );
    const unsubProfiles = onSnapshot(
      profilesQuery,
      (snapshot) => {
        const nextProfiles: Record<string, UserProfile> = {};
        for (const d of snapshot.docs) {
          const raw = d.data() as {name?: string; avatar?: string};
          if (raw?.name) {
            nextProfiles[raw.name.trim().toLowerCase()] = {
              name: raw.name.trim(),
              avatar: raw.avatar || undefined,
            };
          }
        }
        setProfiles(nextProfiles);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'profiles');
      },
    );

    const settingsRef = doc(db, 'settings', 'app');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data() as Partial<AppSettingsDoc>;
          setAppSettings({
            postsTarget: Math.max(
              1,
              toSafeInt(raw.postsTarget, DEFAULT_TARGETS.postsTarget, 9999),
            ),
            leadsTarget: Math.max(
              1,
              toSafeInt(raw.leadsTarget, DEFAULT_TARGETS.leadsTarget, 9999),
            ),
            pinConfigured: Boolean(raw.pinConfigured),
            seeded: Boolean(raw.seeded),
            restrictToTeamEmails: Boolean(raw.restrictToTeamEmails),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/app');
      },
    );

    const normalizedEmail = userEmail.trim().toLowerCase();
    let unsubMyEmail: (() => void) | undefined;
    if (normalizedEmail) {
      const myEmailQuery = query(
        collection(db, 'member_emails'),
        where('email', '==', normalizedEmail),
        limit(1),
      );
      unsubMyEmail = onSnapshot(
        myEmailQuery,
        (snapshot) => {
          if (!snapshot.empty) {
            const data = snapshot.docs[0].data() as {memberName?: string};
            setMyMappedMemberName(data.memberName?.trim() || null);
          } else {
            setMyMappedMemberName(null);
          }
          setEmailCheckReady(true);
        },
        (error) => {
          setEmailCheckReady(true);
          handleFirestoreError(error, OperationType.LIST, 'member_emails');
        },
      );
    } else {
      setEmailCheckReady(true);
    }

    return () => {
      unsubReports();
      unsubProfiles();
      unsubSettings();
      unsubMyEmail?.();
    };
  }, [authReady, uid, userEmail, emailVerified]);

  // Admin-only full team email roster listener
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !isServerAdmin) {
      setMemberEmails([]);
      return;
    }
    const allEmailsQuery = query(collection(db, 'member_emails'), limit(50));
    const unsubscribe = onSnapshot(
      allEmailsQuery,
      (snapshot) => {
        const list: MemberEmailMapping[] = snapshot.docs.map((d) => {
          const raw = d.data() as {memberName?: string; email?: string};
          return {
            id: d.id,
            memberName: raw.memberName || d.id,
            email: raw.email || '',
          };
        });
        setMemberEmails(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'member_emails');
      },
    );
    return unsubscribe;
  }, [authReady, uid, emailVerified, isServerAdmin]);

  // Auto-select team member profile matching signed-in Gmail
  useEffect(() => {
    if (!myMappedMemberName) return;
    if (isServerAdmin && isPinUnlocked) return;
    if (userName.toLowerCase() !== myMappedMemberName.toLowerCase()) {
      setUserName(myMappedMemberName);
      const url = new URL(window.location.href);
      url.searchParams.set('user', myMappedMemberName);
      window.history.replaceState({}, '', url.toString());
    }
  }, [myMappedMemberName, isServerAdmin, isPinUnlocked, userName]);

  // Apply active user's saved report metrics (date match first, else user's latest, else 0)
  // Re-runs cleanly if auto-mapping resolves to a different userName after initial load
  useEffect(() => {
    if (allReports.length === 0) return;
    if (
      appliedMetricsForUser &&
      appliedMetricsForUser.toLowerCase() === userName.toLowerCase()
    ) {
      return;
    }
    const lowerName = userName.toLowerCase();
    const dateMatch = allReports.find(
      (r) => r.name.toLowerCase() === lowerName && r.reportDate === reportDate,
    );
    const latestMatch = allReports.find((r) => r.name.toLowerCase() === lowerName);
    const matched = dateMatch ?? latestMatch;

    if (matched) {
      setMetrics(reportToMetrics(matched));
      if (dateMatch) {
        setNote(dateMatch.note ?? '');
      }
    } else {
      setMetrics(ZERO_METRICS);
      setNote('');
    }
    setAppliedMetricsForUser(userName);
  }, [allReports, userName, reportDate, isLoading, appliedMetricsForUser]);

  const targets: DailyTargets = useMemo(
    () => ({
      postsTarget: appSettings.postsTarget,
      leadsTarget: appSettings.leadsTarget,
    }),
    [appSettings.postsTarget, appSettings.leadsTarget],
  );

  const adminStatus: AdminStatus = useMemo(
    () => ({
      configured: Boolean(appSettings.pinConfigured || storedPinHash),
      envOverride: false,
      isAdmin: Boolean(isServerAdmin && isPinUnlocked),
      isServerAdmin,
    }),
    [appSettings.pinConfigured, storedPinHash, isServerAdmin, isPinUnlocked],
  );

  const knownUsers = useMemo(() => {
    const names = new Set<string>([userName]);
    for (const r of allReports) {
      if (r.name.trim()) names.add(r.name.trim());
    }
    for (const p of Object.values(profiles)) {
      if (p.name.trim()) names.add(p.name.trim());
    }
    return Array.from(names).filter(Boolean);
  }, [userName, allReports, profiles]);

  const leaderboard = useMemo(
    () => computeLeaderboardFromReports(allReports, profiles),
    [allReports, profiles],
  );

  const todayDate = getTodayDateString();

  const userReports = useMemo(() => {
    return allReports.filter(
      (r) => r.name.toLowerCase() === userName.toLowerCase(),
    );
  }, [allReports, userName]);

  const latestUserReport = userReports[0];
  const todayUserReport = useMemo(() => {
    return userReports.find((r) => r.reportDate === todayDate);
  }, [userReports, todayDate]);

  const todaySavedPosts = todayUserReport?.posts ?? 0;
  const todaySavedLeads = todayUserReport?.totalLead ?? 0;

  const userLeaderboardEntry = useMemo(() => {
    return leaderboard.find(
      (entry) => entry.name.toLowerCase() === userName.toLowerCase(),
    );
  }, [leaderboard, userName]);

  const userRank = userLeaderboardEntry?.rank ?? leaderboard.length + 1;

  const handleChangeUserName = (nextName: string) => {
    setUserName(nextName);
    setAppliedMetricsForUser(nextName);
    setJustSubmitted(false);
    const url = new URL(window.location.href);
    url.searchParams.set('user', nextName);
    window.history.replaceState({}, '', url.toString());
    const lowerNext = nextName.toLowerCase();
    const dateMatch = allReports.find(
      (r) => r.name.toLowerCase() === lowerNext && r.reportDate === reportDate,
    );
    const matchedLatest =
      dateMatch ?? allReports.find((r) => r.name.toLowerCase() === lowerNext);
    if (matchedLatest) {
      setMetrics(reportToMetrics(matchedLatest));
      setNote(dateMatch?.note ?? '');
    } else {
      setMetrics(ZERO_METRICS);
      setNote('');
    }
    showToast(`প্রোফাইল এখন: ${nextName}`);
  };

  const handleChangeReportDate = (nextDate: string) => {
    setReportDate(nextDate);
    setJustSubmitted(false);
    const lowerName = userName.toLowerCase();
    const dateMatch = allReports.find(
      (r) => r.name.toLowerCase() === lowerName && r.reportDate === nextDate,
    );
    if (dateMatch) {
      setMetrics(reportToMetrics(dateMatch));
      setNote(dateMatch.note ?? '');
    } else {
      const latestMatch = allReports.find(
        (r) => r.name.toLowerCase() === lowerName,
      );
      setMetrics(latestMatch ? reportToMetrics(latestMatch) : ZERO_METRICS);
      setNote('');
    }
  };

  const handleQuickLiveChange = (nextLive: number) => {
    setJustSubmitted(false);
    setMetrics((prev) => ({
      ...prev,
      liveId: nextLive,
      totalId: nextLive + prev.warmupId,
    }));
  };

  const handleQuickWarmupChange = (nextWarmup: number) => {
    setJustSubmitted(false);
    setMetrics((prev) => ({
      ...prev,
      warmupId: nextWarmup,
      totalId: prev.liveId + nextWarmup,
    }));
  };

  const handleMetricChange = (field: keyof ReportMetrics, value: number) => {
    setJustSubmitted(false);
    setMetrics((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleResetAll = () => {
    setJustSubmitted(false);
    setMetrics({
      totalId: 0,
      usaId: 0,
      bdId: 0,
      warmupId: 0,
      dlSubmitted: 0,
      dlSuccessful: 0,
      liveId: 0,
      posts: 0,
      totalLead: 0,
      idCreated: 0,
    });
    setNote('');
    showToast('সব ফিল্ড ০ করা হয়েছে');
  };

  const submitReport = async (submissionType: 'quick' | 'full') => {
    if (!uid) return;
    if (submissionType === 'quick') {
      setIsSubmittingQuick(true);
    } else {
      setIsSubmittingFull(true);
    }

    const prevSavedPosts = todaySavedPosts;
    const prevSavedLeads = todaySavedLeads;

    try {
      await submitReportToFirestore({
        uid,
        name: userName,
        reportDate,
        metrics,
        note,
        submissionType,
      });
      setJustSubmitted(true);
      showToast(
        submissionType === 'full'
          ? 'রিপোর্ট সেভ ও WhatsApp কপি হয়েছে।'
          : 'কুইক আপডেট সেভ হয়েছে।',
      );

      if (submissionType === 'full' && reportDate === todayDate) {
        const hitPostsNow =
          metrics.posts >= targets.postsTarget &&
          prevSavedPosts < targets.postsTarget;
        const hitLeadsNow =
          metrics.totalLead >= targets.leadsTarget &&
          prevSavedLeads < targets.leadsTarget;
        const completedBoth =
          metrics.posts >= targets.postsTarget &&
          metrics.totalLead >= targets.leadsTarget;

        if (completedBoth || hitPostsNow || hitLeadsNow) {
          setCelebrationOpen(true);
        }
      }
    } catch {
      showToast('রিপোর্ট সেভ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsSubmittingQuick(false);
      setIsSubmittingFull(false);
    }
  };

  const handleRequireAdmin = () => {
    setAdminModalOpen(true);
    showToast(
      !isServerAdmin
        ? 'অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন'
        : adminStatus.configured
          ? 'এই কাজের জন্য Alif-এর অ্যাডমিন পিন দিন'
          : 'প্রথমবার অ্যাডমিন পিন সেট করুন (Alif)',
    );
  };

  const handleSetupAdminPin = async (pin: string) => {
    if (!uid || !isServerAdmin) {
      throw new Error('শুধুমাত্র Alif-এর অ্যাডমিন অ্যাকাউন্ট থেকে পিন সেট করা যাবে');
    }
    const newHash = await saveAdminPinAndSettings(uid, pin, appSettings);
    setStoredPinHash(newHash);
    setIsPinUnlocked(true);
    writeStoredAdminUnlock(uid, newHash);
    showToast('অ্যাডমিন পিন স্থায়ীভাবে সেভ ও আনলক হয়েছে (Alif)!');
  };

  const handleLoginAdminPin = async (pin: string) => {
    if (!uid || !isServerAdmin) {
      throw new Error('অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন');
    }
    const hash = storedPinHash ?? (await readAdminPinHash());
    if (!hash) {
      throw new Error('এখনো কোনো পিন সেট করা হয়নি');
    }
    setStoredPinHash(hash);
    const ok = await verifyAdminPinHash(pin, hash);
    if (!ok) {
      throw new Error('ভুল অ্যাডমিন পিন!');
    }
    setIsPinUnlocked(true);
    writeStoredAdminUnlock(uid, hash);
    showToast('অ্যাডমিন মোড আনলক হয়েছে (Alif)!');
  };

  const handleChangeAdminPin = async (newPin: string) => {
    if (!uid || !isServerAdmin) {
      throw new Error('অ্যাডমিন অনুমতি নেই');
    }
    const newHash = await saveAdminPinAndSettings(uid, newPin, appSettings);
    setStoredPinHash(newHash);
    setIsPinUnlocked(true);
    writeStoredAdminUnlock(uid, newHash);
    showToast('নতুন অ্যাডমিন পিন স্থায়ীভাবে সেভ হয়েছে!');
  };

  const handleLogoutAdmin = () => {
    clearStoredAdminUnlock();
    setIsPinUnlocked(false);
    showToast('অ্যাডমিন মোড লক করা হয়েছে');
  };

  const handleSignOutGoogle = async () => {
    clearStoredAdminUnlock();
    await signOut(auth);
    showToast('লগআউট সম্পন্ন হয়েছে');
  };

  const handleSaveTargets = async (next: DailyTargets) => {
    if (!uid || !adminStatus.isAdmin) {
      handleRequireAdmin();
      return;
    }
    try {
      const saved = await saveAppTargets(uid, next, appSettings);
      showToast(
        `ডেইলি টার্গেট আপডেট হয়েছে: ${saved.postsTarget} পোস্ট ও ${saved.leadsTarget} লিড!`,
      );
    } catch {
      showToast('টার্গেট সেভ করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleSaveProfile = async ({
    oldName,
    newName,
    avatar,
  }: {
    oldName: string;
    newName: string;
    avatar: string | undefined;
  }) => {
    if (!uid) return;
    const savedName = await saveProfileToFirestore({
      uid,
      isAdmin: adminStatus.isAdmin,
      oldName,
      newName,
      avatar,
      reports: allReports,
    });
    if (userName.toLowerCase() === oldName.toLowerCase()) {
      setUserName(savedName);
      const url = new URL(window.location.href);
      url.searchParams.set('user', savedName);
      window.history.replaceState({}, '', url.toString());
    }
    showToast(`${savedName}-এর প্রোফাইল ও ছবি স্থায়ীভাবে সেভ হয়েছে!`);
  };

  const handleDeleteMember = async (memberName: string) => {
    if (!uid || !adminStatus.isAdmin) {
      handleRequireAdmin();
      return;
    }
    try {
      await deleteMemberFromFirestore(memberName, allReports);
      if (userName.toLowerCase() === memberName.trim().toLowerCase()) {
        setUserName('Alif');
        const url = new URL(window.location.href);
        url.searchParams.set('user', 'Alif');
        window.history.replaceState({}, '', url.toString());
      }
      showToast(`${memberName}-এর ডাটা মুছে ফেলা হয়েছে।`);
    } catch {
      showToast('সদস্য মুছে ফেলতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleCopyProfileLink = async (name: string) => {
    const url = new URL(window.location.origin);
    url.searchParams.set('user', name);
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast(`${name}-এর ব্যক্তিগত আপডেট লিংক কপি হয়েছে!`);
    } catch {
      showToast(`লিংক: ${url.toString()}`);
    }
  };

  const handleSeedDefaultTeam = async () => {
    if (!uid || !adminStatus.isAdmin) {
      handleRequireAdmin();
      return;
    }
    setIsSeedingTeam(true);
    try {
      await seedInitialDayShiftTeam(uid, appSettings);
      showToast('ডে-শিফটের ৭ জন সদস্যের ডাটা সফলভাবে যুক্ত হয়েছে!');
    } catch {
      showToast('টিম ডাটা যুক্ত করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsSeedingTeam(false);
    }
  };

  const handleSaveMemberEmails = async (
    entries: Array<{memberName: string; email: string}>,
  ) => {
    if (!uid || !adminStatus.isAdmin) {
      handleRequireAdmin();
      return;
    }
    await saveMemberEmailsBatch(uid, entries);
    showToast('টিম সদস্যদের Gmail লিস্ট স্থায়ীভাবে সেভ হয়েছে!');
  };

  const handleToggleRestrictEmails = async (nextValue: boolean) => {
    if (!uid || !adminStatus.isAdmin) {
      handleRequireAdmin();
      return;
    }
    try {
      await saveRestrictTeamEmailsSetting(uid, nextValue, appSettings);
      showToast(
        nextValue
          ? 'এখন শুধুমাত্র যুক্ত Gmail গুলোই অ্যাপে ঢুকতে পারবে।'
          : 'সব ভেরিফাইড Google অ্যাকাউন্টের জন্য উন্মুক্ত করা হয়েছে।',
      );
    } catch {
      showToast('সেটিংস সেভ করতে সমস্যা হয়েছে', 'error');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2563EB]" />
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthScreen pendingUserName={userName} />;
  }

  if (
    appSettings.restrictToTeamEmails &&
    !isServerAdmin &&
    emailCheckReady &&
    !myMappedMemberName
  ) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-amber-500" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              টিম অনুমতি প্রয়োজন
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              আপনার <strong className="text-slate-900 dark:text-white">{userEmail}</strong> অ্যাকাউন্টটি এখনো ডে-শিফট টিম লিস্টে যুক্ত করা হয়নি। অনুগ্রহ করে অ্যাডমিন <strong className="text-[#2563EB] dark:text-sky-400">Alif</strong>-কে আপনার Gmail টি যুক্ত করতে বলুন।
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOutGoogle}
            className="press-feedback w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>অন্য Google অ্যাকাউন্ট দিয়ে লগইন করুন</span>
          </button>
        </div>
      </div>
    );
  }

  const activeUserAvatar = profiles[userName.toLowerCase()]?.avatar;
  const modalTargetKey = profileModalTarget?.toLowerCase() ?? '';
  const modalTargetAvatar = profiles[modalTargetKey]?.avatar;

  return (
    <div
      id="top"
      className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-200"
    >
      <main className="mx-auto max-w-[1380px] px-4 py-4 sm:px-6 sm:py-5 space-y-5">
        <BannerHeader
          userName={userName}
          onChangeUserName={handleChangeUserName}
          knownUsers={knownUsers}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'cream' : 'dark'))
          }
          onReload={() => showToast('সব ডাটা ক্লাউডের সাথে লাইভ সিঙ্ক হচ্ছে')}
          isReloading={isLoading}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          userRank={userRank}
          onOpenBossModal={() => setBossModalOpen(true)}
          onCopyProfileLink={handleCopyProfileLink}
          userAvatar={activeUserAvatar}
          onOpenProfileModal={() => setProfileModalTarget(userName)}
          isAdmin={adminStatus.isAdmin}
          adminConfigured={adminStatus.configured}
          onOpenAdminModal={() => setAdminModalOpen(true)}
          onSignOutGoogle={handleSignOutGoogle}
        />

        {allReports.length === 0 && !isLoading && isServerAdmin && !appSettings.seeded && (
          <div className="rounded-2xl p-4 bg-blue-500/10 border border-blue-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
              <Users className="w-5 h-5 text-[#2563EB] dark:text-sky-400 shrink-0" />
              <span>
                ক্লাউড ডাটাবেস প্রস্তুত! চাইলে ১ ক্লিকে ডে-শিফটের ৭ জন টিম মেম্বারের প্রাথমিক ডাটা যুক্ত করতে পারেন।
              </span>
            </div>
            <button
              type="button"
              onClick={handleSeedDefaultTeam}
              disabled={isSeedingTeam}
              className="press-feedback h-9.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSeedingTeam ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>যুক্ত হচ্ছে...</span>
                </>
              ) : (
                <span>৭ জন টিম মেম্বার যুক্ত করুন</span>
              )}
            </button>
          </div>
        )}

        {activeTab === 'report' ? (
          <div className="space-y-5">
            <WhatsAppReportSection
              userName={userName}
              reportDate={reportDate}
              onChangeReportDate={handleChangeReportDate}
              metrics={metrics}
              onChangeMetric={handleMetricChange}
              onResetAll={handleResetAll}
              note={note}
              onChangeNote={setNote}
              isExpanded={isWhatsAppExpanded}
              onToggleExpand={() => setIsWhatsAppExpanded((v) => !v)}
              onSubmitFullReport={() => submitReport('full')}
              isSubmitting={isSubmittingFull}
              onCopySuccess={(msg) => showToast(msg)}
            />

            {/* Quick Update + Daily Target Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 flex">
                <div className="w-full">
                  <QuickReportCard
                    liveId={metrics.liveId}
                    warmupId={metrics.warmupId}
                    totalId={metrics.totalId}
                    onChangeLiveId={handleQuickLiveChange}
                    onChangeWarmupId={handleQuickWarmupChange}
                    onQuickSubmit={() => submitReport('quick')}
                    isSubmitting={isSubmittingQuick}
                    lastSubmittedAt={latestUserReport?.createdAt}
                  />
                </div>
              </div>

              <div className="lg:col-span-5 flex">
                <div className="w-full">
                  <DailyTargetCard
                    userName={userName}
                    targets={targets}
                    savedPosts={todaySavedPosts}
                    savedLeads={todaySavedLeads}
                    livePosts={metrics.posts}
                    liveLeads={metrics.totalLead}
                    isEditingToday={reportDate === todayDate}
                    isAdmin={adminStatus.isAdmin}
                    onRequireAdmin={handleRequireAdmin}
                    onSaveTargets={handleSaveTargets}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'shift' ? (
          <ShiftSummaryView
            reports={allReports}
            knownUsers={knownUsers}
            profiles={profiles}
            targets={targets}
            selectedDate={shiftDate}
            currentUserName={userName}
            isAdmin={adminStatus.isAdmin}
            onChangeSelectedDate={setShiftDate}
            onSelectUser={(name) => {
              if (
                !adminStatus.isAdmin &&
                name.toLowerCase() !== userName.toLowerCase()
              ) {
                handleRequireAdmin();
                return;
              }
              handleChangeUserName(name);
              setActiveTab('report');
            }}
            onDeleteMember={handleDeleteMember}
            onBackToReport={() => setActiveTab('report')}
            onCopySuccess={(msg) => showToast(msg)}
          />
        ) : (
          <LeaderboardView
            entries={leaderboard}
            reports={allReports}
            targets={targets}
            todayDate={todayDate}
            currentUserName={userName}
            isAdmin={adminStatus.isAdmin}
            onRequireAdmin={handleRequireAdmin}
            onSelectUser={(name) => {
              if (
                !adminStatus.isAdmin &&
                name.toLowerCase() !== userName.toLowerCase()
              ) {
                handleRequireAdmin();
                return;
              }
              handleChangeUserName(name);
              setActiveTab('report');
            }}
            onCopyProfileLink={handleCopyProfileLink}
            onOpenProfileModal={(name) => setProfileModalTarget(name)}
            onBackToReport={() => setActiveTab('report')}
          />
        )}
      </main>

      <ProfileModal
        open={profileModalTarget !== null}
        targetName={profileModalTarget ?? userName}
        currentAvatar={modalTargetAvatar}
        isAdmin={adminStatus.isAdmin}
        onClose={() => setProfileModalTarget(null)}
        onSaveProfile={handleSaveProfile}
        onDeleteMember={handleDeleteMember}
        onCopyProfileLink={handleCopyProfileLink}
      />

      <AdminModal
        open={adminModalOpen}
        adminStatus={adminStatus}
        userEmail={userEmail}
        knownUsers={knownUsers}
        memberEmails={memberEmails}
        restrictToTeamEmails={appSettings.restrictToTeamEmails}
        onClose={() => setAdminModalOpen(false)}
        onSetupAdminPin={handleSetupAdminPin}
        onLoginAdminPin={handleLoginAdminPin}
        onChangeAdminPin={handleChangeAdminPin}
        onSaveMemberEmails={handleSaveMemberEmails}
        onToggleRestrictEmails={handleToggleRestrictEmails}
        onLogoutAdmin={handleLogoutAdmin}
        onSignOutGoogle={handleSignOutGoogle}
      />

      <BossModal
        open={bossModalOpen}
        onClose={() => setBossModalOpen(false)}
        metrics={metrics}
        justSubmitted={justSubmitted}
      />

      <TargetCelebrationModal
        open={celebrationOpen}
        userName={userName}
        posts={Math.max(todaySavedPosts, metrics.posts)}
        leads={Math.max(todaySavedLeads, metrics.totalLead)}
        targets={targets}
        onClose={() => setCelebrationOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 max-w-sm rounded-xl px-4 py-3 shadow-xl border flex items-center gap-2.5 text-sm font-semibold ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-100 border-rose-700'
              : 'bg-[#111827] text-slate-100 border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
