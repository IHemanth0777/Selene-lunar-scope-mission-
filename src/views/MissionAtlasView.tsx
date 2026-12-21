import { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import type { MissionSite, MissionStatus } from '../types/lunar';
import { ALL_STATUSES, EXCLUDED_MISSIONS_NOTE, MISSIONS } from '../data/missions';
import {
  buildCatalogueCsv,
  filterAndSortMissions,
  formatCoord,
  triggerCsvDownload,
} from '../utils/lunarMath';
import { StatusLabel } from '../components/ui/StatusLabel';

interface MissionAtlasViewProps {
  selectedSite: MissionSite;
  onSelectSite: (site: MissionSite, openDrawer?: boolean) => void;
}

export function MissionAtlasView({ selectedSite, onSelectSite }: MissionAtlasViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MissionStatus | 'All'>('All');
  const [agencyFilter, setAgencyFilter] = useState<string | 'All'>('All');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'lat' | 'lon' | 'status'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const agencies = useMemo(
    () => Array.from(new Set(MISSIONS.map((m) => m.agency))).sort(),
    [],
  );

  const rows = useMemo(
    () =>
      filterAndSortMissions(MISSIONS, {
        query,
        status: statusFilter,
        agency: agencyFilter,
        sortBy,
        sortDir,
      }),
    [query, statusFilter, agencyFilter, sortBy, sortDir],
  );

  const toggleSort = (col: 'name' | 'date' | 'lat' | 'lon' | 'status') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const copyCoord = async (m: MissionSite) => {
    try {
      await navigator.clipboard.writeText(`${m.lat.toFixed(4)}, ${m.lon.toFixed(4)}`);
      setCopiedId(m.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-5" data-testid="mission-atlas-view">
      <div className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF3F9]">
              Lunar Mission Atlas ({rows.length} of {MISSIONS.length} records)
            </h2>
            <p className="text-xs text-[#8A9BB2] mt-0.5">
              Preserved east-positive selenographic reference coordinates (decimal degrees).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              triggerCsvDownload('selene-lunar-mission-atlas.csv', buildCatalogueCsv(rows))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <label className="md:col-span-6 relative">
            <span className="sr-only">Search missions</span>
            <Search className="w-4 h-4 text-[#8A9BB2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search mission, agency, crater, or note…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9]"
            />
          </label>
          <select
            aria-label="Filter by mission status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MissionStatus | 'All')}
            className="md:col-span-3 px-3 py-2 text-xs bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9]"
          >
            <option value="All">All statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select
            aria-label="Filter by agency"
            value={agencyFilter}
            onChange={(e) => setAgencyFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs bg-[#080F1C] border border-[#1C2B42] text-[#EEF3F9]"
          >
            <option value="All">All agencies</option>
            {agencies.map((ag) => (
              <option key={ag} value={ag}>{ag}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-[#0D1626] border border-[#1C2B42] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#080F1C] border-b border-[#1C2B42] text-[#8A9BB2]">
              <th className="py-3 px-4">
                <button type="button" onClick={() => toggleSort('name')} className="hover:text-[#EEF3F9]">
                  Mission Name
                </button>
              </th>
              <th className="py-3 px-4">
                <button type="button" onClick={() => toggleSort('status')} className="hover:text-[#EEF3F9]">
                  Classification
                </button>
              </th>
              <th className="py-3 px-4">Agency</th>
              <th className="py-3 px-4">
                <button type="button" onClick={() => toggleSort('date')} className="hover:text-[#EEF3F9]">
                  Date
                </button>
              </th>
              <th className="py-3 px-4">
                <button type="button" onClick={() => toggleSort('lat')} className="hover:text-[#EEF3F9]">
                  Coordinates (ME)
                </button>
              </th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2B42]">
            {rows.map((site) => {
              const active = site.name === selectedSite.name;
              return (
                <tr key={site.id} className={active ? 'bg-[#121F32]' : 'hover:bg-[#080F1C]/60'}>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onSelectSite(site, true)}
                      className="font-semibold text-[#EEF3F9] hover:text-[#00D9FF] text-left"
                    >
                      {site.name}
                    </button>
                    <p className="text-[11px] text-[#8A9BB2] max-w-xs truncate">{site.region}</p>
                  </td>
                  <td className="py-3 px-4">
                    <StatusLabel status={site.status} compact />
                  </td>
                  <td className="py-3 px-4 text-[#C7D1DE] whitespace-nowrap">{site.agency}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#C7D1DE] whitespace-nowrap">
                    {site.date}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#8BE8FF] whitespace-nowrap">
                    {formatCoord(site.lat, site.lon)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => copyCoord(site)}
                      aria-label={`Copy coordinates for ${site.name}`}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-[#080F1C] border border-[#1C2B42] text-[#C7D1DE] hover:text-[#EEF3F9]"
                    >
                      {copiedId === site.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === site.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[#8A9BB2]">{EXCLUDED_MISSIONS_NOTE}</p>
    </div>
  );
}
