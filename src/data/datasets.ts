import type { SatelliteComponentSpec, SouthPoleProduct } from '../types/lunar';

export const SOUTH_POLE_PRODUCTS: SouthPoleProduct[] = [
  {
    id: 'site-01',
    title: 'Site 01 · Connecting Ridge (Shackleton–de Gerlache)',
    lat: -89.45,
    lon: -135.0,
    products: 'LOLA 5 m/px DEM, slope, roughness, average illumination',
    resolution: '5 m/pixel (PGDA)',
    summary: 'High-illumination narrow ridge connecting Shackleton and de Gerlache crater rims.',
    reference: 'PGDA #78',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
  {
    id: 'site-04',
    title: 'Site 04 · de Gerlache Rim',
    lat: -88.7,
    lon: -88.5,
    products: 'LOLA DEM, permanently shadowed region (PSR) proximity, horizon masks',
    resolution: '5 m/pixel (PGDA)',
    summary: 'Elevated rim bordering deep permanently shadowed craters with near-pole solar access.',
    reference: 'PGDA #78',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
  {
    id: 'site-07',
    title: 'Site 07 · Shackleton Crater Rim',
    lat: -89.67,
    lon: 129.78,
    products: 'LOLA DEM, PSR interior illumination & thermal boundary context',
    resolution: '5 m/pixel (PGDA)',
    summary: 'Prominent rim directly overlooking the 21 km Shackleton crater permanently shadowed floor.',
    reference: 'PGDA #78',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
  {
    id: 'site-11',
    title: 'Site 11 · Malapert Massif',
    lat: -86.04,
    lon: 2.7,
    products: 'LOLA regional DEM, Earth line-of-sight & slope screening products',
    resolution: '5 m/pixel (PGDA)',
    summary: 'Elevated highland massif providing favorable direct-to-Earth visibility geometry.',
    reference: 'PGDA #78',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
  {
    id: 'site-23',
    title: 'Site 23 · Mons Mouton (Leibnitz Beta)',
    lat: -84.6,
    lon: 31.0,
    products: 'LOLA high-latitude DEM, illumination maps, landing ellipse context',
    resolution: '5 m/pixel (PGDA)',
    summary: 'Broad flat-topped plateau near IM-2 Athena and Artemis candidate exploration regions.',
    reference: 'PGDA #78',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
];

export interface NasaDatasetRecord {
  id: string;
  title: string;
  category: 'Imagery' | 'Topography' | 'Ephemeris' | 'Polar Terrain' | 'Portals';
  source: string;
  format: string;
  resolution: string;
  caveat: string;
  url: string;
  probeId?: string;
}

export const NASA_DATASETS: NasaDatasetRecord[] = [
  {
    id: 'lroc-color',
    title: 'LROC Global Color Mosaic (SVS 4720)',
    category: 'Imagery',
    source: 'NASA / GSFC / ASU',
    format: 'JPEG (equirectangular)',
    resolution: '~2.7 km/px bundled global preview',
    caveat: 'Global visual reference only — not for meter-scale boulder or hazard detection.',
    url: 'https://svs.gsfc.nasa.gov/4720',
    probeId: 'lroc-mosaic',
  },
  {
    id: 'lola-ldem',
    title: 'LOLA-Derived Global Relief Reference (8-bit)',
    category: 'Topography',
    source: 'NASA / GSFC LOLA Science Team',
    format: '8-bit grayscale JPEG',
    resolution: '~10 km/px global visual relief',
    caveat: 'Provides visual shading and subtle global relief only; never use for local slope calculations.',
    url: 'https://svs.gsfc.nasa.gov/4720',
    probeId: 'lola-dem',
  },
  {
    id: 'pgda-polar',
    title: 'PGDA South Pole 5 m Digital Elevation Models',
    category: 'Polar Terrain',
    source: 'NASA Planetary Geodesy Data Archive',
    format: 'GeoTIFF / PDS',
    resolution: '5 m/pixel (selected south-pole sites)',
    caveat: 'External archive product required before asserting PASS/FAIL slope compliance.',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
    probeId: 'pgda-south-pole',
  },
  {
    id: 'horizons-api',
    title: 'JPL Horizons DE441 Ephemeris API',
    category: 'Ephemeris',
    source: 'NASA / Jet Propulsion Laboratory',
    format: 'JSON / CSV observer table',
    resolution: 'Live apparent Sun & Earth az/el (ideal horizon)',
    caveat: 'Does not include local crater-rim horizon masking.',
    url: 'https://ssd.jpl.nasa.gov/horizons/',
    probeId: 'jpl-horizons',
  },
  {
    id: 'lroc-quickmap',
    title: 'LROC QuickMap Interactive GIS',
    category: 'Portals',
    source: 'Arizona State University / NASA',
    format: 'Web GIS tile viewer',
    resolution: 'Up to ~0.5 m/px NAC strips',
    caveat: 'External reference tool for detailed regional crater inspection.',
    url: 'https://quickmap.lroc.asu.edu/',
    probeId: 'lroc-quickmap',
  },
];

export const READINESS_CHECKLIST = [
  { id: 'dem', label: 'Load local high-resolution DEM (<= 5 m/px) for slope screening' },
  { id: 'horizon', label: 'Apply terrain-masked horizon profile to Sun/Earth visibility' },
  { id: 'ephem', label: 'Confirm JPL Horizons DE441 Sun and Earth elevation window' },
  { id: 'boulder', label: 'Verify NAC imagery boulder & crater hazard clearance' },
  { id: 'comm', label: 'Confirm direct-to-Earth link or relay orbiter availability (e.g., Queqiao-2)' },
  { id: 'thermal', label: 'Validate thermal margin for lunar day/night survival cycle' },
  { id: 'coord', label: 'Cross-check published ME coordinate frame and ellipse uncertainty' },
  { id: 'attr', label: 'Document dataset provenance and simulation caveats' },
];

export const SATELLITE_INFO = {
  name: 'SELENE-ORB-1',
  classification: 'Demonstration Lunar Reconnaissance Orbiter Model',
  statusLabel: 'Simulated demonstration — not live spacecraft telemetry',
  purpose:
    'Interactive 11-part educational spacecraft model illustrating how a polar lunar orbiter maintains power, thermal control, Earth communications, navigation, and nadir remote-sensing instruments.',
  nominalOrbit: {
    altitudeKm: 100,
    inclinationDeg: 89,
    periodMin: 118,
  },
};

export const SATELLITE_COMPONENTS: SatelliteComponentSpec[] = [
  {
    id: 'bus',
    name: 'Primary Spacecraft Bus',
    subsystem: 'Structure & Thermal',
    function: 'Houses avionics, power distribution, battery banks, and flight computers.',
    purpose: 'Maintains structural integrity and thermal stability through extreme sunlight/eclipse swings.',
    principle: 'Multi-layer insulation (MLI) blankets reflect solar radiation while radiators reject internal waste heat.',
    relationship: 'Central load-bearing chassis mounting all solar wings, antennas, propulsion, and sensors.',
  },
  {
    id: 'solar_port',
    name: 'Solar Array Wing (Port)',
    subsystem: 'Electrical Power',
    function: 'Converts sunlight into electrical power for science payloads and spacecraft subsystems.',
    purpose: 'Sustains continuous mission operations during sunlit orbital arcs and recharges batteries for eclipse.',
    principle: 'Triple-junction photovoltaic cells mounted on deployable composite honeycomb panels.',
    relationship: 'Connects via gimballed rotary drive to the port face of the bus to track the Sun.',
  },
  {
    id: 'solar_starboard',
    name: 'Solar Array Wing (Starboard)',
    subsystem: 'Electrical Power',
    function: 'Provides redundant primary electrical generation balanced across the spacecraft axis.',
    purpose: 'Ensures power margin during high-rate Ka/X-band downlink passes.',
    principle: 'Dual-wing symmetry minimizes solar-radiation torque and supports stable attitude control.',
    relationship: 'Mirrors the port wing on the starboard rotary drive.',
  },
  {
    id: 'hga_dish',
    name: 'High-Gain Antenna (HGA)',
    subsystem: 'Telecommunications',
    function: 'Transmits high-volume imagery and altimetry data back to Earth ground stations.',
    purpose: 'Maintains reliable X-band and Ka-band links across ~384,400 km lunar distance.',
    principle: 'Parabolic reflector focuses microwave energy into a narrow directional beam pointed at Earth.',
    relationship: 'Mounted on a two-axis gimballed boom atop the zenith deck to track Earth independently of nadir sensors.',
  },
  {
    id: 'nac_camera',
    name: 'Narrow-Angle Camera (NAC)',
    subsystem: 'Optical Payload',
    function: 'Captures high-resolution grayscale surface strips for hazard and landing-site mapping.',
    purpose: 'Resolves meter-scale craters, boulders, and historical hardware on the lunar surface.',
    principle: 'Push-broom line-scan detector images the terrain as the spacecraft orbits overhead.',
    relationship: 'Fixed rigidly to the nadir deck looking straight toward the Moon center.',
  },
  {
    id: 'lola_altimeter',
    name: 'Laser Altimeter (LOLA-Class)',
    subsystem: 'Topography Payload',
    function: 'Measures precise distance to the lunar surface for global elevation models.',
    purpose: 'Maps crater depths, polar ridge elevations, and slopes needed for safe landings.',
    principle: 'Splits a pulsed laser into multiple spots and times each photon return from the surface.',
    relationship: 'Co-aligned with the optical camera on the nadir instrument deck.',
  },
  {
    id: 'radar_sar',
    name: 'Synthetic Aperture Radar (SAR)',
    subsystem: 'Subsurface & Polar Payload',
    function: 'Probes permanently shadowed polar craters and shallow subsurface regolith.',
    purpose: 'Identifies surface roughness and potential water-ice signatures in complete darkness.',
    principle: 'Active microwave pulses illuminate the Moon without needing sunlight.',
    relationship: 'Mounted on the aft/nadir side panel with unobstructed slant-range view.',
  },
  {
    id: 'star_trackers',
    name: 'Optical Star Trackers',
    subsystem: 'Attitude Determination',
    function: 'Determines precise 3-axis spacecraft orientation relative to fixed star catalogs.',
    purpose: 'Enables accurate geolocation of mapped craters and precise antenna pointing.',
    principle: 'Wide-field baffles shield sensitive imaging arrays that match star patterns in real time.',
    relationship: 'Angled away from Sun and Moon glare on the upper bus shoulder.',
  },
  {
    id: 'radiator',
    name: 'Thermal Radiator Panel',
    subsystem: 'Thermal Control',
    function: 'Emits excess electronic heat into deep space.',
    purpose: 'Prevents flight electronics and batteries from overheating over the sunlit lunar equator.',
    principle: 'High-emissivity silvered coating radiates infrared energy perpendicular to the Sun vector.',
    relationship: 'Integrated onto the anti-sunward side face of the spacecraft bus.',
  },
  {
    id: 'propulsion',
    name: 'Main Engine & Thruster Quad',
    subsystem: 'Propulsion & Orbit Control',
    function: 'Performs lunar orbit insertion, station-keeping, and momentum desaturation.',
    purpose: 'Counteracts non-uniform lunar gravity (mascons) that steadily distort low orbits.',
    principle: 'Bell nozzle accelerates hypergolic or green propellant exhaust opposite the burn direction.',
    relationship: 'Mounted at the aft structural adapter ring beneath the propellant tanks.',
  },
  {
    id: 'lga_omni',
    name: 'Omni Low-Gain Antenna',
    subsystem: 'Backup Communications',
    function: 'Provides wide-beam command reception and beacon telemetry in any attitude.',
    purpose: 'Ensures spacecraft recovery during safe-mode events if the HGA loses Earth lock.',
    principle: 'Broad radiation pattern trades data rate for near-hemispherical sky coverage.',
    relationship: 'Mounted on a short mast clear of the solar wings and HGA boom.',
  },
];
