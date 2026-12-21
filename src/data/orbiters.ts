import type {
  HistoricLunarOrbiter,
  LunarConditionMetric,
  RealLunarOrbiter,
} from '../types/lunar';

/**
 * Real-life active / extended lunar orbiting spacecraft with published nominal orbit parameters.
 * NOTE: Visual orbital positions & speeds are illustrative propagated paths — NOT live DSN telemetry.
 */
export const REAL_LUNAR_ORBITERS: RealLunarOrbiter[] = [
  {
    id: 'lro',
    name: 'Lunar Reconnaissance Orbiter (LRO)',
    shortName: 'LRO',
    agency: 'NASA',
    country: 'USA',
    status: 'Active',
    launchDate: '2009-06-18',
    lunarArrival: '2009-06-23',
    color: '#00D9FF',
    hex: 0x00d9ff,
    orbitType: 'circular',
    altitudeLabel: '~50 km polar (nominal)',
    semiMajorAxisScale: 1.24,
    eccentricity: 0.03,
    inclinationDeg: 89.2,
    ascendingNodeDeg: 20,
    argPeriapsisDeg: 0,
    initialPhaseRad: 0.35,
    angularSpeed: 0.34,
    periodLabel: '~113 min',
    purpose: 'High-resolution surface mapping, laser altimetry, thermal radiometry, and south-pole lighting studies.',
    instruments: ['LROC (NAC/WAC)', 'LOLA', 'Diviner', 'CRaTER', 'LAMP', 'LEND', 'Mini-RF'],
    modelScale: 0.075,
    shapeVariant: 'lro',
    keyFact: 'Operating continuously since 2009 — photographed Apollo hardware and built the foundational global lunar atlas.',
    referenceUrl: 'https://science.nasa.gov/mission/lro/',
  },
  {
    id: 'chandrayaan-2',
    name: 'Chandrayaan-2 Orbiter',
    shortName: 'Chandrayaan-2',
    agency: 'ISRO',
    country: 'India',
    status: 'Active',
    launchDate: '2019-07-22',
    lunarArrival: '2019-08-20',
    color: '#34D399',
    hex: 0x34d399,
    orbitType: 'circular',
    altitudeLabel: '~100 km polar',
    semiMajorAxisScale: 1.32,
    eccentricity: 0.02,
    inclinationDeg: 88.0,
    ascendingNodeDeg: 82,
    argPeriapsisDeg: 35,
    initialPhaseRad: 1.9,
    angularSpeed: 0.28,
    periodLabel: '~118 min',
    purpose: 'Global high-resolution imaging, polar radar ice detection, X-ray mineral mapping, and exosphere study.',
    instruments: ['OHRC', 'TMC-2', 'DFSAR', 'IIRS', 'CLASS', 'CHACE-2'],
    modelScale: 0.072,
    shapeVariant: 'orbiter',
    keyFact: 'Continues delivering ultra-sharp 0.25 m OHRC images and supported Chandrayaan-3 landing-site validation.',
    referenceUrl: 'https://www.isro.gov.in/Chandrayaan2_Orbiter.html',
  },
  {
    id: 'danuri',
    name: 'Danuri (KPLO)',
    shortName: 'Danuri',
    agency: 'KARI / NASA',
    country: 'South Korea',
    status: 'Active',
    launchDate: '2022-08-05',
    lunarArrival: '2022-12-17',
    color: '#60A5FA',
    hex: 0x60a5fa,
    orbitType: 'circular',
    altitudeLabel: '~100 km polar',
    semiMajorAxisScale: 1.38,
    eccentricity: 0.015,
    inclinationDeg: 89.8,
    ascendingNodeDeg: 145,
    argPeriapsisDeg: 15,
    initialPhaseRad: 3.45,
    angularSpeed: 0.25,
    periodLabel: '~118 min',
    purpose: 'Korea’s first lunar orbiter carrying polarimetric cameras, magnetometers, gamma-ray spectrometer, and NASA ShadowCam.',
    instruments: ['LUTI', 'PolCam', 'KMAG', 'KGRS', 'ShadowCam', 'DTNPL'],
    modelScale: 0.07,
    shapeVariant: 'orbiter',
    keyFact: 'ShadowCam is ~200× more light-sensitive than LROC NAC, peering inside permanently shadowed polar craters.',
    referenceUrl: 'https://science.nasa.gov/mission/kplo-danuri/',
  },
  {
    id: 'queqiao-2',
    name: 'Queqiao-2 Relay Orbiter',
    shortName: 'Queqiao-2',
    agency: 'CNSA',
    country: 'China',
    status: 'Active',
    launchDate: '2024-03-20',
    lunarArrival: '2024-03-25',
    color: '#E5B85C',
    hex: 0xe5b85c,
    orbitType: 'elliptical',
    altitudeLabel: '300 × 16,000 km frozen (illustrative)',
    semiMajorAxisScale: 1.68,
    eccentricity: 0.28,
    inclinationDeg: 78.0,
    ascendingNodeDeg: 215,
    argPeriapsisDeg: -95,
    initialPhaseRad: 0.95,
    angularSpeed: 0.16,
    periodLabel: '~24 h (frozen)',
    purpose: 'Dedicated radio relay linking lunar far-side and south-polar surface missions (including Chang’e 6) with Earth.',
    instruments: ['4.2 m Parabolic Relay Dish', 'X/Ka/S-band Transponders', 'EUV Camera', 'Array Neutral Atom Imager'],
    modelScale: 0.082,
    shapeVariant: 'relay',
    keyFact: 'Its frozen elliptical orbit lingers high over the lunar south pole for long uninterrupted Earth relay windows.',
    referenceUrl: 'https://www.nasa.gov/',
  },
  {
    id: 'capstone',
    name: 'CAPSTONE CubeSat',
    shortName: 'CAPSTONE',
    agency: 'NASA / Advanced Space',
    country: 'USA',
    status: 'Extended',
    launchDate: '2022-06-28',
    lunarArrival: '2022-11-14',
    color: '#C084FC',
    hex: 0xc084fc,
    orbitType: 'nrho',
    altitudeLabel: 'NRHO ~1,600–70,000 km (scaled)',
    semiMajorAxisScale: 1.88,
    eccentricity: 0.36,
    inclinationDeg: 86.0,
    ascendingNodeDeg: 295,
    argPeriapsisDeg: 90,
    initialPhaseRad: 4.5,
    angularSpeed: 0.13,
    periodLabel: '~6.5 days (NRHO)',
    purpose: 'Pathfinder testing the stability and autonomous navigation of the Gateway Near-Rectilinear Halo Orbit.',
    instruments: ['CAPS Autonomous Nav', 'Crosslink Radio', 'Star Tracker', 'Monopropellant RCS'],
    modelScale: 0.068,
    shapeVariant: 'cubesat',
    keyFact: 'A microwave-oven-sized 12U CubeSat proving the unique Gateway orbit ahead of future Artemis missions.',
    referenceUrl: 'https://science.nasa.gov/mission/capstone/',
  },
  {
    id: 'artemis-p1',
    name: 'ARTEMIS P1 (THEMIS-B)',
    shortName: 'ARTEMIS P1',
    agency: 'NASA',
    country: 'USA',
    status: 'Extended',
    launchDate: '2007-02-17',
    lunarArrival: '2011-06-27',
    color: '#F472B6',
    hex: 0xf472b6,
    orbitType: 'equatorial',
    altitudeLabel: 'High equatorial elliptical (scaled)',
    semiMajorAxisScale: 2.08,
    eccentricity: 0.22,
    inclinationDeg: 14.0,
    ascendingNodeDeg: 12,
    argPeriapsisDeg: 40,
    initialPhaseRad: 2.6,
    angularSpeed: 0.11,
    periodLabel: '~27 h',
    purpose: 'Repurposed Earth magnetosphere probe studying how the solar wind interacts with the unmagnetized Moon.',
    instruments: ['FGM Fluxgate Magnetometer', 'ESA Plasma Analyzer', 'EFI Electric Field Sensor', 'SST'],
    modelScale: 0.072,
    shapeVariant: 'probe',
    keyFact: 'Twin ARTEMIS spacecraft (P1 & P2) were the first missions to enter Earth–Moon Lagrange orbits before lunar capture.',
    referenceUrl: 'https://science.nasa.gov/mission/artemis-themis/',
  },
];

export const HISTORIC_LUNAR_ORBITERS: HistoricLunarOrbiter[] = [
  {
    name: 'Lunar Orbiter 1–5',
    agency: 'NASA',
    years: '1966–1967',
    orbitType: 'Polar & equatorial',
    highlight: 'Mapped 99% of the Moon to select Apollo landing sites and captured the first Earthrise photograph.',
  },
  {
    name: 'Lunar Prospector',
    agency: 'NASA',
    years: '1998–1999',
    orbitType: '100 km polar',
    highlight: 'Detected strong hydrogen signatures at both lunar poles, pointing to permanently shadowed ice deposits.',
  },
  {
    name: 'SELENE (Kaguya)',
    agency: 'JAXA',
    years: '2007–2009',
    orbitType: '100 km polar',
    highlight: 'Produced high-definition global topography and gravity maps alongside two relay/VLBI sub-satellites.',
  },
  {
    name: "Chang'e 1 & 2",
    agency: 'CNSA',
    years: '2007–2011',
    orbitType: '200 / 100 km polar',
    highlight: 'Completed 3D global maps and scouted Sinus Iridum for the Chang’e 3 lander mission.',
  },
  {
    name: 'Chandrayaan-1',
    agency: 'ISRO',
    years: '2008–2009',
    orbitType: '100 km polar',
    highlight: 'Carried NASA’s Moon Mineralogy Mapper (M3), confirming widespread water/hydroxyl molecules on the surface.',
  },
  {
    name: 'GRAIL (Ebb & Flow)',
    agency: 'NASA',
    years: '2011–2012',
    orbitType: 'Low dual-formation polar',
    highlight: 'Mapped lunar crustal thickness and mass concentrations (mascons) to unprecedented precision.',
  },
  {
    name: 'LADEE',
    agency: 'NASA',
    years: '2013–2014',
    orbitType: 'Low retrograde equatorial',
    highlight: 'Characterized the tenuous lunar exosphere and levitated dust environment before impact.',
  },
];

export const LUNAR_CONDITIONS: LunarConditionMetric[] = [
  {
    id: 'radius',
    label: 'Mean Radius',
    value: '1,737.4 km',
    detail: 'About 27% of Earth’s diameter; slightly flattened at the poles.',
    category: 'Physical',
  },
  {
    id: 'gravity',
    label: 'Surface Gravity',
    value: '1.62 m/s²',
    detail: '16.5% of Earth gravity — escape velocity is 2.38 km/s.',
    category: 'Physical',
  },
  {
    id: 'temp',
    label: 'Temperature Swing',
    value: '-173°C to +127°C',
    detail: 'Drops below -230°C inside permanently shadowed polar craters.',
    category: 'Thermal',
  },
  {
    id: 'atmosphere',
    label: 'Surface Pressure',
    value: '~3 × 10⁻¹⁵ bar',
    detail: 'Ultra-high vacuum exosphere containing trace helium, argon, and neon.',
    category: 'Surface',
  },
  {
    id: 'distance',
    label: 'Earth Distance',
    value: '384,400 km',
    detail: 'Average center-to-center distance (ranges 356,500–406,700 km).',
    category: 'Orbital',
  },
  {
    id: 'day',
    label: 'Synodic Lunar Day',
    value: '29.5 Earth days',
    detail: '~14.8 days of intense sunlight followed by ~14.8 days of lunar night.',
    category: 'Orbital',
  },
  {
    id: 'tilt',
    label: 'Axial Tilt',
    value: '1.54°',
    detail: 'Near-zero tilt creates grazing sunlight and permanent polar shadows.',
    category: 'Orbital',
  },
  {
    id: 'radiation',
    label: 'Radiation & Dust',
    value: 'Unshielded',
    detail: 'No global magnetic field; abrasive electrostatic regolith & solar wind.',
    category: 'Surface',
  },
];

export const PHASE_PRESETS: { id: string; label: string; angleDeg: number; note: string }[] = [
  { id: 'crescent', label: 'Waxing Crescent', angleDeg: 152, note: 'Sharp grazing shadows accentuate craters along the terminator.' },
  { id: 'quarter', label: 'First Quarter', angleDeg: 108, note: 'Half-lit disk showing stark contrast between mare basins and highlands.' },
  { id: 'gibbous', label: 'Gibbous', angleDeg: 58, note: 'Classic sunlit near-side overview ideal for landing-site inspection.' },
  { id: 'full', label: 'Full Illumination', angleDeg: 22, note: 'Direct illumination reveals ray systems and bright highland albedo.' },
  { id: 'last', label: 'Last Quarter', angleDeg: -85, note: 'Opposite-side illumination highlights western crater walls and rims.' },
];

/**
 * Computes a 3D point along a tilted Keplerian-like ellipse around the Moon (radius = 1.0).
 * Pure math helper used by both Three.js orbit paths and unit tests.
 */
export function sampleOrbiterPosition(
  orbiter: Pick<
    RealLunarOrbiter,
    'semiMajorAxisScale' | 'eccentricity' | 'inclinationDeg' | 'ascendingNodeDeg' | 'argPeriapsisDeg'
  >,
  meanAnomalyRad: number,
): { x: number; y: number; z: number } {
  const a = orbiter.semiMajorAxisScale;
  const e = orbiter.eccentricity;
  // First-order eccentric ellipse approximation centered at Moon focus
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(meanAnomalyRad));
  const xOrb = r * Math.cos(meanAnomalyRad);
  const zOrb = r * Math.sin(meanAnomalyRad);

  const deg = Math.PI / 180;
  const w = orbiter.argPeriapsisDeg * deg;
  const inc = orbiter.inclinationDeg * deg;
  const raan = orbiter.ascendingNodeDeg * deg;

  // Rotate by argument of periapsis (around Y)
  const cw = Math.cos(w);
  const sw = Math.sin(w);
  const x1 = xOrb * cw - zOrb * sw;
  const z1 = xOrb * sw + zOrb * cw;

  // Tilt by inclination (around X)
  const ci = Math.cos(inc);
  const si = Math.sin(inc);
  const x2 = x1;
  const y2 = -z1 * si;
  const z2 = z1 * ci;

  // Rotate by longitude of ascending node (around Y)
  const co = Math.cos(raan);
  const so = Math.sin(raan);
  return {
    x: x2 * co - z2 * so,
    y: y2,
    z: x2 * so + z2 * co,
  };
}
