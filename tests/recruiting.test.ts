import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { SoccerProgram } from '../src/types/program.ts';
import type { IdCamp } from '../src/types/recruiting.ts';
import {
  isPreContactRestricted,
  mergeCampsWithSeed,
  NCAA_2029_DIRECT_CONTACT_DATE,
} from '../src/utils/recruitingLogic.ts';
import { detectDemoMode } from '../src/utils/demoMode.ts';

const programsPath = path.resolve(process.cwd(), 'src', 'data', 'programs.json');
const programs: SoccerProgram[] = JSON.parse(fs.readFileSync(programsPath, 'utf-8'));

describe('NCAA Class of 2029 compliance rules', () => {
  it('flags D1 and D2 outreach before June 15, 2027 as pre-contact restricted', () => {
    assert.equal(NCAA_2029_DIRECT_CONTACT_DATE, '2027-06-15');
    assert.equal(isPreContactRestricted('D1', '2027-06-14'), true);
    assert.equal(isPreContactRestricted('D2', '2026-11-01'), true);
    assert.equal(isPreContactRestricted('D1', '2027-06-15'), false);
    assert.equal(isPreContactRestricted('D2', '2027-06-22'), false);
  });

  it('never restricts D3 direct coach communications', () => {
    assert.equal(isPreContactRestricted('D3', '2026-09-01'), false);
  });
});

describe('mergeCampsWithSeed', () => {
  const seed: IdCamp[] = [
    {
      id: 'camp-b',
      schoolName: 'School B',
      campName: 'Summer ID',
      division: 'D1',
      startDate: '2027-07-10',
      location: 'PA',
      cost: 250,
      status: 'Planned',
      hasGkSession: true,
    },
    {
      id: 'camp-a',
      schoolName: 'School A',
      campName: 'Spring ID',
      division: 'D3',
      startDate: '2027-04-05',
      location: 'NJ',
      cost: 180,
      status: 'Planned',
      hasGkSession: true,
    },
  ];

  it('preserves saved edits, adds new seed camps, appends custom camps, and sorts by date', () => {
    const saved: IdCamp[] = [
      { ...seed[0], status: 'Registered' },
      {
        id: 'camp-custom',
        schoolName: 'Custom U',
        campName: 'Winter Clinic',
        division: 'D2',
        startDate: '2027-01-15',
        location: 'MD',
        cost: 150,
        status: 'Attended',
        hasGkSession: true,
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

describe('126-program NCAA dataset integrity', () => {
  it('contains 126 unique programs spanning D1, D2, and D3 across 7 states', () => {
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
  });
});
