export type Division = 'D1' | 'D2' | 'D3';
export type StateCode = 'PA' | 'NJ' | 'DE' | 'MD' | 'VA' | 'NC' | 'SC';
export type ClassNeedScore = 'High' | 'Medium' | 'Low' | 'Unverified';
export type RosterCap28OptIn = boolean | 'unknown';

export interface GoalkeeperEntry {
  name: string;
  classYear: 'FR' | 'SO' | 'JR' | 'SR' | 'GR';
  height?: string;
  hometown?: string;
}

export interface CoachContact {
  name: string;
  title: string;
  email?: string;
  phone?: string;
}

export interface FinancialProfile {
  estimatedCostOfAttendanceInState: number;
  estimatedCostOfAttendanceOutOfState: number;
  averageNetPrice: number;
  financialAidNotes: string;
}

export interface ProgramRosterIntel {
  rosterSize?: number | null;
  internationalCount?: number | null;
  internationalPct?: number | null;
  gkInternationalCount?: number | null;
  rosterCap28OptIn?: RosterCap28OptIn;
  gkFundedSpots?: number | null;
  rosterIntelNotes?: string;
  rosterIntelUpdatedAt?: string;
}

export interface SoccerProgram extends ProgramRosterIntel {
  id: string;
  schoolName: string;
  division: Division;
  state: StateCode;
  city: string;
  conference: string;
  estimatedDriveHoursFromDelco?: number;
  mensSoccerUrl: string;
  rosterUrl: string;
  campUrl?: string;
  headCoach: CoachContact;
  gkCoach?: CoachContact;
  goalkeepers: GoalkeeperEntry[];
  classOf2029NeedScore: ClassNeedScore;
  financialProfile: FinancialProfile;
  notes?: string;
}
