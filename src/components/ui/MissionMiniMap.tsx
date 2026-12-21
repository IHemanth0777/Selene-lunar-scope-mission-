import type { MissionSite } from '../../types/lunar';
import { STATUS_META } from '../../data/missions';
import { normalizeEastLongitude } from '../../utils/lunarMath';

interface MissionMiniMapProps {
  site: MissionSite;
  nearby?: MissionSite[];
}

export function MissionMiniMap({ site, nearby = [] }: MissionMiniMapProps) {
  const toXY = (lat: number, lon: number) => {
    const nLon = normalizeEastLongitude(lon);
    return {
      x: ((nLon + 180) / 360) * 100,
      y: ((90 - lat) / 180) * 100,
    };
  };

  const p = toXY(site.lat, site.lon);
  const color = STATUS_META[site.status].color;

  return (
    <div className="relative w-full aspect-[2/1] border border-[#1C2B42] overflow-hidden bg-[#05070D]">
      <img
        src="/nasa/lroc_color_2k.jpg"
        alt={`Equirectangular NASA LROC map highlighting ${site.name}`}
        className="w-full h-full object-cover opacity-85"
      />
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(0,217,255,0.28)" strokeWidth="0.4" />
        <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(0,217,255,0.28)" strokeWidth="0.4" />
        {nearby.map((n) => {
          const np = toXY(n.lat, n.lon);
          return (
            <circle
              key={n.id}
              cx={np.x}
              cy={np.y}
              r="1.1"
              fill={STATUS_META[n.status].color}
              opacity="0.7"
            />
          );
        })}
        <circle cx={p.x} cy={p.y} r="3.4" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
        <circle cx={p.x} cy={p.y} r="1.8" fill={color} />
      </svg>
    </div>
  );
}
