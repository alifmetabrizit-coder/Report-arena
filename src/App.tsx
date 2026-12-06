import {useCallback, useEffect, useMemo, useState} from 'react';
import {CheckCircle2, AlertCircle} from 'lucide-react';
import type {
  AdminStatus,
  DailyReport,
  DailyTargets,
  LeaderboardEntry,
  ReportMetrics,
  ThemeMode,
  UserProfile,
} from './types';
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

const DEFAULT_METRICS: ReportMetrics = {
  totalId: 34,
  usaId: 20,
  bdId: 14,
  warmupId: 0,
  dlSubmitted: 10,
  dlSuccessful: 8,
  liveId: 28,
  posts: 18,
  totalLead: 4,
};

const DEFAULT_TARGETS: DailyTargets = {
  postsTarget: 30,
  leadsTarget: 5,
};

export default function App() {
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
  const [metrics, setMetrics] = useState<ReportMetrics>(DEFAULT_METRICS);
  const [note, setNote] = useState<string>('');

  const [allReports, setAllReports] = useState<DailyReport[]>([]);
  const [knownUsers, setKnownUsers] = useState<string[]>(['Alif']);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmittingQuick, setIsSubmittingQuick] = useState<boolean>(false);
  const [isSubmittingFull, setIsSubmittingFull] = useState<boolean>(false);
  const [hasInitializedMetrics, setHasInitializedMetrics] = useState<boolean>(false);
  const [justSubmitted, setJustSubmitted] = useState<boolean>(false);
  const [bossModalOpen, setBossModalOpen] = useState<boolean>(false);
  const [celebrationOpen, setCelebrationOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    configured: false,
    envOverride: false,
    isAdmin: false,
  });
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

  const fetchAllData = useCallback(
    async (applyLatestToForm = false) => {
      setIsLoading(true);
      try {
        const [reportsRes, lbRes, adminRes] = await Promise.all([
          fetch('/api/reports'),
          fetch('/api/leaderboard'),
          fetch('/api/admin/status', {
            headers: adminToken
              ? {Authorization: `Bearer ${adminToken}`}
              : undefined,
          }),
        ]);
        if (!reportsRes.ok || !lbRes.ok) {
          throw new Error('Failed to fetch data');
        }
        const reportsJson = (await reportsRes.json()) as {
          reports: DailyReport[];
          users: string[];
          profiles?: Record<string, UserProfile>;
          targets?: DailyTargets;
        };
        const lbJson = (await lbRes.json()) as {
          leaderboard: LeaderboardEntry[];
        };
        if (adminRes.ok) {
          const adminJson = (await adminRes.json()) as AdminStatus;
          setAdminStatus(adminJson);
          if (!adminJson.isAdmin && adminToken) {
            setAdminToken(null);
          }
        }

        setAllReports(reportsJson.reports);
        if (reportsJson.profiles) {
          setProfiles(reportsJson.profiles);
        }
        if (reportsJson.targets) {
          setTargets(reportsJson.targets);
        }
        const mergedUsers = Array.from(
          new Set([userName, ...(reportsJson.users || [])]),
        ).filter(Boolean);
        setKnownUsers(mergedUsers);
        setLeaderboard(lbJson.leaderboard);

        if (applyLatestToForm) {
          const userLatest = reportsJson.reports.find(
            (r) => r.name.toLowerCase() === userName.toLowerCase(),
          );
          if (userLatest) {
            setMetrics({
              totalId: userLatest.totalId,
              usaId: userLatest.usaId,
              bdId: userLatest.bdId,
              warmupId: userLatest.warmupId,
              dlSubmitted: userLatest.dlSubmitted,
              dlSuccessful: userLatest.dlSuccessful,
              liveId: userLatest.liveId,
              posts: userLatest.posts,
              totalLead: userLatest.totalLead,
            });
          }
        }
      } catch {
        showToast('ডাটা লোড করতে সমস্যা হয়েছে', 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [userName, adminToken, showToast],
  );

  useEffect(() => {
    if (!hasInitializedMetrics) {
      setHasInitializedMetrics(true);
      fetchAllData(true);
    }
  }, [fetchAllData, hasInitializedMetrics]);

  // Keep leaderboard, shift summary, and targets synced across all 7 Day Shift members
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllData(false);
    }, 15000);
    const onFocus = () => fetchAllData(false);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchAllData]);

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
    setJustSubmitted(false);
    const url = new URL(window.location.href);
    url.searchParams.set('user', nextName);
    window.history.replaceState({}, '', url.toString());
    const matchedLatest = allReports.find(
      (r) => r.name.toLowerCase() === nextName.toLowerCase(),
    );
    if (matchedLatest) {
      setMetrics({
        totalId: matchedLatest.totalId,
        usaId: matchedLatest.usaId,
        bdId: matchedLatest.bdId,
        warmupId: matchedLatest.warmupId,
        dlSubmitted: matchedLatest.dlSubmitted,
        dlSuccessful: matchedLatest.dlSuccessful,
        liveId: matchedLatest.liveId,
        posts: matchedLatest.posts,
        totalLead: matchedLatest.totalLead,
      });
    } else {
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
      });
    }
    showToast(`প্রোফাইল এখন: ${nextName}`);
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
    });
    setNote('');
    showToast('সব ফিল্ড ০ করা হয়েছে');
  };

  const submitReport = async (submissionType: 'quick' | 'full') => {
    if (submissionType === 'quick') {
      setIsSubmittingQuick(true);
    } else {
      setIsSubmittingFull(true);
    }

    const prevSavedPosts = todaySavedPosts;
    const prevSavedLeads = todaySavedLeads;

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: userName,
          reportDate,
          ...metrics,
          note,
          submissionType,
        }),
      });
      if (!res.ok) {
        throw new Error('Failed to save');
      }
      await fetchAllData(false);
      setJustSubmitted(true);
      showToast(
        submissionType === 'full'
          ? 'রিপোর্ট সেভ ও WhatsApp কপি হয়েছে।'
          : 'কুইক আপডেট সেভ হয়েছে।',
      );

      // Trigger celebration modal if user reached/completed today's target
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
      adminStatus.configured
        ? 'এই কাজের জন্য Alif-এর অ্যাডমিন পিন দিন'
        : 'প্রথমবার অ্যাডমিন পিন সেট করুন (Alif)',
    );
  };

  const handleSetupAdminPin = async (pin: string) => {
    const res = await fetch('/api/admin/setup', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({pin}),
    });
    const json = (await res.json()) as {token?: string; error?: string};
    if (!res.ok || !json.token) {
      throw new Error(json.error || 'অ্যাডমিন পিন সেট করা যায়নি');
    }
    setAdminToken(json.token);
    setAdminStatus({configured: true, envOverride: false, isAdmin: true});
    showToast('অ্যাডমিন পিন সেট ও আনলক হয়েছে (Alif)!');
  };

  const handleLoginAdminPin = async (pin: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({pin}),
    });
    const json = (await res.json()) as {token?: string; error?: string};
    if (!res.ok || !json.token) {
      throw new Error(json.error || 'ভুল অ্যাডমিন পিন!');
    }
    setAdminToken(json.token);
    setAdminStatus((prev) => ({...prev, configured: true, isAdmin: true}));
    showToast('অ্যাডমিন মোড আনলক হয়েছে (Alif)!');
  };

  const handleChangeAdminPin = async (newPin: string) => {
    const res = await fetch('/api/admin/change-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(adminToken ? {Authorization: `Bearer ${adminToken}`} : {}),
      },
      body: JSON.stringify({newPin}),
    });
    const json = (await res.json()) as {ok?: boolean; error?: string};
    if (!res.ok) {
      throw new Error(json.error || 'পিন পরিবর্তন করা যায়নি');
    }
    showToast('নতুন অ্যাডমিন পিন সেভ হয়েছে!');
  };

  const handleLogoutAdmin = () => {
    setAdminToken(null);
    setAdminStatus((prev) => ({...prev, isAdmin: false}));
    showToast('অ্যাডমিন মোড লক করা হয়েছে');
  };

  const handleSaveTargets = async (next: DailyTargets) => {
    try {
      const res = await fetch('/api/targets', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? {Authorization: `Bearer ${adminToken}`} : {}),
        },
        body: JSON.stringify(next),
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAdminStatus((prev) => ({...prev, isAdmin: false}));
        setAdminModalOpen(true);
        showToast('টার্গেট বদলাতে অ্যাডমিন পিন দিন', 'error');
        return;
      }
      if (!res.ok) throw new Error('Failed to save targets');
      const json = (await res.json()) as {targets: DailyTargets};
      setTargets(json.targets);
      showToast(
        `ডেইলি টার্গেট আপডেট হয়েছে: ${json.targets.postsTarget} পোস্ট ও ${json.targets.leadsTarget} লিড!`,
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
    const res = await fetch('/api/profiles', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({oldName, name: newName, avatar}),
    });
    if (!res.ok) {
      throw new Error('Failed to save profile');
    }
    if (userName.toLowerCase() === oldName.toLowerCase()) {
      setUserName(newName);
      const url = new URL(window.location.href);
      url.searchParams.set('user', newName);
      window.history.replaceState({}, '', url.toString());
    }
    await fetchAllData(false);
    showToast(`${newName}-এর প্রোফাইল ও ছবি সেভ হয়েছে!`);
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
          onReload={() => fetchAllData(false)}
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
        />

        {activeTab === 'report' ? (
          <div className="space-y-5">
            <WhatsAppReportSection
              userName={userName}
              reportDate={reportDate}
              onChangeReportDate={setReportDate}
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
        onClose={() => setProfileModalTarget(null)}
        onSaveProfile={handleSaveProfile}
        onCopyProfileLink={handleCopyProfileLink}
      />

      <AdminModal
        open={adminModalOpen}
        adminStatus={adminStatus}
        onClose={() => setAdminModalOpen(false)}
        onSetupAdminPin={handleSetupAdminPin}
        onLoginAdminPin={handleLoginAdminPin}
        onChangeAdminPin={handleChangeAdminPin}
        onLogoutAdmin={handleLogoutAdmin}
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
