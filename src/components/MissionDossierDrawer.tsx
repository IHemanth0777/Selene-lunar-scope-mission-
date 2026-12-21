import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, GitCompareArrows, Globe, MapPin, X } from 'lucide-react';
import type { MissionSite } from '../types/lunar';
import { MISSIONS } from '../data/missions';
import { computeNearbySites, formatCoord, formatSignedCoord } from '../utils/lunarMath';
import { StatusLabel } from './ui/StatusLabel';
import { MissionMiniMap } from './ui/MissionMiniMap';

interface MissionDossierDrawerProps {
  site: MissionSite;
  open: boolean;
  onClose: () => void;
  onViewOn3DMoon: (site: MissionSite) => void;
  onCompareSite: (site: MissionSite) => void;
  onOpenSiteIntel: (site: MissionSite) => void;
  onSelectNearby: (site: MissionSite) => void;
}

export function MissionDossierDrawer({
  site,
  open,
  onClose,
  onViewOn3DMoon,
  onCompareSite,
  onOpenSiteIntel,
  onSelectNearby,
}: MissionDossierDrawerProps) {
  const [copied, setCopied] = useState(false);

  const nearby = useMemo(() => computeNearbySites(site, MISSIONS, 4), [site]);

  if (!open) return null;

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(`${site.lat.toFixed(4)}, ${site.lon.toFixed(4)}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Mission dossier for ${site.name}`}>
      <div className="fixed inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md bg-[#080F1C] border-l border-[#1C2B42] h-full overflow-y-auto flex flex-col">
        <div className="sticky top-0 z-10 bg-[#080F1C] border-b border-[#1C2B42] px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <StatusLabel status={site.status} compact />
            <h2 className="text-lg font-semibold text-[#EEF3F9] mt-1 leading-snug">{site.name}</h2>
            <p className="text-xs text-[#8A9BB2] mt-0.5">{site.agency} · {site.date}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier"
            className="p-1.5 text-[#8A9BB2] hover:text-[#EEF3F9] border border-[#1C2B42]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
          <MissionMiniMap site={site} nearby={nearby.map((n) => n.site)} />

          <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#0D1626] border border-[#1C2B42] text-xs">
            <div>
              <p className="text-[#8A9BB2]">Coordinates (ME)</p>
              <p className="font-mono tabular-nums text-[#8BE8FF] mt-0.5">{formatCoord(site.lat, site.lon)}</p>
              <p className="font-mono tabular-nums text-[11px] text-[#8A9BB2]">{formatSignedCoord(site.lat, site.lon)}</p>
            </div>
            <div>
              <p className="text-[#8A9BB2]">Lunar Region</p>
              <p className="text-[#EEF3F9] mt-0.5 font-medium">{site.region}</p>
              <p className="text-[11px] text-[#8A9BB2]">{site.type}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onViewOn3DMoon(site)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF]"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>View on 3D Moon</span>
            </button>
            <button
              type="button"
              onClick={() => onCompareSite(site)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F]"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              <span>Compare Site</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSiteIntel(site)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F]"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Site Intelligence</span>
            </button>
            <button
              type="button"
              onClick={copyCoords}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42] hover:border-[#2A3F5F]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Coords'}</span>
            </button>
          </div>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A9BB2]">Mission Summary</h3>
            <p className="text-xs leading-relaxed text-[#C7D1DE]">{site.notes}</p>
            <p className="text-xs leading-relaxed text-[#8A9BB2]">{site.objective}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A9BB2]">Nearest Documented Sites</h3>
            <div className="divide-y divide-[#1C2B42] border border-[#1C2B42] bg-[#0D1626]">
              {nearby.map(({ site: n, distanceKm }) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectNearby(n)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#121F32]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#EEF3F9] truncate">{n.name}</p>
                    <p className="text-[11px] text-[#8A9BB2]">{n.status}</p>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#8BE8FF] whitespace-nowrap">
                    {distanceKm.toFixed(1)} km
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A9BB2]">Reference Portals</h3>
            <div className="flex flex-wrap gap-2">
              {site.references.map((ref) => (
                <a
                  key={ref.label}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#00D9FF] bg-[#0D1626] border border-[#1C2B42] hover:border-[#00D9FF]"
                >
                  <span>{ref.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
