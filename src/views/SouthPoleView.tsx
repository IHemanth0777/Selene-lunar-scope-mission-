import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { MissionSite, SouthPoleProduct } from '../types/lunar';
import { MISSIONS } from '../data/missions';
import { SOUTH_POLE_PRODUCTS } from '../data/datasets';
import { formatCoord } from '../utils/lunarMath';
import { MoonViewport, type MoonViewportHandle } from '../components/three/MoonViewport';
import { StatusLabel } from '../components/ui/StatusLabel';

interface SouthPoleViewProps {
  selectedSite: MissionSite;
  reducedMotion: boolean;
  onSelectSite: (site: MissionSite, openDrawer?: boolean) => void;
}

function PolarProjectionCanvas({
  layer,
  activeProduct,
  polarSites,
}: {
  layer: 'albedo' | 'relief';
  activeProduct: SouthPoleProduct;
  polarSites: MissionSite[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState('Rendering polar projection…');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = layer === 'albedo' ? '/nasa/lroc_color_2k.jpg' : '/nasa/ldem_3_8bit.jpg';
    img.onload = () => {
      const size = canvas.width;
      const half = size / 2;
      const maxSpanDeg = 18;

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = img.width;
      srcCanvas.height = img.height;
      const sctx = srcCanvas.getContext('2d')!;
      sctx.drawImage(img, 0, 0);
      const srcData = sctx.getImageData(0, 0, img.width, img.height).data;

      const out = ctx.createImageData(size, size);
      for (let py = 0; py < size; py += 1) {
        for (let px = 0; px < size; px += 1) {
          const dx = (px - half) / (half - 10);
          const dy = (py - half) / (half - 10);
          const r = Math.hypot(dx, dy);
          const idx = (py * size + px) * 4;
          if (r > 1) {
            out.data[idx] = 5;
            out.data[idx + 1] = 7;
            out.data[idx + 2] = 13;
            out.data[idx + 3] = 255;
            continue;
          }
          const lat = -90 + r * maxSpanDeg;
          const lon = (Math.atan2(dx, -dy) * 180) / Math.PI;
          const u = ((lon + 180) / 360) * (img.width - 1);
          const v = ((90 - lat) / 180) * (img.height - 1);
          const si = (Math.floor(v) * img.width + Math.floor(u)) * 4;
          if (layer === 'albedo') {
            out.data[idx] = srcData[si];
            out.data[idx + 1] = srcData[si + 1];
            out.data[idx + 2] = srcData[si + 2];
            out.data[idx + 3] = 255;
          } else {
            const val = srcData[si] / 255;
            out.data[idx] = Math.round(18 + val * 208);
            out.data[idx + 1] = Math.round(34 + val * 188);
            out.data[idx + 2] = Math.round(62 + (1 - Math.abs(val - 0.5) * 2) * 110 + val * 60);
            out.data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(out, 0, 0);

      ctx.strokeStyle = 'rgba(0, 217, 255, 0.35)';
      ctx.lineWidth = 1;
      for (const ringLat of [-85, -80, -75]) {
        const rr = ((ringLat + 90) / maxSpanDeg) * (half - 10);
        ctx.beginPath();
        ctx.arc(half, half, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#8BE8FF';
        ctx.font = '10px IBM Plex Mono, monospace';
        ctx.fillText(`${ringLat}°`, half + 4, half - rr + 11);
      }

      ctx.beginPath();
      ctx.moveTo(half, 10);
      ctx.lineTo(half, size - 10);
      ctx.moveTo(10, half);
      ctx.lineTo(size - 10, half);
      ctx.stroke();

      const toXY = (lat: number, lon: number) => {
        const rr = ((lat + 90) / maxSpanDeg) * (half - 10);
        const rad = (lon * Math.PI) / 180;
        return { x: half + rr * Math.sin(rad), y: half - rr * Math.cos(rad) };
      };

      for (const prod of SOUTH_POLE_PRODUCTS) {
        const pt = toXY(prod.lat, prod.lon);
        const isActive = prod.id === activeProduct.id;
        ctx.fillStyle = isActive ? '#00D9FF' : '#E5B85C';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isActive ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#05070D';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      for (const s of polarSites) {
        if (s.lat > -72) continue;
        const pt = toXY(s.lat, s.lon);
        ctx.fillStyle = s.status === 'Planned target' ? '#C084FC' : '#4ADE80';
        ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
      }

      setStatus('');
    };
    img.onerror = () => setStatus('Unable to sample local NASA mosaic.');
  }, [layer, activeProduct.id, polarSites]);

  return (
    <div className="relative flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={340}
        height={340}
        className="w-full max-w-[340px] aspect-square border border-[#1C2B42] bg-[#05070D]"
        aria-label={`South polar stereographic projection using NASA ${layer === 'albedo' ? 'LROC color' : 'LOLA-derived relief'} reference`}
      />
      {status && <p className="text-xs text-[#8A9BB2] mt-2">{status}</p>}
      <div className="flex items-center justify-between w-full max-w-[340px] text-[10px] font-mono text-[#8A9BB2] mt-2">
        <span>90° W</span>
        <span>0° E (Earth-facing)</span>
        <span>90° E</span>
      </div>
    </div>
  );
}

export function SouthPoleView({
  selectedSite,
  reducedMotion,
  onSelectSite,
}: SouthPoleViewProps) {
  const moonRef = useRef<MoonViewportHandle | null>(null);
  const [activeProduct, setActiveProduct] = useState<SouthPoleProduct>(SOUTH_POLE_PRODUCTS[0]);
  const [polarLayer, setPolarLayer] = useState<'albedo' | 'relief'>('relief');

  const polarSites = useMemo(
    () => MISSIONS.filter((m) => m.lat <= -57).sort((a, b) => a.lat - b.lat),
    [],
  );

  const focusProduct = (prod: SouthPoleProduct) => {
    setActiveProduct(prod);
    moonRef.current?.focusLatLon(prod.lat, prod.lon, 1.55);
  };

  return (
    <div className="space-y-6" data-testid="south-pole-view">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-[#0D1626] border border-[#1C2B42] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#1C2B42]">
            <div>
              <h2 className="text-sm font-semibold text-[#EEF3F9]">Lunar South Pole 3D View</h2>
              <p className="text-xs text-[#8A9BB2]">
                Cyan reference ring marks -80° S · Shackleton, de Gerlache, Malapert &amp; Mons Mouton
              </p>
            </div>
            <button
              type="button"
              onClick={() => moonRef.current?.setPreset('southpole')}
              className="px-3 py-1.5 text-xs font-medium bg-[#121F32] text-[#EEF3F9] border border-[#1C2B42]"
            >
              Center South Pole
            </button>
          </div>
          <MoonViewport
            ref={moonRef}
            mode="southpole"
            missions={MISSIONS}
            selectedSite={selectedSite}
            layers={{ markers: true, grid: true, labels: true, polarRing: true, wireframe: false, orbiters: true }}
            showSatellite
            reducedMotion={reducedMotion}
            onSelectSite={(s) => onSelectSite(s, true)}
            className="h-[400px] w-full"
          />
        </section>

        <section className="xl:col-span-5 bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#EEF3F9]">Polar Stereographic Context</h2>
              <p className="text-[11px] text-[#8A9BB2]">72° S to 90° S · Derived from global SVS mosaic</p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#080F1C] border border-[#1C2B42]">
              <button
                type="button"
                onClick={() => setPolarLayer('relief')}
                className={`px-2.5 py-1 text-xs font-medium ${
                  polarLayer === 'relief' ? 'bg-[#00D9FF] text-[#05070D]' : 'text-[#8A9BB2]'
                }`}
              >
                Relief
              </button>
              <button
                type="button"
                onClick={() => setPolarLayer('albedo')}
                className={`px-2.5 py-1 text-xs font-medium ${
                  polarLayer === 'albedo' ? 'bg-[#00D9FF] text-[#05070D]' : 'text-[#8A9BB2]'
                }`}
              >
                Albedo
              </button>
            </div>
          </div>

          <PolarProjectionCanvas
            layer={polarLayer}
            activeProduct={activeProduct}
            polarSites={polarSites}
          />

          <p className="text-[11px] text-[#8A9BB2] leading-relaxed">
            Gold/cyan circles mark the 5 NASA PGDA reference regions; green/violet squares mark
            missions south of 72° S. Regional context only — never a live sunlight forecast or 5 m terrain slope.
          </p>
        </section>
      </div>

      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#EEF3F9]">
            Preserved NASA PGDA South-Pole Reference Products
          </h2>
          <p className="text-xs text-[#8A9BB2] mt-0.5">
            Select a product to focus the 3D globe and inspect documented archive deliverables.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#080F1C] border-y border-[#1C2B42] text-[#8A9BB2]">
                <th className="py-2.5 px-4">NASA Site ID / Region</th>
                <th className="py-2.5 px-4">Approx. Center</th>
                <th className="py-2.5 px-4">Published Products</th>
                <th className="py-2.5 px-4">Resolution</th>
                <th className="py-2.5 px-4 text-right">Archive</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2B42]">
              {SOUTH_POLE_PRODUCTS.map((prod) => {
                const active = prod.id === activeProduct.id;
                return (
                  <tr key={prod.id} className={active ? 'bg-[#121F32]' : 'hover:bg-[#080F1C]/60'}>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => focusProduct(prod)}
                        className="font-semibold text-[#EEF3F9] hover:text-[#00D9FF] text-left"
                      >
                        {prod.title}
                      </button>
                      <p className="text-[11px] text-[#8A9BB2] mt-0.5 max-w-md">{prod.summary}</p>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#8BE8FF] whitespace-nowrap">
                      {formatCoord(prod.lat, prod.lon, 2)}
                    </td>
                    <td className="py-3 px-4 text-[#C7D1DE]">{prod.products}</td>
                    <td className="py-3 px-4 font-mono text-[#C7D1DE] whitespace-nowrap">
                      {prod.resolution}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <a
                        href={prod.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00D9FF] hover:text-[#8BE8FF]"
                      >
                        <span>{prod.reference}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-[#0D1626] border border-[#1C2B42] p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#EEF3F9]">
          Southern High-Latitude Records ({polarSites.length} south of 57° S)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {polarSites.map((site) => (
            <button
              key={site.id}
              type="button"
              onClick={() => onSelectSite(site, true)}
              className="text-left p-3.5 bg-[#080F1C] border border-[#1C2B42] hover:border-[#2A3F5F] space-y-1"
            >
              <StatusLabel status={site.status} compact />
              <p className="text-sm font-medium text-[#EEF3F9] truncate">{site.name}</p>
              <p className="text-xs font-mono tabular-nums text-[#8BE8FF]">
                {formatCoord(site.lat, site.lon)}
              </p>
              <p className="text-[11px] text-[#8A9BB2] truncate">{site.region}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
