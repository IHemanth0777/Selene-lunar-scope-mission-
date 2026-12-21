import type { MissionSite, MissionStatus } from '../types/lunar';

type RawRow = [string, number, number, string, string, MissionStatus, string];

/**
 * Authoritative 47 coordinate records preserved verbatim from the SELENE × LUNAR-SCOPE reference site.
 * Coordinate convention: selenographic ME latitude (-90..+90°N), east-positive longitude (-180..+180°E).
 */
export const SITE_ROWS: RawRow[] = [
  ['Luna 9', 7.08, -64.37, 'USSR Luna · soft landing', '1966-02-03', 'Soft landing', 'First spacecraft to achieve a successful soft landing on the Moon.'],
  ['Surveyor 1', -2.4745, -43.3398, 'NASA Surveyor · soft landing', '1966-06-02', 'Soft landing', 'First successful US soft landing; engineering and surface imagery mission.'],
  ['Luna 13', 18.87, -62.05, 'USSR Luna · soft landing', '1966-12-24', 'Soft landing', 'Robotic soft lander in Oceanus Procellarum.'],
  ['Surveyor 3', -3.0162, -23.418, 'NASA Surveyor · soft landing', '1967-04-20', 'Soft landing', 'Robotic lander later visited by Apollo 12 astronauts.'],
  ['Surveyor 5', 1.4551, 23.1942, 'NASA Surveyor · soft landing', '1967-09-11', 'Soft landing', 'Robotic soft landing in Mare Tranquillitatis.'],
  ['Surveyor 6', 0.4743, -1.4275, 'NASA Surveyor · soft landing', '1967-11-10', 'Soft landing', 'Robotic soft landing in Sinus Medii.'],
  ['Surveyor 7', -40.9811, -11.5127, 'NASA Surveyor · soft landing', '1968-01-10', 'Soft landing', 'Robotic soft landing near Tycho crater.'],
  ['Apollo 11 · Tranquility Base', 0.6742, 23.4731, 'NASA Apollo · crewed landing', '1969-07-20', 'Crewed landing', 'First human landing on the Moon.'],
  ['Apollo 12', -3.0128, -23.4219, 'NASA Apollo · crewed landing', '1969-11-19', 'Crewed landing', 'Second crewed lunar landing; Oceanus Procellarum.'],
  ['Luna 16', -0.5137, 56.3638, 'USSR Luna · sample return', '1970-09-20', 'Soft landing', 'Robotic sample-return mission at Mare Fecunditatis.'],
  ['Lunokhod 1 · final position', 38.3152, -35.008, 'USSR rover · final parked position', '1970-11-17', 'Rover position', 'Final parked position of the first successful lunar rover.'],
  ['Luna 17', 38.2376, -35.0016, 'USSR Luna · rover delivery', '1970-11-17', 'Soft landing', 'Delivered Lunokhod 1 to Mare Imbrium.'],
  ['Apollo 14', -3.6459, -17.4719, 'NASA Apollo · crewed landing', '1971-02-05', 'Crewed landing', 'Crewed landing near Fra Mauro.'],
  ['Apollo 15 · Lunar Roving Vehicle', 26.1317, 3.638, 'NASA rover · final parked position', '1971-07-30', 'Rover position', 'Final parked position of the Apollo 15 Lunar Roving Vehicle.'],
  ['Apollo 15', 26.1324, 3.6333, 'NASA Apollo · crewed landing', '1971-07-30', 'Crewed landing', 'Hadley-Apennine landing region.'],
  ['Luna 20', 3.7863, 56.6242, 'USSR Luna · sample return', '1972-02-21', 'Soft landing', 'Robotic sample-return mission in the lunar highlands.'],
  ['Apollo 16 · Lunar Roving Vehicle', -8.9729, 15.5037, 'NASA rover · final parked position', '1972-04-21', 'Rover position', 'Final parked position of the Apollo 16 Lunar Roving Vehicle.'],
  ['Apollo 16', -8.9734, 15.5011, 'NASA Apollo · crewed landing', '1972-04-21', 'Crewed landing', 'Crewed landing in the Descartes highlands.'],
  ['Apollo 17', 20.1911, 30.7723, 'NASA Apollo · crewed landing', '1972-12-11', 'Crewed landing', 'Final Apollo crewed lunar landing, in Taurus-Littrow.'],
  ['Apollo 17 · Lunar Roving Vehicle', 20.1896, 30.7769, 'NASA rover · final parked position', '1972-12-11', 'Rover position', 'Final parked position of the Apollo 17 Lunar Roving Vehicle.'],
  ['Luna 21', 25.9994, 30.4076, 'USSR Luna · rover delivery', '1973-01-15', 'Soft landing', 'Delivered Lunokhod 2 to Le Monnier crater.'],
  ['Lunokhod 2 · final position', 25.8323, 30.9221, 'USSR rover · final parked position', '1973-01-15', 'Rover position', 'Final parked position of Lunokhod 2.'],
  ['Luna 23', 12.6667, 62.1511, 'USSR Luna · hard landing', '1974-11-06', 'Hard landing', 'Hard landing at Mare Crisium; not a successful soft landing.'],
  ['Luna 24', 12.7142, 62.2129, 'USSR Luna · sample return', '1976-08-18', 'Soft landing', 'Robotic sample-return mission at Mare Crisium.'],
  ["Chang'e 3", 44.1214, -19.5117, 'China · lander', '2013-12-14', 'Soft landing', 'Lander in Mare Imbrium; deployed Yutu rover.'],
  ["Yutu · Chang'e 3 rover", 44.1208, -19.5122, 'China · rover', '2013-12-14', 'Rover position', "Rover deployed from Chang'e 3."],
  ["Chang'e 4", -45.4562, 177.5885, 'China · far-side lander', '2019-01-03', 'Soft landing', 'First successful soft landing on the lunar far side, in Von Kármán crater.'],
  ["Yutu-2 · Chang'e 4 rover", -45.4562, 177.5885, 'China · far-side rover', '2019-01-03', 'Rover position', "Rover deployed from Chang'e 4; pin marks its deployment location."],
  ['Beresheet', 32.5956, 19.3496, 'Israel · impact site', '2019-04-11', 'Crash / impact', 'Failed landing; impact location, not a successful touchdown.'],
  ["Chang'e 5", 43.0576, -51.9161, 'China · sample return', '2020-12-01', 'Soft landing', 'Robotic sample-return lander near Mons Rümker.'],
  ['HAKUTO-R Mission 1', 47.581, 44.094, 'Japan · impact site', '2023-04-25', 'Crash / impact', 'Landing attempt ended in an impact near Atlas crater.'],
  ['Luna 25', -57.865, 61.36, 'Russia · impact site', '2023-08-19', 'Crash / impact', 'Landing attempt ended in an impact near the south polar region.'],
  ['Chandrayaan-3 · Vikram', -69.3741, 32.32, 'India · lander', '2023-08-23', 'Soft landing', 'Shiv Shakti Point; ISRO publishes the prime landing region coordinates.'],
  ['Chandrayaan-3 · Pragyan rover', -69.3741, 32.32, 'India · rover', '2023-08-23', 'Rover position', 'Deployment location at Shiv Shakti Point; shown at the lander coordinate.'],
  ['SLIM', -13.316, 25.251, 'Japan · precision lander', '2024-01-19', 'Soft landing', "Japan's SLIM lander near Shioli crater; landed in an unusual inverted attitude."],
  ['IM-1 · Odysseus', -80.13, 1.44, 'USA · commercial lander', '2024-02-22', 'Soft landing', 'Commercial lunar landing near Malapert A; lander came to rest tilted.'],
  ["Chang'e 6", -41.6385, -153.9852, 'China · far-side sample return', '2024-06-01', 'Soft landing', 'Far-side sample-return landing in the southern Apollo basin.'],
  ['Blue Ghost Mission 1', 18.5623, 61.8103, 'USA · commercial lander', '2025-03-02', 'Soft landing', 'Commercial lander near Mons Latreille in Mare Crisium.'],
  ['IM-2 · Athena', -84.7906, 29.1957, 'USA · commercial lander', '2025-03-06', 'Hard landing', 'Landed on its side at Mons Mouton; classified separately from upright soft landings.'],
  ['Chandrayaan-2 · Vikram impact', -70.881, 22.784, 'India · impact site', '2019-09-07', 'Crash / impact', 'Vikram landing attempt impact/debris location.'],
  ['Chandrayaan-2 · Pragyan impact', -70.881, 22.784, 'India · rover impact location', '2019-09-07', 'Crash / impact', 'Rover was not deployed; shown at the associated impact location.'],
  ['HAKUTO-R Mission 2 · RESILIENCE', 60.4445, -4.588, 'Japan · impact site', '2025-06-05', 'Crash / impact', 'Landing attempt ended in an impact near Mare Frigoris.'],
  ['Griffin Mission One · target', -85.28, 53.27, 'Planned · target region', 'Not landed', 'Planned target', 'Published target region only; not an achieved landing.'],
  ['IM-3 · target', 7.585, -58.725, 'Planned · target region', 'Not landed', 'Planned target', 'Reiner Gamma science target; not an achieved landing.'],
  ['Blue Moon MK1 · Endurance target', -89.5, -135.2, 'Planned · target region', 'Not landed', 'Planned target', 'South-pole target region; not an achieved landing.'],
  ['Blue Ghost Mission 2 · target', -24.91, 177.34, 'Planned · target region', 'Not landed', 'Planned target', 'Nassau crater far-side target region; not an achieved landing.'],
  ['IM-4 · target', -84.6, 31.0, 'Planned · target region', 'Not landed', 'Planned target', 'Mons Mouton target region; not an achieved landing.'],
];

export const ALL_STATUSES: MissionStatus[] = [
  'Soft landing',
  'Crewed landing',
  'Rover position',
  'Hard landing',
  'Crash / impact',
  'Planned target',
];

export const STATUS_META: Record<MissionStatus, { color: string; hex: number; textClass: string }> = {
  'Soft landing': { color: '#34D399', hex: 0x34d399, textClass: 'text-emerald-400' },
  'Crewed landing': { color: '#00D9FF', hex: 0x00d9ff, textClass: 'text-[#00D9FF]' },
  'Rover position': { color: '#60A5FA', hex: 0x60a5fa, textClass: 'text-blue-400' },
  'Hard landing': { color: '#E5B85C', hex: 0xe5b85c, textClass: 'text-[#E5B85C]' },
  'Crash / impact': { color: '#F87171', hex: 0xf87171, textClass: 'text-red-400' },
  'Planned target': { color: '#C084FC', hex: 0xc084fc, textClass: 'text-purple-400' },
};

function inferAgency(type: string, name: string): string {
  if (type.startsWith('USSR') || name.startsWith('Luna ') || name.startsWith('Lunokhod')) return 'USSR';
  if (type.startsWith('Russia')) return 'Roscosmos';
  if (type.startsWith('NASA Apollo') || type.startsWith('NASA Surveyor') || type.startsWith('NASA rover')) return 'NASA';
  if (type.startsWith('China')) return 'CNSA';
  if (type.startsWith('India')) return 'ISRO';
  if (type.startsWith('Japan')) return type.includes('impact') ? 'ispace' : 'JAXA';
  if (type.startsWith('Israel')) return 'SpaceIL';
  if (name.includes('Blue Ghost')) return 'Firefly / NASA';
  if (name.includes('IM-')) return 'Intuitive Machines';
  if (name.includes('Griffin')) return 'Astrobotic';
  if (name.includes('Blue Moon')) return 'Blue Origin';
  return 'Commercial / Partner';
}

function inferRegion(name: string, lat: number, notes: string): string {
  const n = notes.toLowerCase();
  if (n.includes('tranquillitatis') || name.includes('Apollo 11')) return 'Mare Tranquillitatis';
  if (n.includes('procellarum') || name.includes('Apollo 12') || name.includes('Luna 13')) return 'Oceanus Procellarum';
  if (n.includes('imbrium') || name.includes('Chang\'e 3') || name.includes('Yutu ')) return 'Mare Imbrium';
  if (n.includes('crisium') || name.includes('Luna 23') || name.includes('Luna 24') || name.includes('Blue Ghost Mission 1')) return 'Mare Crisium';
  if (n.includes('fecunditatis')) return 'Mare Fecunditatis';
  if (n.includes('sinus medii')) return 'Sinus Medii';
  if (n.includes('tycho')) return 'Tycho Highlands';
  if (n.includes('fra mauro')) return 'Fra Mauro Formation';
  if (n.includes('hadley')) return 'Hadley–Apennine';
  if (n.includes('descartes')) return 'Descartes Highlands';
  if (n.includes('taurus-littrow')) return 'Taurus–Littrow Valley';
  if (n.includes('le monnier') || name.includes('Lunokhod 2')) return 'Le Monnier Crater';
  if (n.includes('von kármán')) return 'Von Kármán Crater (Far Side)';
  if (n.includes('mons rümker')) return 'Mons Rümker';
  if (n.includes('apollo basin')) return 'Southern Apollo Basin (Far Side)';
  if (n.includes('shioli')) return 'Shioli Crater';
  if (n.includes('malapert')) return 'Malapert A (South Pole)';
  if (n.includes('mons mouton')) return 'Mons Mouton (South Pole)';
  if (n.includes('reiner gamma')) return 'Reiner Gamma';
  if (n.includes('nassau')) return 'Nassau Crater (Far Side)';
  if (n.includes('frigoris')) return 'Mare Frigoris';
  if (n.includes('atlas')) return 'Atlas Crater';
  if (n.includes('shiv shakti')) return 'Statio Shiv Shakti';
  if (lat <= -78) return 'South Polar Highlands';
  if (lat <= -65) return 'Southern High Latitudes';
  return 'Lunar Highlands / Maria';
}

export const MISSIONS: MissionSite[] = SITE_ROWS.map((row, idx) => {
  const [name, lat, lon, type, date, status, notes] = row;
  const yearMatch = date.match(/^(\d{4})/);
  const agency = inferAgency(type, name);
  const region = inferRegion(name, lat, notes);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: `${idx + 1}-${slug}`,
    name,
    lat,
    lon,
    alt: 0,
    type,
    date,
    year: yearMatch ? Number(yearMatch[1]) : null,
    status,
    agency,
    region,
    notes,
    objective:
      status === 'Planned target'
        ? 'Published candidate landing/science target region for future surface operations.'
        : status === 'Crewed landing'
          ? 'Human lunar exploration, surface EVA traverses, geophysical stations, and sample return.'
          : status === 'Rover position'
            ? 'Mobile surface reconnaissance, imaging, and regolith measurement.'
            : 'Robotic touchdown, descent verification, imagery, or sample acquisition.',
    achievements: notes,
    references: [
      { label: 'LROC QuickMap', url: `https://quickmap.lroc.asu.edu/?extent=${lon - 2},${lat - 2},${lon + 2},${lat + 2}` },
      { label: 'NASA Moon Portal', url: 'https://science.nasa.gov/moon/' },
    ],
  };
});

export const SITES_BY_NAME: Record<string, MissionSite> = Object.fromEntries(
  MISSIONS.map((m) => [m.name, m]),
);

export const FEATURED_MISSION_NAMES = [
  'Apollo 11 · Tranquility Base',
  'Chandrayaan-3 · Vikram',
  "Chang'e 4",
  'Blue Ghost Mission 1',
];

export const EXCLUDED_MISSIONS_NOTE =
  'Note: Six earlier or unlocated attempts without a single authoritative surface coordinate (such as unconfirmed impact points) are intentionally excluded rather than guessed. All 47 records above preserve published reference coordinates verbatim.';
