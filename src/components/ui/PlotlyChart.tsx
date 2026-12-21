import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-basic-dist-min';
import type { Config, Data, Layout } from 'plotly.js';

interface PlotlyChartProps {
  data: Data[];
  layout?: Partial<Layout>;
  config?: Partial<Config>;
  className?: string;
  height?: number;
  ariaLabel: string;
}

const BASE_LAYOUT: Partial<Layout> = {
  paper_bgcolor: '#0D1626',
  plot_bgcolor: '#080F1C',
  font: {
    family: 'IBM Plex Sans, system-ui, sans-serif',
    color: '#C7D1DE',
    size: 12,
  },
  margin: { t: 28, r: 20, b: 44, l: 52 },
  xaxis: {
    gridcolor: '#1C2B42',
    zerolinecolor: '#2A3F5F',
    tickfont: { family: 'IBM Plex Mono, monospace', size: 11, color: '#8A9BB2' },
  },
  yaxis: {
    gridcolor: '#1C2B42',
    zerolinecolor: '#2A3F5F',
    tickfont: { family: 'IBM Plex Mono, monospace', size: 11, color: '#8A9BB2' },
  },
  legend: {
    orientation: 'h',
    yanchor: 'bottom',
    y: 1.02,
    xanchor: 'right',
    x: 1,
    font: { size: 11, color: '#C7D1DE' },
  },
  hoverlabel: {
    bgcolor: '#05070D',
    bordercolor: '#2A3F5F',
    font: { family: 'IBM Plex Mono, monospace', size: 11, color: '#EEF3F9' },
  },
};

export function PlotlyChart({
  data,
  layout,
  config,
  className = '',
  height = 280,
  ariaLabel,
}: PlotlyChartProps) {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const mergedLayout: Partial<Layout> = {
      ...BASE_LAYOUT,
      ...layout,
      height,
      xaxis: { ...BASE_LAYOUT.xaxis, ...(layout?.xaxis || {}) },
      yaxis: { ...BASE_LAYOUT.yaxis, ...(layout?.yaxis || {}) },
      margin: { ...BASE_LAYOUT.margin, ...(layout?.margin || {}) },
    };

    const mergedConfig: Partial<Config> = {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
      ...config,
    };

    Plotly.react(el, data, mergedLayout, mergedConfig);

    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0) {
        Plotly.Plots.resize(el);
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [data, layout, config, height]);

  useEffect(() => {
    const el = elRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={elRef} className={`w-full ${className}`} role="img" aria-label={ariaLabel} />;
}
