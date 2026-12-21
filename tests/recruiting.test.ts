import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { SoccerProgram } from '../src/types/program.ts';
import type { IdCamp } from '../src/types/recruiting.ts';
import {
  auditProgramsDataset,
  classifyInternationalCap,
  computeInternationalPct,
  getCampComplianceTag,
  getCampTimingStatus,
  getComplianceStatus,
  isPreContactRestricted,
  mergeCampsWithSeed,
  mergeProgramWithRosterIntel,
  NCAA_2029_D1_DIRECT_CONTACT_DATE,
  NCAA_2029_D1_OFFICIAL_VISIT_DATE,
  NCAA_2029_D2_OFF_CAMPUS_DATE,
  resolveOutreachCoachEmail,
  resolveVerifiedCoachEmail,
} from '../src/utils/recruitingLogic.ts';
import { detectDemoMode } from '../src/utils/demoMode.ts';

const programsPath = path.resolve(process.cwd(), 'src', 'data', 'programs.json');
const programs: SoccerProgram[] = JSON.parse(fs.readFileSync(programsPath, 'utf-8'));

describe('NCAA Class of 2029 compliance rules (D1 vs D2 vs D3)', () => {
  it('restricts D1 direct contact before June 15, 2027 and sets Aug 1, 2027 official visits', () => {
    assert.equal(NCAA_2029_D1_DIRECT_CONTACT_DATE, '2027-06-15');
    assert.equal(NCAA_2029_D1_OFFICIAL_VISIT_DATE, '2027-08-01');
    assert.equal(isPreContactRestricted('D1', '2026-12-20'), true);
    assert.equal(isPreContactRestricted('D1', '2027-06-14'), true);
    assert.equal(isPreContactRestricted('D1', '2027-06-15'), false);

    const d1Pre = getComplianceStatus('D1', '2026-12-20');
    assert.equal(d1Pre.directContactOpen, false);
    assert.equal(d1Pre.officialVisitDate, '2027-08-01');
    assert.equal(d1Pre.severity, 'restricted');
  });

  it('allows D2 direct digital/phone contact anytime while gating off-campus/official visits until June 15, 2027', () => {
    assert.equal(NCAA_2029_D2_OFF_CAMPUS_DATE, '2027-06-15');
    assert.equal(isPreContactRestricted('D2', '2026-12-20'), false);

    const d2Pre = getComplianceStatus('D2', '2026-12-20');
    assert.equal(d2Pre.directContactOpen, true);
    assert.equal(d2Pre.directContactDate, null);
    assert.equal(d2Pre.offCampusDate, '2027-06-15');
    assert.equal(d2Pre.officialVisitDate, '2027-06-15');
    assert.equal(d2Pre.severity, 'info');
  });

  it('never restricts D3 direct coach communications', () => {
    assert.equal(isPreContactRestricted('D3', '2026-09-01'), false);
    const d3 = getComplianceStatus('D3', '2026-12-20');
    assert.equal(d3.directContactOpen, true);
    assert.equal(d3.severity, 'open');
  });
});

describe('ID camp date boundaries and division-aware window tags', () => {
  it('treats multi-day camps inclusively on their final day (no UTC midnight shift)', () => {
    const endsToday = getCampTimingStatus('2026-12-18', '2026-12-20', '2026-12-20');
    assert.equal(endsToday.state, 'ends-today');
    assert.equal(endsToday.label, 'Ends Today');
    assert.equal(endsToday.isActiveOrUpcoming, true);

    const happeningNow = getCampTimingStatus('2026-12-18', '2026-12-20', '2026-12-19');
    assert.equal(happeningNow.state, 'happening');
    assert.equal(happeningNow.label, 'Happening Now');

    const past = getCampTimingStatus('2026-12-18', '2026-12-20', '2026-12-21');
    assert.equal(past.state, 'past');
    assert.equal(past.label, 'Past Event');
    assert.equal(past.isActiveOrUpcoming, false);

    const upcomingSoon = getCampTimingStatus('2027-01-09', '2027-01-10', '2026-12-20');
    assert.equal(upcomingSoon.state, 'upcoming');
    assert.equal(upcomingSoon.daysUntilStart, 20);
    assert.equal(upcomingSoon.isWithin30Days, true);
  });

  it('produces division-aware camp compliance tags', () => {
    const d1Camp: IdCamp = {
      id: 'penn-dec',
      programId: 'penn',
      schoolName: 'University of Pennsylvania',
      campName: 'Penn ID',
      location: 'Philadelphia, PA',
      startDate: '2026-12-18',
      endDate: '2026-12-20',
      cost: 295,
      campType: 'Single-School ID',
      status: 'Interested',
      registrationUrl: 'https://pennsoccercamps.com',
      confirmedAttendingColleges: ['University of Pennsylvania'],
    };
    assert.match(getCampComplianceTag(d1Camp, programs).label, /D1 Pre-Jun 15/);

    const mixedShowcase: IdCamp = {
      ...d1Camp,
      id: 'ecid',
      programId: undefined,
      campType: 'Multi-College Showcase',
      confirmedAttendingColleges: [
        'University of Pennsylvania',
        'West Chester University',
        'Haverford College',
      ],
    };
    assert.equal(
      getCampComplianceTag(mixedShowcase, programs).label,
      'D1 Eval Only / D2 & D3 Contact Open'
    );
  });
});

describe('International roster % & 20% cap classification', () => {
  it('computes derived international percentage and classifies cap exposure', () => {
    assert.equal(
      computeInternationalPct({ rosterSize: 29, internationalCount: 7 }),
      24.1
    );
    assert.equal(classifyInternationalCap(24.1).category, 'above_20');
    assert.equal(classifyInternationalCap(20).category, 'near_cap');
    assert.equal(classifyInternationalCap(15).category, 'near_cap');
    assert.equal(classifyInternationalCap(14.9).category, 'under_15');
    assert.equal(classifyInternationalCap(null).category, 'unverified');
  });

  it('merges user roster intel overrides safely onto legacy program records', () => {
    const penn = programs.find((p) => p.id === 'penn')!;
    const withoutOverride = mergeProgramWithRosterIntel(penn);
    assert.equal(withoutOverride.internationalPct, null);

    const withOverride = mergeProgramWithRosterIntel(penn, {
      rosterSize: 28,
      internationalCount: 7,
      gkInternationalCount: 1,
      rosterCap28OptIn: true,
    });
    assert.equal(withOverride.internationalPct, 25);
    assert.equal(withOverride.rosterCap28OptIn, true);
  });
});

describe('mergeCampsWithSeed', () => {
  const seed: IdCamp[] = [
    {
      id: 'camp-b',
      schoolName: 'School B',
      campName: 'Summer ID',
      startDate: '2027-07-10',
      location: 'PA',
      cost: 250,
      campType: 'Single-School ID',
      status: 'Interested',
      registrationUrl: 'https://example.com/b',
    },
    {
      id: 'camp-a',
      schoolName: 'School A',
      campName: 'Spring ID',
      startDate: '2027-04-05',
      location: 'NJ',
      cost: 180,
      campType: 'Single-School ID',
      status: 'Interested',
      registrationUrl: 'https://example.com/a',
    },
  ];

  it('preserves saved edits, adds new seed camps, appends custom camps, and sorts by date', () => {
    const saved: IdCamp[] = [
      { ...seed[0], status: 'Registered' },
      {
        id: 'camp-custom',
        schoolName: 'Custom U',
        campName: 'Winter Clinic',
        startDate: '2027-01-15',
        location: 'MD',
        cost: 150,
        campType: 'GK-Specific Clinic',
        status: 'Attended',
        registrationUrl: 'https://example.com/custom',
      },
    ];

    const merged = mergeCampsWithSeed(saved, seed);
    assert.deepEqual(
      merged.map((c) => c.id),
      ['camp-custom', 'camp-a', 'camp-b']
    );
    assert.equal(merged.find((c) => c.id === 'camp-b')?.status, 'Registered');
  });
});

describe('detectDemoMode', () => {
  it('parses demo query parameters', () => {
    assert.equal(detectDemoMode('?demo=true'), true);
    assert.equal(detectDemoMode('?demo=1'), true);
    assert.equal(detectDemoMode(''), false);
  });
});

describe('126-program NCAA dataset integrity & roster sanity checks', () => {
  it('contains 126 unique programs spanning D1, D2, and D3 across 7 states with zero duplicate GKs', () => {
    assert.equal(programs.length, 126);
    const ids = new Set<string>();
    const divisions = { D1: 0, D2: 0, D3: 0 };
    const states = new Set<string>();

    for (const p of programs) {
      assert.ok(p.id && !ids.has(p.id), `Duplicate or missing id: ${p.id}`);
      ids.add(p.id);
      divisions[p.division] += 1;
      states.add(p.state);
      assert.ok(p.mensSoccerUrl.startsWith('http'), `Invalid URL for ${p.id}`);
    }

    assert.equal(divisions.D1, 59);
    assert.equal(divisions.D2, 26);
    assert.equal(divisions.D3, 41);
    assert.equal(states.size, 7);

    const audit = auditProgramsDataset(programs);
    assert.deepEqual(audit.duplicateGoalkeepers, []);
    assert.deepEqual(audit.missingFieldWarnings, []);
  });

  it('resolves Justin Scavalla to Scranton only and removes typo Masonary Reed from Lynchburg', () => {
    const scavallaPrograms = programs.filter((p) =>
      p.goalkeepers.some((gk) => /scavalla/i.test(gk.name))
    );
    assert.deepEqual(
      scavallaPrograms.map((p) => p.id),
      ['scranton']
    );

    const masonaryPrograms = programs.filter((p) =>
      p.goalkeepers.some((gk) => /masonary/i.test(gk.name))
    );
    assert.equal(masonaryPrograms.length, 0);

    const lynchburg = programs.find((p) => p.id === 'lynchburg')!;
    assert.equal(lynchburg.classOf2029NeedScore, 'Low');
  });

  it('resolves coach emails consistently from a single source of truth', () => {
    const penn = programs.find((p) => p.id === 'penn')!;
    const villanova = programs.find((p) => p.id === 'villanova')!;
    const haverford = programs.find((p) => p.id === 'haverford')!;
    assert.equal(resolveVerifiedCoachEmail(penn), 'msoccer@upenn.edu');
    assert.equal(resolveVerifiedCoachEmail(villanova), 'mark.fetrow@villanova.edu');
    assert.equal(resolveVerifiedCoachEmail(haverford), 'msoccer@haverford.edu');
    assert.equal(resolveOutreachCoachEmail(villanova), 'mark.fetrow@villanova.edu');
  });
});
