import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Shield,
  Tent,
  Mail,
  Building2,
  Sparkles,
  CheckCircle2,
  MapPin,
  Download,
  Upload,
  Star,
  CalendarDays,
  Server,
  Cloud,
} from 'lucide-react';
import programsData from '../data/programs.json';
import { SEED_ID_CAMPS } from '../data/seedCamps';
import {
  ClassNeedScore,
  Division,
  ProgramRosterIntel,
  SoccerProgram,
} from '../types/program';
import {
  AthleteProfile,
  CampStatus,
  IdCamp,
  OutreachLog,
  OutreachStatus,
  ShowcaseSchedule,
} from '../types/recruiting';
import { DivisionFilter, DivisionTabs } from './DivisionTabs';
import {
  FilterBar,
  FilterState,
  FilterSummaryCounts,
  SortField,
} from './FilterBar';
import { ProgramTable } from './ProgramTable';
import { ProgramDetailDrawer } from './ProgramDetailDrawer';
import { IdCampTab } from './IdCampTab';
import { OutreachTrackerTab } from './OutreachTrackerTab';
import { EmailTemplateModal } from './EmailTemplateModal';
import { CloudSyncModal } from './CloudSyncModal';
import {
  CloudSyncConfig,
  pullCloudSyncGist,
  pushCloudSyncGist,
} from '../utils/cloudSync';
import {
  classifyInternationalCap,
  computeInternationalPct,
  diffLocalDays,
  getLocalIsoDate,
  mergeCampsWithSeed as mergeSeedCamps,
  mergeProgramWithRosterIntel,
  NCAA_2029_D1_DIRECT_CONTACT_DATE,
} from '../utils/recruitingLogic';
import { IS_DEMO_MODE } from '../utils/demoMode';

type MainWorkspaceTab = 'programs' | 'camps' | 'outreach';

const STORAGE_PREFIX = IS_DEMO_MODE ? 'demo_' : '';
const STORAGE_KEYS = {
  CAMPS: `${STORAGE_PREFIX}recruiting2029_camps_v1`,
  BUDGET: `${STORAGE_PREFIX}recruiting2029_camp_budget_v1`,
  OUTREACH: `${STORAGE_PREFIX}recruiting2029_outreach_logs_v1`,
  NOTES: `${STORAGE_PREFIX}recruiting2029_program_notes_v1`,
  ROSTER_INTEL: `${STORAGE_PREFIX}recruiting2029_roster_intel_v1`,
  PROFILE: `${STORAGE_PREFIX}recruiting2029_athlete_profile_v1`,
  FAVORITES: `${STORAGE_PREFIX}recruiting2029_favorite_programs_v1`,
  SHOWCASE: `${STORAGE_PREFIX}recruiting2029_showcase_schedule_v1`,
  CLOUD_SYNC: `${STORAGE_PREFIX}recruiting2029_cloud_sync_config_v1`,
};

const getStore = (): Storage => (IS_DEMO_MODE ? sessionStorage : localStorage);

const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  state: 'ALL',
  needScore: 'ALL',
  internationalCap: 'ALL',
  maxNetPrice: 45000,
  withinFourHoursOfDelco: false,
  favoritesOnly: false,
  sortBy: 'favorites',
  sortAsc: true,
};

const DEFAULT_ATHLETE_PROFILE: AthleteProfile = {
  playerName: 'Alex Mercer',
  clubName: 'Mid-Atlantic FC',
  jerseyNumber: '1',
  gpa: '3.92',
  height: "6'2\"",
  weight: '180',
  highSchool: 'Suburban Philadelphia HS',
  playerPhone: '(215) 555-0148',
  playerEmail: 'alex.mercer2029@example.com',
  ncaaId: '2500001234',
  highlightLink: 'https://hudl.com/v/2029-gk-demo-highlights',
  fullGameLink: 'https://veo.co/matches/2029-ecnl-demo-half',
};

const DEFAULT_SHOWCASE_SCHEDULE: ShowcaseSchedule = {
  eventName: 'ECNL Boys Regional Showcase',
  cityState: 'Downingtown, PA',
  locationName: 'United Sports Training Center',
  game1: {
    date: 'Fri, Dec 4',
    time: '11:00 AM',
    opponent: 'PDA Hibernian ECNL',
    fieldNumber: '4',
  },
  game2: {
    date: 'Sat, Dec 5',
    time: '1:30 PM',
    opponent: 'Penn Fusion ECNL',
    fieldNumber: '2',
  },
  game3: {
    date: 'Sun, Dec 6',
    time: '10:00 AM',
    opponent: 'Pipeline SC ECNL',
    fieldNumber: '1',
  },
};

const INITIAL_OUTREACH_LOGS: OutreachLog[] = [
  {
    id: 'seed-log-1',
    programId: 'villanova',
    schoolName: 'Villanova University',
    division: 'D1',
    coachName: 'Mark Fetrow',
    coachEmail: 'mark.fetrow@villanova.edu',
    dateSent: '2026-10-12',
    category: 'ID Camp Inquiry',
    status: 'Pre-Contact Logged',
    isPreContactRule: true,
    subjectLine:
      "Question regarding Nova Men's Soccer Summer Prospect ID Camp Goalkeeper Curriculum - Alex Mercer (2029 GK)",
    bodyText:
      'Inquired about goalkeeper-specific training session logistics and video recording availability prior to registering for the Villanova Prospect ID Camp.',
  },
  {
    id: 'seed-log-2',
    programId: 'haverford',
    schoolName: 'Haverford College',
    division: 'D3',
    coachName: 'Zach Rabacon',
    coachEmail: 'msoccer@haverford.edu',
    dateSent: '2026-10-15',
    category: 'Showcase Schedule',
    status: 'Sent',
    isPreContactRule: false,
    subjectLine: 'ECNL Showcase Schedule - Class of 2029 Goalkeeper - Alex Mercer',
    bodyText:
      'Shared upcoming Mid-Atlantic FC ECNL Fall Showcase schedule and 2-minute highlight video ahead of the East Coast ID Fall High Academic Clinic.',
  },
];

const NEED_SCORE_WEIGHT: Record<ClassNeedScore, number> = {
  High: 1,
  Medium: 2,
  Low: 3,
  Unverified: 4,
};

const DIVISION_WEIGHT: Record<Division, number> = {
  D1: 1,
  D2: 2,
  D3: 3,
};

const BASE_PROGRAMS = programsData as SoccerProgram[];

function mergeCampsWithSeed(savedCamps: IdCamp[]): IdCamp[] {
  return mergeSeedCamps(savedCamps, SEED_ID_CAMPS);
}

export const App: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<MainWorkspaceTab>('programs');
  const [selectedDivision, setSelectedDivision] = useState<DivisionFilter>('ALL');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [drawerProgramId, setDrawerProgramId] = useState<string | null>(null);
  const [modalProgram, setModalProgram] = useState<SoccerProgram | null>(null);
  const [modalCamp, setModalCamp] = useState<IdCamp | null>(null);
  const [modalTemplateId, setModalTemplateId] = useState<string | undefined>(
    undefined
  );
  const [openShowcaseInModal, setOpenShowcaseInModal] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [lanSyncStatus, setLanSyncStatus] = useState<
    'connecting' | 'synced' | 'local-only'
  >(IS_DEMO_MODE ? 'local-only' : 'connecting');
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'unconfigured' | 'synced' | 'syncing' | 'error'
  >('unconfigured');
  const [lastCloudSyncTime, setLastCloudSyncTime] = useState<string | null>(
    null
  );
  const hydratedFromServerRef = useRef(false);
  const hydratedFromCloudRef = useRef(false);

  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => {
    if (IS_DEMO_MODE) return { gistId: '', githubToken: '', autoSync: false };
    try {
      const saved = getStore().getItem(STORAGE_KEYS.CLOUD_SYNC);
      return saved
        ? JSON.parse(saved)
        : { gistId: '', githubToken: '', autoSync: true };
    } catch {
      return { gistId: '', githubToken: '', autoSync: true };
    }
  });

  useEffect(() => {
    if (IS_DEMO_MODE) {
      document.title =
        'Class of 2029 ECNL GK Recruiting Dashboard (Interactive Demo)';
    }
  }, []);

  // Persisted State (merges any newly discovered SEED_ID_CAMPS automatically)
  const [camps, setCamps] = useState<IdCamp[]>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.CAMPS);
      if (!saved) return SEED_ID_CAMPS;
      return mergeCampsWithSeed(JSON.parse(saved));
    } catch {
      return SEED_ID_CAMPS;
    }
  });

  const [campBudgetCeiling, setCampBudgetCeiling] = useState<number>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.BUDGET);
      return saved ? Number(saved) : 1200;
    } catch {
      return 1200;
    }
  });

  const [outreachLogs, setOutreachLogs] = useState<OutreachLog[]>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.OUTREACH);
      return saved ? JSON.parse(saved) : INITIAL_OUTREACH_LOGS;
    } catch {
      return INITIAL_OUTREACH_LOGS;
    }
  });

  const [customNotes, setCustomNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.NOTES);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [rosterIntelByProgram, setRosterIntelByProgram] = useState<
    Record<string, ProgramRosterIntel>
  >(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.ROSTER_INTEL);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [athleteProfile, setAthleteProfile] = useState<AthleteProfile>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.PROFILE);
      return saved ? JSON.parse(saved) : DEFAULT_ATHLETE_PROFILE;
    } catch {
      return DEFAULT_ATHLETE_PROFILE;
    }
  });

  const [showcaseSchedule, setShowcaseSchedule] = useState<ShowcaseSchedule>(
    () => {
      try {
        const saved = getStore().getItem(STORAGE_KEYS.SHOWCASE);
        return saved ? JSON.parse(saved) : DEFAULT_SHOWCASE_SCHEDULE;
      } catch {
        return DEFAULT_SHOWCASE_SCHEDULE;
      }
    }
  );

  const [favoriteProgramIds, setFavoriteProgramIds] = useState<string[]>(() => {
    try {
      const saved = getStore().getItem(STORAGE_KEYS.FAVORITES);
      if (saved) return JSON.parse(saved);
      return IS_DEMO_MODE
        ? ['villanova', 'penn', 'haverford', 'swarthmore']
        : [];
    } catch {
      return [];
    }
  });

  // Merge static dataset with persisted roster cap & international intel overrides
  const programs = useMemo(
    () =>
      BASE_PROGRAMS.map((p) =>
        mergeProgramWithRosterIntel(p, rosterIntelByProgram[p.id])
      ),
    [rosterIntelByProgram]
  );

  const drawerProgram = useMemo(
    () =>
      drawerProgramId
        ? programs.find((p) => p.id === drawerProgramId) || null
        : null,
    [drawerProgramId, programs]
  );

  const applyRemoteState = (s: Record<string, unknown>) => {
    if (s.athleteProfile && typeof s.athleteProfile === 'object')
      setAthleteProfile(s.athleteProfile as AthleteProfile);
    if (s.showcaseSchedule && typeof s.showcaseSchedule === 'object')
      setShowcaseSchedule(s.showcaseSchedule as ShowcaseSchedule);
    if (Array.isArray(s.favoriteProgramIds))
      setFavoriteProgramIds(s.favoriteProgramIds as string[]);
    if (s.customNotes && typeof s.customNotes === 'object')
      setCustomNotes(s.customNotes as Record<string, string>);
    if (s.rosterIntelByProgram && typeof s.rosterIntelByProgram === 'object')
      setRosterIntelByProgram(
        s.rosterIntelByProgram as Record<string, ProgramRosterIntel>
      );
    if (typeof s.campBudgetCeiling === 'number')
      setCampBudgetCeiling(s.campBudgetCeiling);
    if (Array.isArray(s.camps))
      setCamps(mergeCampsWithSeed(s.camps as IdCamp[]));
    if (Array.isArray(s.outreachLogs))
      setOutreachLogs(s.outreachLogs as OutreachLog[]);
  };

  // 1a. Check URL for `#sync=gistId:token` or `?gist=gistId` & pull private Cloud Sync Gist
  useEffect(() => {
    if (IS_DEMO_MODE) {
      hydratedFromCloudRef.current = true;
      return;
    }
    let activeConfig = cloudConfig;
    const url = new URL(window.location.href);
    const hash = url.hash || '';
    if (hash.startsWith('#sync=')) {
      const raw = hash.slice('#sync='.length);
      const colonIdx = raw.indexOf(':');
      if (colonIdx > 0) {
        const gId = decodeURIComponent(raw.slice(0, colonIdx));
        const gTok = decodeURIComponent(raw.slice(colonIdx + 1));
        activeConfig = { gistId: gId, githubToken: gTok, autoSync: true };
        setCloudConfig(activeConfig);
        localStorage.setItem(
          STORAGE_KEYS.CLOUD_SYNC,
          JSON.stringify(activeConfig)
        );
        url.hash = '';
        url.searchParams.delete('gist');
        window.history.replaceState({}, '', url.toString());
      }
    } else if (url.searchParams.get('gist')) {
      const gId = url.searchParams.get('gist')!;
      if (gId && gId !== activeConfig.gistId) {
        activeConfig = { ...activeConfig, gistId: gId };
        setCloudConfig(activeConfig);
        localStorage.setItem(
          STORAGE_KEYS.CLOUD_SYNC,
          JSON.stringify(activeConfig)
        );
      }
    }

    if (!activeConfig.gistId) {
      hydratedFromCloudRef.current = true;
      return;
    }

    setCloudSyncStatus('syncing');
    pullCloudSyncGist(activeConfig.gistId, activeConfig.githubToken)
      .then((remote) => {
        if (remote) applyRemoteState(remote);
        hydratedFromCloudRef.current = true;
        setCloudSyncStatus('synced');
        setLastCloudSyncTime(new Date().toLocaleTimeString());
      })
      .catch(() => {
        hydratedFromCloudRef.current = true;
        setCloudSyncStatus('error');
      });
  }, []);

  // 1b. Hydrate from shared Vite LAN file endpoint (`/api/user-state` -> `data/user-state.json`)
  useEffect(() => {
    if (IS_DEMO_MODE) return;
    let cancelled = false;
    fetch('/api/user-state')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (cancelled) return;
        if (data?.exists && data.state && !cloudConfig.gistId) {
          applyRemoteState(data.state);
        }
        hydratedFromServerRef.current = true;
        setLanSyncStatus('synced');
      })
      .catch(() => {
        if (!cancelled) {
          setLanSyncStatus('local-only');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Sync every state change to storage (plus LAN endpoint and private Cloud Sync Gist when enabled)
  useEffect(() => {
    const store = getStore();
    store.setItem(STORAGE_KEYS.CAMPS, JSON.stringify(camps));
    store.setItem(STORAGE_KEYS.BUDGET, String(campBudgetCeiling));
    store.setItem(STORAGE_KEYS.OUTREACH, JSON.stringify(outreachLogs));
    store.setItem(STORAGE_KEYS.NOTES, JSON.stringify(customNotes));
    store.setItem(
      STORAGE_KEYS.ROSTER_INTEL,
      JSON.stringify(rosterIntelByProgram)
    );
    store.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(athleteProfile));
    store.setItem(STORAGE_KEYS.SHOWCASE, JSON.stringify(showcaseSchedule));
    store.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favoriteProgramIds));

    if (IS_DEMO_MODE) return;

    const payload = {
      athleteProfile,
      showcaseSchedule,
      favoriteProgramIds,
      customNotes,
      rosterIntelByProgram,
      campBudgetCeiling,
      camps,
      outreachLogs,
    };

    if (hydratedFromServerRef.current) {
      fetch('/api/user-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (res.ok) setLanSyncStatus('synced');
        })
        .catch(() => {
          setLanSyncStatus('local-only');
        });
    }

    let cloudTimer: number | undefined;
    if (
      hydratedFromCloudRef.current &&
      cloudConfig.autoSync &&
      cloudConfig.gistId.trim() &&
      cloudConfig.githubToken.trim()
    ) {
      cloudTimer = window.setTimeout(() => {
        setCloudSyncStatus('syncing');
        pushCloudSyncGist(
          cloudConfig.gistId,
          cloudConfig.githubToken,
          payload
        )
          .then(() => {
            setCloudSyncStatus('synced');
            setLastCloudSyncTime(new Date().toLocaleTimeString());
          })
          .catch(() => {
            setCloudSyncStatus('error');
          });
      }, 900);
    }

    return () => {
      if (cloudTimer) window.clearTimeout(cloudTimer);
    };
  }, [
    camps,
    campBudgetCeiling,
    outreachLogs,
    customNotes,
    rosterIntelByProgram,
    athleteProfile,
    showcaseSchedule,
    favoriteProgramIds,
    cloudConfig,
  ]);

  const filteredPrograms = useMemo(() => {
    const matched = programs.filter((program) => {
      if (
        filters.favoritesOnly &&
        !favoriteProgramIds.includes(program.id)
      ) {
        return false;
      }
      if (selectedDivision !== 'ALL' && program.division !== selectedDivision) {
        return false;
      }
      if (filters.state !== 'ALL' && program.state !== filters.state) {
        return false;
      }
      if (
        filters.needScore !== 'ALL' &&
        program.classOf2029NeedScore !== filters.needScore
      ) {
        return false;
      }
      if (filters.internationalCap !== 'ALL') {
        const capCat = classifyInternationalCap(
          computeInternationalPct(program)
        ).category;
        if (capCat !== filters.internationalCap) return false;
      }
      if (program.financialProfile.averageNetPrice > filters.maxNetPrice) {
        return false;
      }
      if (
        filters.withinFourHoursOfDelco &&
        program.estimatedDriveHoursFromDelco !== undefined &&
        program.estimatedDriveHoursFromDelco > 4
      ) {
        return false;
      }
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matches =
          program.schoolName.toLowerCase().includes(q) ||
          program.city.toLowerCase().includes(q) ||
          program.conference.toLowerCase().includes(q) ||
          program.headCoach.name.toLowerCase().includes(q) ||
          (program.gkCoach?.name.toLowerCase().includes(q) ?? false) ||
          program.goalkeepers.some((gk) =>
            gk.name.toLowerCase().includes(q)
          );
        if (!matches) return false;
      }
      return true;
    });

    const dir = filters.sortAsc ? 1 : -1;
    return [...matched].sort((a, b) => {
      if (filters.sortBy === 'favorites') {
        const aFav = favoriteProgramIds.includes(a.id) ? 0 : 1;
        const bFav = favoriteProgramIds.includes(b.id) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        return (
          NEED_SCORE_WEIGHT[a.classOf2029NeedScore] -
          NEED_SCORE_WEIGHT[b.classOf2029NeedScore]
        );
      }
      if (filters.sortBy === 'needScore') {
        const diff =
          NEED_SCORE_WEIGHT[a.classOf2029NeedScore] -
          NEED_SCORE_WEIGHT[b.classOf2029NeedScore];
        if (diff !== 0) return diff * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'division') {
        const diff = DIVISION_WEIGHT[a.division] - DIVISION_WEIGHT[b.division];
        if (diff !== 0) return diff * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'headCoach') {
        const diff = a.headCoach.name.localeCompare(b.headCoach.name);
        if (diff !== 0) return diff * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'gkDepth') {
        const aUnder = a.goalkeepers.filter((g) =>
          ['FR', 'SO'].includes(g.classYear)
        ).length;
        const bUnder = b.goalkeepers.filter((g) =>
          ['FR', 'SO'].includes(g.classYear)
        ).length;
        if (aUnder !== bUnder) return (aUnder - bUnder) * dir;
        const totalDiff = a.goalkeepers.length - b.goalkeepers.length;
        if (totalDiff !== 0) return totalDiff * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'internationalPct') {
        const aPct = computeInternationalPct(a);
        const bPct = computeInternationalPct(b);
        if (aPct === null && bPct === null) {
          return a.schoolName.localeCompare(b.schoolName);
        }
        if (aPct === null) return 1;
        if (bPct === null) return -1;
        if (aPct !== bPct) return (aPct - bPct) * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'driveTime') {
        const aDrive = a.estimatedDriveHoursFromDelco ?? 99;
        const bDrive = b.estimatedDriveHoursFromDelco ?? 99;
        if (aDrive !== bDrive) return (aDrive - bDrive) * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'netPrice') {
        const diff =
          a.financialProfile.averageNetPrice -
          b.financialProfile.averageNetPrice;
        if (diff !== 0) return diff * dir;
        return a.schoolName.localeCompare(b.schoolName);
      }
      if (filters.sortBy === 'schoolName') {
        return a.schoolName.localeCompare(b.schoolName) * dir;
      }
      return 0;
    });
  }, [programs, selectedDivision, filters, favoriteProgramIds]);

  const summaryCounts: FilterSummaryCounts = useMemo(() => {
    const countNeed = (list: SoccerProgram[]): Record<ClassNeedScore, number> => ({
      High: list.filter((p) => p.classOf2029NeedScore === 'High').length,
      Medium: list.filter((p) => p.classOf2029NeedScore === 'Medium').length,
      Low: list.filter((p) => p.classOf2029NeedScore === 'Low').length,
      Unverified: list.filter((p) => p.classOf2029NeedScore === 'Unverified').length,
    });
    const countDiv = (list: SoccerProgram[]) => ({
      D1: list.filter((p) => p.division === 'D1').length,
      D2: list.filter((p) => p.division === 'D2').length,
      D3: list.filter((p) => p.division === 'D3').length,
    });
    return {
      need: countNeed(programs),
      division: countDiv(programs),
      filteredNeed: countNeed(filteredPrograms),
      filteredDivision: countDiv(filteredPrograms),
    };
  }, [programs, filteredPrograms]);

  const outreachCountsByProgram = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const log of outreachLogs) {
      counts[log.programId] = (counts[log.programId] || 0) + 1;
    }
    return counts;
  }, [outreachLogs]);

  const highNeedCount = summaryCounts.need.High;

  const daysUntilJune15 = useMemo(() => {
    return Math.max(
      0,
      diffLocalDays(getLocalIsoDate(), NCAA_2029_D1_DIRECT_CONTACT_DATE)
    );
  }, []);

  const handleSortColumn = (field: SortField) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortAsc:
        prev.sortBy === field
          ? !prev.sortAsc
          : field === 'internationalPct'
          ? false
          : true,
    }));
  };

  const handleToggleFavorite = (programId: string) => {
    setFavoriteProgramIds((prev) =>
      prev.includes(programId)
        ? prev.filter((id) => id !== programId)
        : [...prev, programId]
    );
  };

  const handleOpenDraftModal = (
    program: SoccerProgram,
    camp?: IdCamp,
    openShowcaseBuilder = false
  ) => {
    setModalProgram(program);
    setModalCamp(camp || null);
    setModalTemplateId(
      openShowcaseBuilder ? 'showcase' : camp ? 'campInquiry' : undefined
    );
    setOpenShowcaseInModal(openShowcaseBuilder);
    setIsEmailModalOpen(true);
  };

  const handleInquireCamp = (camp: IdCamp) => {
    const targetProg =
      (camp.programId && programs.find((p) => p.id === camp.programId)) ||
      programs.find((p) =>
        camp.confirmedAttendingColleges?.includes(p.schoolName)
      ) ||
      programs[0];
    setModalProgram(targetProg);
    setModalCamp(camp);
    setModalTemplateId('campInquiry');
    setOpenShowcaseInModal(false);
    setIsEmailModalOpen(true);
  };

  const handleUpdateCampStatus = (campId: string, status: CampStatus) => {
    setCamps((prev) =>
      prev.map((c) => (c.id === campId ? { ...c, status } : c))
    );
  };

  const handleAddCamp = (newCamp: IdCamp) => {
    setCamps((prev) =>
      [newCamp, ...prev].sort((a, b) => a.startDate.localeCompare(b.startDate))
    );
  };

  const handleDeleteCamp = (campId: string) => {
    setCamps((prev) => prev.filter((c) => c.id !== campId));
  };

  const handleLogOutreach = (log: OutreachLog) => {
    setOutreachLogs((prev) => [log, ...prev]);
  };

  const handleUpdateOutreachStatus = (logId: string, status: OutreachStatus) => {
    setOutreachLogs((prev) =>
      prev.map((l) => (l.id === logId ? { ...l, status } : l))
    );
  };

  const handleDeleteOutreach = (logId: string) => {
    setOutreachLogs((prev) => prev.filter((l) => l.id !== logId));
  };

  const handleSaveProgramNote = (programId: string, note: string) => {
    setCustomNotes((prev) => ({ ...prev, [programId]: note }));
  };

  const handleSaveRosterIntel = (
    programId: string,
    intel: ProgramRosterIntel
  ) => {
    setRosterIntelByProgram((prev) => ({ ...prev, [programId]: intel }));
  };

  const handleExportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      athleteProfile,
      showcaseSchedule,
      favoriteProgramIds,
      customNotes,
      rosterIntelByProgram,
      campBudgetCeiling,
      camps,
      outreachLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = IS_DEMO_MODE
      ? `demo-2029-recruiting-backup-${getLocalIsoDate()}.json`
      : `soccer-recruiting-2029-backup-${getLocalIsoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackupJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(String(ev.target?.result || '{}'));
        if (data.athleteProfile) setAthleteProfile(data.athleteProfile);
        if (data.showcaseSchedule) setShowcaseSchedule(data.showcaseSchedule);
        if (Array.isArray(data.favoriteProgramIds))
          setFavoriteProgramIds(data.favoriteProgramIds);
        if (data.customNotes && typeof data.customNotes === 'object')
          setCustomNotes(data.customNotes);
        if (
          data.rosterIntelByProgram &&
          typeof data.rosterIntelByProgram === 'object'
        ) {
          setRosterIntelByProgram(data.rosterIntelByProgram);
        }
        if (typeof data.campBudgetCeiling === 'number')
          setCampBudgetCeiling(data.campBudgetCeiling);
        if (Array.isArray(data.camps)) setCamps(mergeCampsWithSeed(data.camps));
        if (Array.isArray(data.outreachLogs)) setOutreachLogs(data.outreachLogs);
      } catch {
        alert('Could not parse backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    Object.values(STORAGE_KEYS).forEach((k) => getStore().removeItem(k));
    setCamps(SEED_ID_CAMPS);
    setCampBudgetCeiling(1200);
    setOutreachLogs(INITIAL_OUTREACH_LOGS);
    setCustomNotes({});
    setRosterIntelByProgram({});
    setAthleteProfile(DEFAULT_ATHLETE_PROFILE);
    setShowcaseSchedule(DEFAULT_SHOWCASE_SCHEDULE);
    setFavoriteProgramIds(['villanova', 'penn', 'haverford', 'swarthmore']);
    setFilters(DEFAULT_FILTERS);
    setSelectedDivision('ALL');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {IS_DEMO_MODE && (
        <div className="border-b border-emerald-500/30 bg-emerald-950 text-emerald-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300 border border-emerald-400/30">
                Interactive Demo
              </span>
              <span>
                Exploring sample athlete profile (<strong>Alex Mercer</strong>) across all{' '}
                {programs.length} audited NCAA programs. Changes stay in this browser tab.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* Top Hero Banner */}
      <header className="border-b border-slate-800 bg-gradient-to-r from-slate-900 via-[#172554] to-[#1E3A8A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <Shield className="h-6 w-6 text-blue-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-200 border border-blue-400/30">
                    <Sparkles className="h-3 w-3" />
                    {athleteProfile.playerName} &bull; {athleteProfile.clubName}{' '}
                    ECNL (2029 GK)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200 border border-emerald-400/30">
                    <MapPin className="h-3 w-3" />
                    Greater Philadelphia Base (PA • NJ • DE • MD • VA • NC • SC)
                  </span>
                </div>
                <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  College Men&apos;s Soccer Recruiting 2029 Dashboard
                </h1>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  Goalkeeper depth chart intelligence, roster cap tracking,
                  financial net-price modeling, and division-specific NCAA
                  compliance across {programs.length} Mid-Atlantic &amp;
                  Carolinas programs.
                </p>
              </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm border border-white/10">
                <div className="text-[11px] font-medium text-blue-200">
                  Tracked Programs
                </div>
                <div className="mt-0.5 text-xl font-extrabold">
                  {programs.length}
                </div>
                <div className="text-[10px] text-slate-300">
                  {summaryCounts.division.D1} D1 &bull;{' '}
                  {summaryCounts.division.D2} D2 &bull;{' '}
                  {summaryCounts.division.D3} D3
                </div>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm border border-white/10">
                <div className="text-[11px] font-medium text-amber-200 flex items-center gap-1">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  Top Favorites
                </div>
                <div className="mt-0.5 text-xl font-extrabold text-amber-300">
                  {favoriteProgramIds.length}
                </div>
                <div className="text-[10px] text-slate-300">
                  Starred Target Schools
                </div>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm border border-white/10">
                <div className="text-[11px] font-medium text-emerald-200">
                  High 2029 GK Need
                </div>
                <div className="mt-0.5 text-xl font-extrabold text-emerald-300">
                  {highNeedCount}
                </div>
                <div className="text-[10px] text-slate-300">
                  Upperclass Starters
                </div>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm border border-white/10">
                <div className="text-[11px] font-medium text-amber-200">
                  D1 Direct Contact
                </div>
                <div className="mt-0.5 text-base font-extrabold text-amber-300 sm:text-lg">
                  Jun 15, 2027
                </div>
                <div className="text-[10px] leading-tight text-slate-200">
                  {daysUntilJune15 > 0 ? (
                    <>
                      <span>{daysUntilJune15} days away</span>
                      <span className="block text-emerald-300 font-semibold">
                        D2 &amp; D3 Direct Contact Open Now
                      </span>
                    </>
                  ) : (
                    <span className="text-emerald-300 font-semibold">
                      D1, D2 &amp; D3 Direct Contact Open
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Navigation Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('programs')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                  activeTab === 'programs'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Building2 className="h-4 w-4" />
                NCAA Programs &amp; GK Rosters ({programs.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('camps')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                  activeTab === 'camps'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Tent className="h-4 w-4" />
                ID Camps &amp; Budget ({camps.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('outreach')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                  activeTab === 'outreach'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Mail className="h-4 w-4" />
                Outreach Tracker ({outreachLogs.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200">
              {!IS_DEMO_MODE && (
                <button
                  type="button"
                  onClick={() => setIsCloudModalOpen(true)}
                  title="Configure or view Cloud Sync status across devices"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors ${
                    cloudConfig.gistId && cloudSyncStatus === 'synced'
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40 hover:bg-emerald-500/30'
                      : cloudConfig.gistId && cloudSyncStatus === 'syncing'
                      ? 'bg-blue-500/20 text-blue-200 border-blue-400/40'
                      : cloudConfig.gistId && cloudSyncStatus === 'error'
                      ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                      : 'bg-amber-500/20 text-amber-200 border-amber-400/40 hover:bg-amber-500/30'
                  }`}
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>
                    {cloudConfig.gistId
                      ? cloudSyncStatus === 'syncing'
                        ? 'Cloud Syncing...'
                        : cloudSyncStatus === 'error'
                        ? 'Cloud Sync Error (Click)'
                        : 'Cloud Sync Active'
                      : 'Setup Cloud Sync'}
                  </span>
                </button>
              )}
              {lanSyncStatus === 'synced' ? (
                <span
                  title="Shared across all devices on your local network via data/user-state.json"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 border border-emerald-400/30"
                >
                  <Server className="h-3.5 w-3.5 text-emerald-300" />
                  <span>LAN Shared File Sync Active</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 mr-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {IS_DEMO_MODE ? 'Demo Sandbox Active' : 'Local Storage Active'}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={handleExportBackupJson}
                title="Export Favorites, Notes, Roster Intel, Camps & Outreach Backup JSON"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                Backup Data
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Restore Favorites, Notes, Roster Intel, Camps & Outreach from Backup JSON"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportBackupJson}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'programs' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <DivisionTabs
                programs={programs}
                selectedDivision={selectedDivision}
                onSelectDivision={setSelectedDivision}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleOpenDraftModal(
                      filteredPrograms[0] || programs[0],
                      undefined,
                      true
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3A8A]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] shadow-sm hover:bg-blue-50"
                >
                  <CalendarDays className="h-4 w-4" />
                  ECNL Showcase Schedule Builder
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleOpenDraftModal(filteredPrograms[0] || programs[0])
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-900"
                >
                  <Mail className="h-4 w-4" />
                  Open GK Email Templates
                </button>
              </div>
            </div>

            <FilterBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
              resultCount={filteredPrograms.length}
              totalCount={programs.length}
              favoritesCount={favoriteProgramIds.length}
              summaryCounts={summaryCounts}
            />

            <ProgramTable
              programs={filteredPrograms}
              favoriteProgramIds={favoriteProgramIds}
              favoritesOnly={filters.favoritesOnly}
              outreachCountsByProgram={outreachCountsByProgram}
              customNotesByProgram={customNotes}
              sortBy={filters.sortBy}
              sortAsc={filters.sortAsc}
              onSortColumn={handleSortColumn}
              onFilterConference={(conf) =>
                setFilters((prev) => ({ ...prev, searchQuery: conf }))
              }
              onToggleFavorite={handleToggleFavorite}
              onSelectProgram={(program) => setDrawerProgramId(program.id)}
              onDraftOutreach={(program) => handleOpenDraftModal(program)}
              onClearFavoritesFilter={() =>
                setFilters((prev) => ({ ...prev, favoritesOnly: false }))
              }
            />
          </div>
        )}

        {activeTab === 'camps' && (
          <IdCampTab
            camps={camps}
            programs={programs}
            favoriteProgramIds={favoriteProgramIds}
            budgetCeiling={campBudgetCeiling}
            onUpdateBudgetCeiling={setCampBudgetCeiling}
            onUpdateCampStatus={handleUpdateCampStatus}
            onAddCamp={handleAddCamp}
            onDeleteCamp={handleDeleteCamp}
            onInquireCamp={handleInquireCamp}
          />
        )}

        {activeTab === 'outreach' && (
          <OutreachTrackerTab
            logs={outreachLogs}
            onUpdateStatus={handleUpdateOutreachStatus}
            onDeleteLog={handleDeleteOutreach}
            onOpenNewEmailModal={() => handleOpenDraftModal(programs[0])}
          />
        )}
      </main>

      {/* Slide-out Detail Drawer */}
      <ProgramDetailDrawer
        program={drawerProgram}
        isFavorite={
          drawerProgram ? favoriteProgramIds.includes(drawerProgram.id) : false
        }
        outreachLogs={outreachLogs}
        camps={camps}
        savedNote={drawerProgram ? customNotes[drawerProgram.id] || '' : ''}
        onToggleFavorite={handleToggleFavorite}
        onSaveNote={handleSaveProgramNote}
        onSaveRosterIntel={handleSaveRosterIntel}
        onClose={() => setDrawerProgramId(null)}
        onDraftOutreach={(program, camp) => {
          setDrawerProgramId(null);
          handleOpenDraftModal(program, camp);
        }}
      />

      {/* Goalkeeper Email Template Modal */}
      <EmailTemplateModal
        isOpen={isEmailModalOpen}
        initialProgram={modalProgram}
        initialCamp={modalCamp}
        initialTemplateId={modalTemplateId}
        initialOpenShowcaseBuilder={openShowcaseInModal}
        programs={programs}
        camps={camps}
        athleteProfile={athleteProfile}
        showcaseSchedule={showcaseSchedule}
        onUpdateAthleteProfile={setAthleteProfile}
        onUpdateShowcaseSchedule={setShowcaseSchedule}
        onLogOutreach={handleLogOutreach}
        onClose={() => {
          setIsEmailModalOpen(false);
          setModalCamp(null);
          setModalTemplateId(undefined);
          setOpenShowcaseInModal(false);
        }}
      />

      {/* Cross-Device Cloud Sync Modal */}
      <CloudSyncModal
        isOpen={isCloudModalOpen}
        config={cloudConfig}
        currentStatePayload={{
          athleteProfile,
          showcaseSchedule,
          favoriteProgramIds,
          customNotes,
          rosterIntelByProgram,
          campBudgetCeiling,
          camps,
          outreachLogs,
        }}
        lastSyncedAt={lastCloudSyncTime}
        onSaveConfig={(nextCfg) => {
          setCloudConfig(nextCfg);
          localStorage.setItem(
            STORAGE_KEYS.CLOUD_SYNC,
            JSON.stringify(nextCfg)
          );
        }}
        onHydrateState={applyRemoteState}
        onMarkSynced={() => {
          setCloudSyncStatus('synced');
          setLastCloudSyncTime(new Date().toLocaleTimeString());
        }}
        onClose={() => setIsCloudModalOpen(false)}
      />
    </div>
  );
};

export default App;
