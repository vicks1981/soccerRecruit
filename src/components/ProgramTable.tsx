import React from 'react';
import {
  Mail,
  ExternalLink,
  ChevronRight,
  Shield,
  Users,
  Clock,
  MessageSquare,
  Star,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Globe2,
} from 'lucide-react';
import { ClassNeedScore, Division, SoccerProgram } from '../types/program';
import { SortField } from './FilterBar';
import {
  classifyInternationalCap,
  computeInternationalPct,
  resolveVerifiedCoachEmail,
} from '../utils/recruitingLogic';

interface ProgramTableProps {
  programs: SoccerProgram[];
  favoriteProgramIds: string[];
  favoritesOnly: boolean;
  outreachCountsByProgram: Record<string, number>;
  customNotesByProgram: Record<string, string>;
  sortBy: SortField;
  sortAsc: boolean;
  onSortColumn: (field: SortField) => void;
  onFilterConference: (conference: string) => void;
  onToggleFavorite: (programId: string) => void;
  onSelectProgram: (program: SoccerProgram) => void;
  onDraftOutreach: (program: SoccerProgram) => void;
  onClearFavoritesFilter?: () => void;
}

const divisionBadgeStyle: Record<Division, string> = {
  D1: 'bg-blue-100 text-blue-800 border-blue-200',
  D2: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  D3: 'bg-slate-100 text-slate-700 border-slate-300',
};

const needBadgeStyle: Record<ClassNeedScore, string> = {
  High: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Medium: 'bg-amber-100 text-amber-800 border-amber-300',
  Low: 'bg-slate-100 text-slate-600 border-slate-300',
  Unverified: 'bg-purple-50 text-purple-700 border-purple-200',
};

const intlToneStyle = {
  high: 'bg-rose-50 text-rose-800 border-rose-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  neutral: 'bg-slate-50 text-slate-500 border-slate-200',
};

export const ProgramTable: React.FC<ProgramTableProps> = ({
  programs,
  favoriteProgramIds,
  favoritesOnly,
  outreachCountsByProgram,
  customNotesByProgram,
  sortBy,
  sortAsc,
  onSortColumn,
  onFilterConference,
  onToggleFavorite,
  onSelectProgram,
  onDraftOutreach,
  onClearFavoritesFilter,
}) => {
  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />;
    }
    return sortAsc ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#1E3A8A]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#1E3A8A]" />
    );
  };

  if (programs.length === 0) {
    if (favoritesOnly && favoriteProgramIds.length === 0) {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-10 text-center shadow-sm">
          <Star className="mx-auto h-10 w-10 text-amber-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            No favorite programs starred yet
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Star programs in the table or drawer to track their ID camps and outreach here.
          </p>
          {onClearFavoritesFilter && (
            <button
              type="button"
              onClick={onClearFavoritesFilter}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
            >
              Show All Programs
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
        <Shield className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-semibold text-slate-800">
          No programs match your current filters
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Try toggling off the Favorites filter or expanding your Max Net Price,
          Int&apos;l Roster Cap, state, or search query.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSortColumn('schoolName')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>School Name &amp; Location</span>
                    {renderSortIcon('schoolName')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSortColumn('driveTime')}
                    title="Sort by Drive Time from Philadelphia"
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold normal-case ${
                      sortBy === 'driveTime'
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    Drive {sortBy === 'driveTime' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </div>
              </th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => onSortColumn('division')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Division</span>
                  {renderSortIcon('division')}
                </button>
              </th>
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSortColumn('headCoach')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Head Coach &amp; GK Coach</span>
                  {renderSortIcon('headCoach')}
                </button>
              </th>
              <th className="px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSortColumn('gkDepth')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>GK Roster Depth</span>
                    {renderSortIcon('gkDepth')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSortColumn('internationalPct')}
                    title="Sort by International Roster % (Protect College Sports Act 20% Cap)"
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold normal-case ${
                      sortBy === 'internationalPct'
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Globe2 className="h-2.5 w-2.5" />
                    Int&apos;l %{' '}
                    {sortBy === 'internationalPct' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </div>
              </th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => onSortColumn('needScore')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>2029 Need</span>
                  {renderSortIcon('needScore')}
                </button>
              </th>
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSortColumn('netPrice')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Est. Net Price</span>
                  {renderSortIcon('netPrice')}
                </button>
              </th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {programs.map((program) => {
              const isFavorite = favoriteProgramIds.includes(program.id);
              const underclassCount = program.goalkeepers.filter((g) =>
                ['FR', 'SO'].includes(g.classYear)
              ).length;
              const upperclassCount = program.goalkeepers.filter((g) =>
                ['JR', 'SR', 'GR'].includes(g.classYear)
              ).length;
              const outreachCount = outreachCountsByProgram[program.id] || 0;
              const hasCustomNote = Boolean(customNotesByProgram[program.id]?.trim());
              const verifiedEmail = resolveVerifiedCoachEmail(program);
              const intlPct = computeInternationalPct(program);
              const intlCap = classifyInternationalCap(intlPct);

              return (
                <tr
                  key={program.id}
                  className={`group transition-colors ${
                    isFavorite
                      ? 'bg-amber-50/40 hover:bg-amber-50/70'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* 1. School Name & Location */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(program.id)}
                          title={
                            isFavorite
                              ? 'Remove from Top-Choice Favorites'
                              : 'Star to add to Top-Choice Favorites'
                          }
                          aria-label={
                            isFavorite
                              ? `Unstar ${program.schoolName}`
                              : `Star ${program.schoolName}`
                          }
                          className={`mt-0.5 rounded-md border p-1 transition-all ${
                            isFavorite
                              ? 'border-amber-300 bg-amber-100/80 text-amber-500 shadow-xs'
                              : 'border-slate-200/80 bg-white text-slate-400 group-hover:border-amber-300 group-hover:bg-amber-50 group-hover:text-amber-500'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isFavorite
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-400 group-hover:text-amber-500'
                            }`}
                          />
                        </button>
                        <div>
                          <button
                            type="button"
                            onClick={() => onSelectProgram(program)}
                            className="font-semibold text-slate-900 hover:text-[#1E3A8A] hover:underline text-left"
                          >
                            {program.schoolName}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                              {program.state}
                            </span>
                            <span>{program.city}</span>
                            <span>&bull;</span>
                            <button
                              type="button"
                              onClick={() => onFilterConference(program.conference)}
                              title={`Filter by ${program.conference}`}
                              className="font-medium text-slate-600 hover:text-[#1E3A8A] hover:underline"
                            >
                              {program.conference}
                            </button>
                            {program.estimatedDriveHoursFromDelco !== undefined && (
                              <>
                                <span>&bull;</span>
                                <span
                                  className={`inline-flex items-center gap-0.5 ${
                                    program.estimatedDriveHoursFromDelco <= 4
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  <Clock className="h-3 w-3" />
                                  {program.estimatedDriveHoursFromDelco}h
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {hasCustomNote && (
                          <span
                            title="Has saved scouting note"
                            className="inline-flex items-center rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200"
                          >
                            Note
                          </span>
                        )}
                        {outreachCount > 0 && (
                          <span
                            title={`${outreachCount} outreach log(s)`}
                            className="inline-flex items-center gap-0.5 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-200"
                          >
                            <MessageSquare className="h-3 w-3" />
                            {outreachCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* 2. Division */}
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-bold ${
                        divisionBadgeStyle[program.division]
                      }`}
                    >
                      {program.division}
                    </span>
                  </td>

                  {/* 3. Head Coach & GK Coach */}
                  <td className="px-4 py-3.5">
                    <div className="text-slate-900 font-medium">
                      {program.headCoach.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {program.gkCoach ? (
                        <span>GK: {program.gkCoach.name}</span>
                      ) : (
                        <span>Head Coach</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDraftOutreach(program)}
                      title={
                        verifiedEmail
                          ? `Draft outreach email to ${verifiedEmail}`
                          : `Draft outreach email for ${program.schoolName}`
                      }
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline"
                    >
                      <Mail className="h-3 w-3" />
                      <span>Draft Email</span>
                    </button>
                  </td>

                  {/* 4. GK Roster Depth + Int'l % */}
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {underclassCount} Under / {upperclassCount} Upper
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectProgram(program)}
                        title={
                          intlPct !== null
                            ? `${intlCap.label} — click to edit roster cap & international intel`
                            : 'International roster % unverified — click to enter in drawer'
                        }
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors hover:opacity-90 ${
                          intlToneStyle[intlCap.tone]
                        }`}
                      >
                        <Globe2 className="h-2.5 w-2.5" />
                        {intlPct !== null ? (
                          <span>
                            {Math.round(intlPct)}% Int&apos;l
                            {typeof program.internationalCount === 'number' &&
                            typeof program.rosterSize === 'number'
                              ? ` (${program.internationalCount}/${program.rosterSize})`
                              : ''}
                            {typeof program.gkInternationalCount === 'number' &&
                            program.gkInternationalCount > 0
                              ? ` • ${program.gkInternationalCount} Int'l GK`
                              : ''}
                          </span>
                        ) : (
                          <span>Int&apos;l: —</span>
                        )}
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {program.goalkeepers.map((gk, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700"
                        >
                          <span className="font-medium">{gk.name}</span>
                          <span className="rounded bg-white px-1 text-[10px] font-bold text-slate-600">
                            {gk.classYear}
                          </span>
                        </span>
                      ))}
                    </div>
                  </td>

                  {/* 5. 2029 Need Score */}
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        needBadgeStyle[program.classOf2029NeedScore]
                      }`}
                    >
                      {program.classOf2029NeedScore} Need
                    </span>
                  </td>

                  {/* 6. Estimated Net Price */}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">
                      ${program.financialProfile.averageNetPrice.toLocaleString()}
                      <span className="text-xs font-normal text-slate-500">/yr</span>
                    </div>
                    <div
                      title={program.financialProfile.financialAidNotes}
                      className="text-[11px] text-slate-500 truncate max-w-[180px] cursor-help"
                    >
                      {program.financialProfile.financialAidNotes}
                    </div>
                  </td>

                  {/* 7. Actions */}
                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDraftOutreach(program)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A8A]/20 bg-[#1E3A8A]/5 px-2.5 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white transition-colors"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectProgram(program)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={program.rosterUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Open Official Roster"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
