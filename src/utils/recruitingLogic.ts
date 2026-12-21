import type {
  Division,
  ProgramRosterIntel,
  SoccerProgram,
} from '../types/program';
import type { IdCamp } from '../types/recruiting';

export const NCAA_2029_D1_DIRECT_CONTACT_DATE = '2027-06-15';
export const NCAA_2029_D1_OFFICIAL_VISIT_DATE = '2027-08-01';
export const NCAA_2029_D2_OFF_CAMPUS_DATE = '2027-06-15';
/** Backward-compatible alias for the D1 June 15, 2027 direct contact cutoff. */
export const NCAA_2029_DIRECT_CONTACT_DATE = NCAA_2029_D1_DIRECT_CONTACT_DATE;

export type ComplianceSeverity = 'restricted' | 'info' | 'open';

export interface ComplianceStatus {
  division: Division;
  directContactOpen: boolean;
  directContactDate: string | null;
  offCampusDate: string | null;
  officialVisitDate: string | null;
  badgeLabel: string;
  shortBadgeLabel: string;
  bannerTitle: string;
  warningCopy: string;
  visitNote: string;
  severity: ComplianceSeverity;
  outreachTagLabel: string;
}

export type InternationalCapCategory =
  | 'above_20'
  | 'near_cap'
  | 'under_15'
  | 'unverified';

export interface InternationalCapClassification {
  category: InternationalCapCategory;
  label: string;
  shortLabel: string;
  tone: 'high' | 'medium' | 'low' | 'neutral';
}

export interface CampTimingStatus {
  state: 'past' | 'happening' | 'ends-today' | 'today' | 'upcoming';
  label: string;
  daysUntilStart: number;
  isWithin30Days: boolean;
  isActiveOrUpcoming: boolean;
}

export interface CampComplianceTag {
  label: string;
  tone: 'restricted' | 'mixed' | 'info' | 'open';
}

export interface DatasetAuditReport {
  duplicateGoalkeepers: {
    name: string;
    programs: { id: string; schoolName: string; classYear: string }[];
  }[];
  missingFieldWarnings: string[];
}

export function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalIsoDate(isoDate: string): Date {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date(NaN);
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function diffLocalDays(fromIso: string, toIso: string): number {
  const from = parseLocalIsoDate(fromIso);
  const to = parseLocalIsoDate(toIso);
  return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function getComplianceStatus(
  division: Division,
  todayIso: string
): ComplianceStatus {
  if (division === 'D1') {
    const directOpen = todayIso >= NCAA_2029_D1_DIRECT_CONTACT_DATE;
    const visitsOpen = todayIso >= NCAA_2029_D1_OFFICIAL_VISIT_DATE;

    if (!directOpen) {
      return {
        division,
        directContactOpen: false,
        directContactDate: NCAA_2029_D1_DIRECT_CONTACT_DATE,
        offCampusDate: NCAA_2029_D1_OFFICIAL_VISIT_DATE,
        officialVisitDate: NCAA_2029_D1_OFFICIAL_VISIT_DATE,
        badgeLabel: 'Pre-Contact Rule (Logistics / ID Camp Only)',
        shortBadgeLabel: 'Pre-Contact (Logistics)',
        bannerTitle: 'NCAA D1 Pre-Contact Window (Until June 15, 2027)',
        warningCopy:
          'Pre-Contact Window: D1 coaches cannot initiate or reply with recruiting content; camp logistics & club coach contact only.',
        visitNote:
          'Official / Athletic-Dept. Visits & Off-Campus Contact Open Aug 1, 2027 (self-paid unofficial visits allowed anytime, subject to pre-contact restrictions).',
        severity: 'restricted',
        outreachTagLabel: 'Pre-Contact Rule (Logistics / ID Camp Only)',
      };
    }

    return {
      division,
      directContactOpen: true,
      directContactDate: NCAA_2029_D1_DIRECT_CONTACT_DATE,
      offCampusDate: NCAA_2029_D1_OFFICIAL_VISIT_DATE,
      officialVisitDate: NCAA_2029_D1_OFFICIAL_VISIT_DATE,
      badgeLabel: 'Standard Recruiting Eligible',
      shortBadgeLabel: 'Recruiting Eligible',
      bannerTitle: 'NCAA D1 Direct Contact Open',
      warningCopy: visitsOpen
        ? 'Direct digital/phone contact, off-campus contact, and official visits are all open for Class of 2029.'
        : 'Direct calls, texts, emails, and DMs are open. Off-campus contact & official visits open August 1, 2027.',
      visitNote: visitsOpen
        ? 'Official visits and off-campus contact are open.'
        : 'Official / Athletic-Dept. Visits & Off-Campus Contact Open Aug 1, 2027.',
      severity: visitsOpen ? 'open' : 'info',
      outreachTagLabel: 'Standard Recruiting Eligible',
    };
  }

  if (division === 'D2') {
    const offCampusOpen = todayIso >= NCAA_2029_D2_OFF_CAMPUS_DATE;
    return {
      division,
      directContactOpen: true,
      directContactDate: null,
      offCampusDate: NCAA_2029_D2_OFF_CAMPUS_DATE,
      officialVisitDate: NCAA_2029_D2_OFF_CAMPUS_DATE,
      badgeLabel: 'Standard Recruiting Eligible',
      shortBadgeLabel: 'Recruiting Eligible',
      bannerTitle: 'D2 Direct Contact Open Now',
      warningCopy: offCampusOpen
        ? 'D2 Direct Contact Open Now — Calls, texts, emails, off-campus contact, and official visits are all open.'
        : 'D2 Direct Contact Open Now — Calls, texts, and emails allowed. Off-campus contact & official visits open Jun 15, 2027.',
      visitNote: offCampusOpen
        ? 'Off-campus contact, official visits, and unofficial visits are open.'
        : 'Off-campus contact & official visits open Jun 15, 2027; unofficial visits allowed anytime.',
      severity: offCampusOpen ? 'open' : 'info',
      outreachTagLabel: 'Standard Recruiting Eligible',
    };
  }

  return {
    division: 'D3',
    directContactOpen: true,
    directContactDate: null,
    offCampusDate: null,
    officialVisitDate: null,
    badgeLabel: 'Standard Recruiting Eligible',
    shortBadgeLabel: 'Recruiting Eligible',
    bannerTitle: 'D3 Direct Contact Open Now',
    warningCopy:
      'D3 Direct Contact Open Now — No NCAA recruiting calendar restrictions on calls, texts, emails, or DMs.',
    visitNote:
      'Off-campus contact after sophomore year; official & unofficial visits per school policy.',
    severity: 'open',
    outreachTagLabel: 'Standard Recruiting Eligible',
  };
}

export function isPreContactRestricted(
  division: Division,
  isoDate: string
): boolean {
  return !getComplianceStatus(division, isoDate).directContactOpen;
}

export function getCampTimingStatus(
  startDate: string,
  endDate: string | undefined,
  todayIso: string
): CampTimingStatus {
  const effectiveEnd = endDate && endDate >= startDate ? endDate : startDate;

  if (todayIso > effectiveEnd) {
    return {
      state: 'past',
      label: 'Past Event',
      daysUntilStart: diffLocalDays(todayIso, startDate),
      isWithin30Days: false,
      isActiveOrUpcoming: false,
    };
  }

  if (todayIso >= startDate && todayIso <= effectiveEnd) {
    if (startDate === effectiveEnd) {
      return {
        state: 'today',
        label: 'Today!',
        daysUntilStart: 0,
        isWithin30Days: true,
        isActiveOrUpcoming: true,
      };
    }
    if (todayIso === effectiveEnd) {
      return {
        state: 'ends-today',
        label: 'Ends Today',
        daysUntilStart: 0,
        isWithin30Days: true,
        isActiveOrUpcoming: true,
      };
    }
    return {
      state: 'happening',
      label: 'Happening Now',
      daysUntilStart: 0,
      isWithin30Days: true,
      isActiveOrUpcoming: true,
    };
  }

  const daysUntilStart = diffLocalDays(todayIso, startDate);
  const label =
    daysUntilStart <= 14
      ? `In ${daysUntilStart} day${daysUntilStart === 1 ? '' : 's'}!`
      : `In ${daysUntilStart} days`;

  return {
    state: 'upcoming',
    label,
    daysUntilStart,
    isWithin30Days: daysUntilStart <= 30,
    isActiveOrUpcoming: true,
  };
}

export function getCampComplianceTag(
  camp: IdCamp,
  programs: SoccerProgram[]
): CampComplianceTag {
  const isPreD1Cutoff = camp.startDate < NCAA_2029_D1_DIRECT_CONTACT_DATE;
  const divisions = new Set<Division>();

  if (camp.programId) {
    const matched = programs.find((p) => p.id === camp.programId);
    if (matched) divisions.add(matched.division);
  }
  if (camp.confirmedAttendingColleges) {
    for (const colName of camp.confirmedAttendingColleges) {
      const matched = programs.find((p) => p.schoolName === colName);
      if (matched) divisions.add(matched.division);
    }
  }

  if (!isPreD1Cutoff) {
    return {
      label: 'Post-Jun 15: D1/D2/D3 Contact Open',
      tone: 'open',
    };
  }

  const hasD1 = divisions.has('D1');
  const hasD2 = divisions.has('D2');
  const hasD3 = divisions.has('D3');

  if (camp.campType === 'Multi-College Showcase' || (hasD1 && (hasD2 || hasD3))) {
    if (hasD1 && hasD2 && hasD3) {
      return {
        label: 'D1 Eval Only / D2 & D3 Contact Open',
        tone: 'mixed',
      };
    }
    if (hasD1 && hasD3) {
      return {
        label: 'D1 Eval Only / D3 Contact Open',
        tone: 'mixed',
      };
    }
    if (hasD1 && hasD2) {
      return {
        label: 'D1 Eval Only / D2 Contact Open',
        tone: 'mixed',
      };
    }
    if (hasD1) {
      return {
        label: 'D1 Pre-Jun 15 Eval / Logistics Only',
        tone: 'restricted',
      };
    }
  }

  if (hasD1 && !hasD2 && !hasD3) {
    return {
      label: 'D1 Pre-Jun 15 Eval / Logistics Only',
      tone: 'restricted',
    };
  }
  if (hasD2 && !hasD1) {
    return {
      label: hasD3
        ? 'D2 & D3 Contact Open (D2 Visits Jun 15)'
        : 'D2 Contact Open (Off-Campus/Visits Jun 15)',
      tone: 'info',
    };
  }
  if (hasD3 && !hasD1 && !hasD2) {
    return {
      label: 'D3 Direct Contact Open Now',
      tone: 'open',
    };
  }

  return {
    label: 'D1 Eval Only / D2 & D3 Contact Open',
    tone: 'mixed',
  };
}

export function computeInternationalPct(
  intel?: Pick<
    ProgramRosterIntel,
    'rosterSize' | 'internationalCount' | 'internationalPct'
  > | null
): number | null {
  if (!intel) return null;
  if (
    typeof intel.rosterSize === 'number' &&
    Number.isFinite(intel.rosterSize) &&
    intel.rosterSize > 0 &&
    typeof intel.internationalCount === 'number' &&
    Number.isFinite(intel.internationalCount) &&
    intel.internationalCount >= 0
  ) {
    return Math.round((intel.internationalCount / intel.rosterSize) * 1000) / 10;
  }
  if (
    typeof intel.internationalPct === 'number' &&
    Number.isFinite(intel.internationalPct) &&
    intel.internationalPct >= 0
  ) {
    return Math.round(intel.internationalPct * 10) / 10;
  }
  return null;
}

export function classifyInternationalCap(
  pct: number | null
): InternationalCapClassification {
  if (pct === null || !Number.isFinite(pct)) {
    return {
      category: 'unverified',
      label: 'Unverified',
      shortLabel: 'Unverified',
      tone: 'neutral',
    };
  }
  if (pct > 20) {
    return {
      category: 'above_20',
      label: 'Above 20% Cap',
      shortLabel: 'Above 20%',
      tone: 'high',
    };
  }
  if (pct >= 15) {
    return {
      category: 'near_cap',
      label: 'Near Cap (15–20%)',
      shortLabel: 'Near Cap',
      tone: 'medium',
    };
  }
  return {
    category: 'under_15',
    label: 'Under 15%',
    shortLabel: 'Under Cap',
    tone: 'low',
  };
}

export function mergeProgramWithRosterIntel(
  program: SoccerProgram,
  override?: ProgramRosterIntel
): SoccerProgram {
  const merged: SoccerProgram = override
    ? { ...program, ...override }
    : { ...program };
  merged.internationalPct = computeInternationalPct(merged);
  return merged;
}

export function resolveVerifiedCoachEmail(
  program: SoccerProgram
): string | null {
  const head = program.headCoach?.email?.trim();
  if (head) return head;
  const gk = program.gkCoach?.email?.trim();
  if (gk) return gk;
  return null;
}

export function resolveOutreachCoachEmail(program: SoccerProgram): string {
  const verified = resolveVerifiedCoachEmail(program);
  if (verified) return verified;
  const domain = program.mensSoccerUrl
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
  return `menssoccer@${domain}`;
}

export function auditProgramsDataset(
  programs: SoccerProgram[]
): DatasetAuditReport {
  const gkMap = new Map<
    string,
    { displayName: string; programs: { id: string; schoolName: string; classYear: string }[] }
  >();
  const missingFieldWarnings: string[] = [];

  for (const p of programs) {
    if (!p.id?.trim()) missingFieldWarnings.push(`Missing id on ${p.schoolName}`);
    if (!p.schoolName?.trim()) missingFieldWarnings.push(`Missing schoolName on ${p.id}`);
    if (!p.headCoach?.name?.trim())
      missingFieldWarnings.push(`Missing headCoach.name on ${p.id}`);
    if (!p.mensSoccerUrl?.startsWith('http'))
      missingFieldWarnings.push(`Invalid mensSoccerUrl on ${p.id}`);
    if (!p.rosterUrl?.startsWith('http'))
      missingFieldWarnings.push(`Invalid rosterUrl on ${p.id}`);

    for (const gk of p.goalkeepers || []) {
      const normalized = gk.name.trim().toLowerCase();
      if (!normalized) {
        missingFieldWarnings.push(`Blank goalkeeper name on ${p.id}`);
        continue;
      }
      const existing = gkMap.get(normalized);
      if (existing) {
        existing.programs.push({
          id: p.id,
          schoolName: p.schoolName,
          classYear: gk.classYear,
        });
      } else {
        gkMap.set(normalized, {
          displayName: gk.name.trim(),
          programs: [
            {
              id: p.id,
              schoolName: p.schoolName,
              classYear: gk.classYear,
            },
          ],
        });
      }
    }
  }

  const duplicateGoalkeepers = Array.from(gkMap.values())
    .filter((entry) => entry.programs.length > 1)
    .map((entry) => ({
      name: entry.displayName,
      programs: entry.programs,
    }));

  return { duplicateGoalkeepers, missingFieldWarnings };
}

export function mergeCampsWithSeed(
  savedCamps: IdCamp[],
  seedCamps: IdCamp[]
): IdCamp[] {
  const savedById = new Map(savedCamps.map((c) => [c.id, c]));
  const merged = seedCamps.map((seed) =>
    savedById.has(seed.id) ? savedById.get(seed.id)! : seed
  );
  const customOnly = savedCamps.filter(
    (c) => !seedCamps.some((seed) => seed.id === c.id)
  );
  return [...merged, ...customOnly].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
}
