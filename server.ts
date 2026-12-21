import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { parseHorizonsResponse, validateHorizonsParams } from './src/utils/horizonsParser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const NASA_ALLOWLIST: { id: string; label: string; url: string }[] = [
  {
    id: 'lroc-mosaic',
    label: 'NASA SVS LROC Global Mosaic',
    url: 'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg',
  },
  {
    id: 'lola-dem',
    label: 'NASA SVS LOLA-Derived Relief',
    url: 'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/ldem_3_8bit.jpg',
  },
  {
    id: 'pgda-south-pole',
    label: 'NASA PGDA Lunar South Pole Archive',
    url: 'https://pgda.gsfc.nasa.gov/products/78',
  },
  {
    id: 'jpl-horizons',
    label: 'NASA / JPL Horizons API',
    url: 'https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%2710%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27NO%27',
  },
  {
    id: 'lroc-quickmap',
    label: 'ASU / NASA LROC QuickMap',
    url: 'https://quickmap.lroc.asu.edu/',
  },
];

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'selene-lunar-scope', timestamp: new Date().toISOString() });
  });

  app.get('/api/horizons', async (req, res) => {
    const validation = validateHorizonsParams({
      target: String(req.query.target ?? ''),
      lat: String(req.query.lat ?? ''),
      lon: String(req.query.lon ?? ''),
      alt: String(req.query.alt ?? '0'),
      date: String(req.query.date ?? ''),
      step: String(req.query.step ?? '2h'),
    });

    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { target, lat, lon, alt, date, step } = validation.params;
    const stopDate = new Date(`${date}T00:00:00Z`);
    stopDate.setUTCDate(stopDate.getUTCDate() + 1);
    const stopIso = stopDate.toISOString().slice(0, 10);

    const url = new URL('https://ssd.jpl.nasa.gov/api/horizons.api');
    url.searchParams.set('format', 'json');
    url.searchParams.set('COMMAND', `'${target}'`);
    url.searchParams.set('OBJ_DATA', "'NO'");
    url.searchParams.set('MAKE_EPHEM', "'YES'");
    url.searchParams.set('EPHEM_TYPE', "'OBSERVER'");
    url.searchParams.set('CENTER', "'coord@301'");
    url.searchParams.set('COORD_TYPE', "'GEODETIC'");
    url.searchParams.set('SITE_COORD', `'${lon.toFixed(4)},${lat.toFixed(4)},${alt.toFixed(3)}'`);
    url.searchParams.set('START_TIME', `'${date} 00:00'`);
    url.searchParams.set('STOP_TIME', `'${stopIso} 00:00'`);
    url.searchParams.set('STEP_SIZE', `'${step}'`);
    url.searchParams.set('QUANTITIES', "'4'");
    url.searchParams.set('CSV_FORMAT', "'YES'");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const upstream = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': 'SELENE-LUNAR-SCOPE/1.0' },
      });
      if (!upstream.ok) {
        res.status(502).json({ error: `JPL Horizons returned HTTP ${upstream.status}.` });
        return;
      }
      const data = (await upstream.json()) as { result?: string; error?: string };
      if (!data.result) {
        res.status(502).json({ error: data.error || 'JPL Horizons response missing result text.' });
        return;
      }
      const samples = parseHorizonsResponse(data.result);
      res.json({
        target,
        lat,
        lon,
        alt,
        date,
        step,
        samples,
        source: 'NASA/JPL Horizons (DE441)',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error reaching JPL Horizons.';
      res.status(502).json({ error: msg });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/nasa-status', async (_req, res) => {
    const results = await Promise.all(
      NASA_ALLOWLIST.map(async (item) => {
        const start = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
          const response = await fetch(item.url, {
            method: 'HEAD',
            signal: controller.signal,
          });
          let status = response.status;
          let ok = response.ok;
          if (status === 405 || status === 403) {
            const fallback = await fetch(item.url, {
              method: 'GET',
              signal: controller.signal,
            });
            status = fallback.status;
            ok = fallback.ok;
            fallback.body?.cancel().catch(() => {});
          }
          return {
            id: item.id,
            label: item.label,
            url: item.url,
            ok,
            status,
            latencyMs: Date.now() - start,
            checkedAtIso: new Date().toISOString(),
          };
        } catch (err) {
          return {
            id: item.id,
            label: item.label,
            url: item.url,
            ok: false,
            status: 0,
            latencyMs: Date.now() - start,
            checkedAtIso: new Date().toISOString(),
            error: err instanceof Error ? err.message : 'Request failed',
          };
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    res.json({ results });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SELENE × LUNAR-SCOPE server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
