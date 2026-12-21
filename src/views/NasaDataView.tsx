import { ExternalLink, RefreshCw } from 'lucide-react';
import type { NasaProbeResult } from '../types/lunar';
import { NASA_DATASETS } from '../data/datasets';

interface NasaDataViewProps {
  probes: Record<string, NasaProbeResult>;
  probing: boolean;
  onRunProbe: () => void;
}

export function NasaDataView({ probes, probing, onRunProbe }: NasaDataViewProps) {
  return (
    <div className="space-y-6" data-testid="nasa-data-view">
      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#EEF3F9]">NASA Planetary Data Centre</h2>
          <p className="text-xs text-[#8A9BB2] mt-0.5">
            Verify live reachability against hardcoded official NASA and ASU archive endpoints.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunProbe}
          disabled={probing}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#00D9FF] text-[#05070D] hover:bg-[#38E2FF] disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
          <span>{probing ? 'Checking endpoints…' : 'Check NASA Connectivity'}</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {NASA_DATASETS.map((ds) => {
          const probe = ds.probeId ? probes[ds.probeId] : undefined;
          return (
            <article key={ds.id} className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#00D9FF] font-medium">{ds.category}</span>
                  {probe ? (
                    <span className={`font-mono text-[11px] ${probe.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                      {probe.ok ? `HTTP ${probe.status} · ${probe.latencyMs} ms` : probe.error || `HTTP ${probe.status}`}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#8A9BB2]">Not checked</span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-[#EEF3F9]">{ds.title}</h3>
                <p className="text-xs text-[#8A9BB2]">
                  {ds.source} · {ds.format}
                </p>
                <p className="text-xs font-mono text-[#8BE8FF]">{ds.resolution}</p>
                <p className="text-xs text-[#C7D1DE] leading-relaxed">{ds.caveat}</p>
              </div>
              <div className="pt-3 border-t border-[#1C2B42]">
                <a
                  href={ds.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00D9FF] hover:text-[#8BE8FF]"
                >
                  <span>Open archive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
