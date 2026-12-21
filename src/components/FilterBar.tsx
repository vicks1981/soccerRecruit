import React from 'react';
import {
  Search,
  MapPin,
  Target,
  DollarSign,
  RotateCcw,
  Clock,
  Star,
  ArrowUpDown,
  Globe2,
} from 'lucide-react';
import { ClassNeedScore, StateCode } from '../types/program';
import { InternationalCapCategory } from '../utils/recruitingLogic';

export type SortField =
  | 'favorites'
  | 'needScore'
  | 'driveTime'
  | 'netPrice'
  | 'schoolName'
  | 'division'
  | 'headCoach'
  | 'gkDepth'
  | 'internationalPct';

export type InternationalCapFilter = 'ALL' | InternationalCapCategory;

export interface FilterState {
  searchQuery: string;
  state: 'ALL' | StateCode;
  needScore: 'ALL' | ClassNeedScore;
  internationalCap: InternationalCapFilter;
  maxNetPrice: number;
  withinFourHoursOfDelco: boolean;
  favoritesOnly: boolean;
  sortBy: SortField;
  sortAsc: boolean;
}

export interface FilterSummaryCounts {
  need: Record<ClassNeedScore, number>;
  division: { D1: number; D2: number; D3: number };
  filteredNeed: Record<ClassNeedScore, number>;
  filteredDivision: { D1: number; D2: number; D3: number };
}

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  resultCount: number;
  totalCount: number;
  favoritesCount: number;
  summaryCounts: FilterSummaryCounts;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  onReset,
  resultCount,
  totalCount,
  favoritesCount,
  summaryCounts,
}) => {
  const safeTotal = Math.max(1, resultCount);
  const highPct = (summaryCounts.filteredNeed.High / safeTotal) * 100;
  const medPct = (summaryCounts.filteredNeed.Medium / safeTotal) * 100;
  const lowPct = (summaryCounts.filteredNeed.Low / safeTotal) * 100;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 items-end">
        {/* Search Bar */}
        <div className="md:col-span-3">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Search className="h-3.5 w-3.5" />
            Search School, Coach, or GK
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
              placeholder="e.g., Villanova, Ivy, Scavalla..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
            />
          </div>
        </div>

        {/* State Dropdown */}
        <div className="md:col-span-2">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            State
          </label>
          <select
            value={filters.state}
            onChange={(e) =>
              onChange({ ...filters, state: e.target.value as 'ALL' | StateCode })
            }
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
          >
            <option value="ALL">All States (7)</option>
            <option value="PA">Pennsylvania (PA)</option>
            <option value="NJ">New Jersey (NJ)</option>
            <option value="DE">Delaware (DE)</option>
            <option value="MD">Maryland (MD)</option>
            <option value="VA">Virginia (VA)</option>
            <option value="NC">North Carolina (NC)</option>
            <option value="SC">South Carolina (SC)</option>
          </select>
        </div>

        {/* 2029 Need Score Filter */}
        <div className="md:col-span-2">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Target className="h-3.5 w-3.5" />
            2029 GK Need
          </label>
          <select
            value={filters.needScore}
            onChange={(e) =>
              onChange({
                ...filters,
                needScore: e.target.value as 'ALL' | ClassNeedScore,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
          >
            <option value="ALL">All Need ({totalCount})</option>
            <option value="High">
              High Need ({summaryCounts.need.High})
            </option>
            <option value="Medium">
              Medium Need ({summaryCounts.need.Medium})
            </option>
            <option value="Low">
              Low Need ({summaryCounts.need.Low})
            </option>
            {summaryCounts.need.Unverified > 0 && (
              <option value="Unverified">
                Unverified ({summaryCounts.need.Unverified})
              </option>
            )}
          </select>
        </div>

        {/* Sort By Dropdown */}
        <div className="md:col-span-2">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <ArrowUpDown className="h-3.5 w-3.5" />
            Sort Programs
          </label>
          <select
            value={filters.sortBy}
            onChange={(e) => {
              const nextSort = e.target.value as SortField;
              onChange({
                ...filters,
                sortBy: nextSort,
                sortAsc: nextSort === 'internationalPct' ? false : true,
              });
            }}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
          >
            <option value="favorites">Favorites First</option>
            <option value="needScore">2029 Need (High → Low)</option>
            <option value="internationalPct">Int&apos;l Roster % (High → Low)</option>
            <option value="driveTime">Drive from Philly (Closest)</option>
            <option value="netPrice">Est. Net Price (Lowest)</option>
            <option value="schoolName">School Name (A → Z)</option>
            <option value="division">Division (D1 → D3)</option>
            <option value="gkDepth">GK Roster Depth</option>
          </select>
        </div>

        {/* Max Net Price Slider */}
        <div className="md:col-span-3">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              Max Net Price
            </span>
            <span className="font-bold text-[#1E3A8A]">
              ${filters.maxNetPrice.toLocaleString()}/yr
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={45000}
            step={1000}
            value={filters.maxNetPrice}
            onChange={(e) =>
              onChange({ ...filters, maxNetPrice: Number(e.target.value) })
            }
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#1E3A8A]"
          />
        </div>
      </div>

      {/* Bottom Filter Bar Row: Quick Toggles, Int'l Cap Filter & Summary */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({ ...filters, favoritesOnly: !filters.favoritesOnly })
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              filters.favoritesOnly
                ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-sm ring-2 ring-amber-400/20'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                filters.favoritesOnly
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-400'
              }`}
            />
            <span>Favorites Only</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                filters.favoritesOnly
                  ? 'bg-amber-200/70 text-amber-950'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {favoritesCount}
            </span>
          </button>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
            <input
              type="checkbox"
              checked={filters.withinFourHoursOfDelco}
              onChange={(e) =>
                onChange({ ...filters, withinFourHoursOfDelco: e.target.checked })
              }
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
            />
            <span className="flex items-center gap-1 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              &le; 4h Drive from Philly
            </span>
          </label>

          {/* Compact Int'l Roster Cap Dropdown */}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
            <Globe2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-500 whitespace-nowrap">
              Int&apos;l Roster Cap:
            </span>
            <select
              aria-label="Int'l Roster Cap"
              value={filters.internationalCap}
              onChange={(e) =>
                onChange({
                  ...filters,
                  internationalCap: e.target.value as InternationalCapFilter,
                })
              }
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
            >
              <option value="ALL">All</option>
              <option value="above_20">Above 20% Cap</option>
              <option value="near_cap">Near Cap (15–20%)</option>
              <option value="under_15">Under 15%</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onReset}
            title="Reset All Filters"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span>
            Showing <strong className="text-slate-800">{resultCount}</strong> of{' '}
            <strong className="text-slate-800">{totalCount}</strong> programs
          </span>
          {filters.favoritesOnly && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
              ★ Favorites Active
            </span>
          )}
        </div>
      </div>

      {/* Lightweight Visual Distribution Summary Strip */}
      <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-slate-700">2029 GK Need:</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <strong>{summaryCounts.filteredNeed.High}</strong> High
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <strong>{summaryCounts.filteredNeed.Medium}</strong> Med
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            <strong>{summaryCounts.filteredNeed.Low}</strong> Low
          </span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="text-slate-500">
            <strong className="text-blue-700">{summaryCounts.filteredDivision.D1}</strong> D1 &bull;{' '}
            <strong className="text-emerald-700">{summaryCounts.filteredDivision.D2}</strong> D2 &bull;{' '}
            <strong className="text-slate-700">{summaryCounts.filteredDivision.D3}</strong> D3
          </span>
        </div>

        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100 sm:w-48"
          title={`Filtered GK Need mix: ${summaryCounts.filteredNeed.High} High, ${summaryCounts.filteredNeed.Medium} Med, ${summaryCounts.filteredNeed.Low} Low`}
        >
          {resultCount > 0 && (
            <>
              <div
                className="bg-emerald-500 transition-all"
                style={{ width: `${highPct}%` }}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${medPct}%` }}
              />
              <div
                className="bg-slate-400 transition-all"
                style={{ width: `${lowPct}%` }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
