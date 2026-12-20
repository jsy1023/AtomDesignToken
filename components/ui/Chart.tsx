'use client';

import React, { useRef, useState } from 'react';
import { nextNavIndex } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';

export interface ChartDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export type ChartType = 'line' | 'bar' | 'area';
/** Registered variants (manifest) area-volume/bar-metric imply the area/bar type unless `type` is set explicitly. */
export type ChartVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'area-volume' | 'bar-metric';

export interface ChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: ChartDataPoint[];
  type?: ChartType;
  variant?: ChartVariant;
  height?: number;
  showGrid?: boolean;
  showPoints?: boolean;
  showLabels?: boolean;
  showTooltip?: boolean;
  strokeColor?: string;
  fillColor?: string;
  gridColor?: string;
  loading?: boolean;
  /** Loading message override. Defaults to the locale string. */
  loadingText?: string;
  /** Empty-data message override. Defaults to the locale string. */
  emptyText?: string;
  disabled?: boolean;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  componentType?: string;
  value?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const Chart = React.forwardRef<HTMLDivElement, ChartProps>(({
  data = [],
  type: typeProp,
  variant: variantProp,
  height = 200,
  showGrid = true,
  showPoints = true,
  showLabels = true,
  showTooltip = true,
  strokeColor,
  fillColor,
  gridColor,
  loading = false,
  loadingText,
  emptyText,
  disabled = false,
  locale,
  componentType,
  value,
  className = '',
  style,
  'aria-label': ariaLabel,
  ...rest
}, ref) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  // Roving tabindex like Calendar/Tree/Tabs: one Tab stop for the whole
  // chart, Arrow/Home/End step between points. Every point used to be its
  // own Tab stop, so crossing a 100-point chart cost 100 Tabs.
  const [focusedIndex, setFocusedIndex] = useState(0);
  const pointRefs = useRef<(SVGElement | null)[]>([]);
  const labels = atomLabels(locale);
  const variant: ChartVariant = variantProp ?? 'primary';
  const type: ChartType = typeProp
    ?? (variantProp === 'area-volume' ? 'area' : variantProp === 'bar-metric' ? 'bar' : 'line');

  // Variant color mapping fallbacks
  const variantColorMap: Record<ChartVariant, { stroke: string; fill: string }> = {
    primary: { stroke: 'var(--accent-primary)', fill: 'var(--accent-primary)' },
    secondary: { stroke: 'var(--atom-chart-secondary-strokeColor, var(--text-secondary))', fill: 'var(--atom-chart-secondary-fillColor, var(--text-secondary))' },
    success: { stroke: 'var(--atom-color-success)', fill: 'var(--atom-color-success)' },
    danger: { stroke: 'var(--atom-color-destructive)', fill: 'var(--atom-color-destructive)' },
    warning: { stroke: 'var(--atom-chart-warning-strokeColor, var(--atom-color-warning))', fill: 'var(--atom-chart-warning-fillColor, var(--atom-color-warning))' },
    'area-volume': { stroke: 'var(--atom-chart-area-volume-strokeColor, var(--atom-color-primary))', fill: 'var(--atom-chart-area-volume-fillColor, var(--atom-color-primary))' },
    'bar-metric': { stroke: 'var(--atom-chart-bar-metric-strokeColor, var(--atom-color-primary))', fill: 'var(--atom-chart-bar-metric-fillColor, var(--atom-color-primary))' },
  };

  const activeStroke = strokeColor || variantColorMap[variant]?.stroke || 'var(--accent-primary)';
  const activeFill = fillColor || variantColorMap[variant]?.fill || 'var(--accent-primary)';
  const activeGrid = gridColor
    || (variantProp ? `var(--atom-chart-${variantProp}-gridColor, var(--border-subtle))` : 'var(--border-subtle)');

  if (loading) {
    return (
      <div
        ref={ref}
        className={`atom-u-w-full atom-u-flex atom-u-flex-col atom-u-items-center atom-u-justify-center atom-u-p-6 atom-u-rounded-radius atom-u-bg-bg-secondary-40 atom-u-border atom-u-border-border-subtle atom-u-animate-pulse ${className}`}
        style={{ height, ...style }}
        role="status"
        aria-label={ariaLabel}
        {...rest}
      >
        <div className="atom-u-w-8 atom-u-h-8 atom-u-rounded-full atom-u-border-2 atom-u-border-border-subtle atom-u-border-t-accent-primary atom-u-animate-spin atom-u-mb-2" />
        <span className="atom-u-text-xs atom-u-font-mono atom-u-text-text-muted">{loadingText ?? labels.chartLoading}</span>
      </div>
    );
  }

  const points = (data ?? []).filter((d) => Number.isFinite(d.value));

  if (points.length === 0) {
    return (
      <div
        ref={ref}
        className={`atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-center atom-u-p-6 atom-u-rounded-radius atom-u-bg-bg-secondary-30 atom-u-border atom-u-border-border-subtle atom-u-text-xs atom-u-text-text-muted ${className}`}
        style={{ height, ...style }}
        aria-label={ariaLabel}
        {...rest}
      >
        {emptyText ?? labels.chartEmpty}
      </div>
    );
  }

  const values = points.map((d) => d.value);
  // Bars and areas are read against a zero baseline, so zero is always in
  // range; lines get range-based padding. (Multiplicative padding clipped
  // negative values: -100 * 0.95 put the axis floor above the data.)
  const rawMin = type === 'line' ? Math.min(...values) : Math.min(0, ...values);
  const rawMax = type === 'line' ? Math.max(...values) : Math.max(0, ...values);
  const rawRange = rawMax - rawMin;
  const pad = rawRange === 0 ? Math.max(1, Math.abs(rawMax) * 0.1) : rawRange * 0.05;
  const minVal = type !== 'line' && rawMin === 0 ? 0 : rawMin - pad;
  const maxVal = type !== 'line' && rawMax === 0 ? 0 : rawMax + pad;
  const valRange = maxVal - minVal || 1;

  const svgWidth = 600;
  const svgHeight = height;
  const paddingLeft = 36;
  const paddingRight = 24;
  const paddingTop = 20;
  const paddingBottom = showLabels ? 30 : 16;

  const chartInnerWidth = svgWidth - paddingLeft - paddingRight;
  const chartInnerHeight = svgHeight - paddingTop - paddingBottom;

  const getX = (index: number) => {
    if (points.length <= 1) return paddingLeft + chartInnerWidth / 2;
    return paddingLeft + (index / (points.length - 1)) * chartInnerWidth;
  };

  const getY = (val: number) => {
    return paddingTop + chartInnerHeight - ((val - minVal) / valRange) * chartInnerHeight;
  };

  // Bars occupy equal slots so the first/last bar is not clipped at the edge.
  const getBarX = (index: number) => paddingLeft + ((index + 0.5) / points.length) * chartInnerWidth;
  const getCenterX = (index: number) => (type === 'bar' ? getBarX(index) : getX(index));
  const zeroY = getY(Math.min(Math.max(0, minVal), maxVal));

  // Generate SVG path for line/area
  const linePoints = points.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.value)}`).join(' ');
  const areaPath = `${linePoints} L ${getX(points.length - 1)} ${zeroY} L ${getX(0)} ${zeroY} Z`;

  // Grid levels (4 horizontal lines)
  const gridLevels = [0, 0.33, 0.66, 1];

  const hoveredItem = hoveredIndex !== null && points[hoveredIndex] ? points[hoveredIndex] : null;
  const tabbableIndex = Math.min(focusedIndex, points.length - 1);
  const onPointKeyDown = (e: React.KeyboardEvent, i: number) => {
    const next = nextNavIndex(e.key, i, points.length);
    if (next === null) return;
    e.preventDefault();
    setFocusedIndex(next);
    setHoveredIndex(next);
    pointRefs.current[next]?.focus();
  };
  const onPointFocus = (i: number) => {
    setFocusedIndex(i);
    setHoveredIndex(i);
  };
  const summary = ariaLabel ?? labels.chartSummary(type, points.map((d) => `${d.label} ${d.value.toLocaleString()}`).join(', '));

  return (
    <div
      ref={ref}
      className={`atom-chart${variantProp ? ` atom-chart--${variantProp}` : ''} atom-u-relative atom-u-w-full atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-p-2 atom-u-overflow-hidden atom-u-transition-all ${disabled ? 'atom-u-opacity-40 atom-u-pointer-events-none' : ''} ${className}`}
      style={style}
      role="graphics-document"
      aria-label={summary}
      data-component="chart"
      data-type={componentType}
      data-value={value}
      {...rest}
    >
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="atom-u-w-full atom-u-h-auto atom-u-overflow-visible atom-u-select-none"
        style={{ maxHeight: height }}
      >

        {/* 1. Horizontal Grid Lines */}
        {showGrid &&
          gridLevels.map((lvl, idx) => {
            const y = paddingTop + chartInnerHeight * (1 - lvl);
            const gridVal = minVal + valRange * lvl;
            return (
              <g key={idx}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke={activeGrid}
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  opacity="0.75"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="var(--text-muted)"
                  fontFamily="monospace"
                >
                  {Math.round(gridVal)}
                </text>
              </g>
            );
          })}

        {minVal < 0 && maxVal > 0 && (
          <line x1={paddingLeft} y1={zeroY} x2={svgWidth - paddingRight} y2={zeroY} stroke="var(--border-strong)" strokeWidth="1" />
        )}

        {/* 2. Bar Chart Representation */}
        {type === 'bar' &&
          points.map((d, i) => {
            const barW = Math.min(64, Math.max(4, (chartInnerWidth / points.length) * 0.55));
            const x = getBarX(i) - barW / 2;
            const y = Math.min(getY(d.value), zeroY);
            const barH = Math.abs(zeroY - getY(d.value));
            const isHovered = hoveredIndex === i;

            return (
              <g key={i}>
                <rect
                  ref={(el) => { pointRefs.current[i] = el; }}
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx="3"
                  fill={isHovered ? activeStroke : activeFill}
                  opacity={isHovered ? 1 : 0.85}
                  className="atom-u-transition-all atom-u-duration-150 atom-u-cursor-pointer"
                  tabIndex={disabled || i !== tabbableIndex ? -1 : 0}
                  role="img"
                  aria-label={`${d.label}: ${d.value.toLocaleString()}`}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => onPointFocus(i)}
                  onKeyDown={(e) => onPointKeyDown(e, i)}
                  onBlur={() => setHoveredIndex(null)}
                />
              </g>
            );
          })}

        {/* 3. Area Chart Flat Fill */}
        {type === 'area' && (
          <path d={areaPath} fill={activeFill} fillOpacity="0.14" />
        )}

        {/* 4. Line Chart Stroke */}
        {(type === 'line' || type === 'area') && (
          <path
            d={linePoints}
            fill="none"
            stroke={activeStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* 5. Points & Interactive Target Circles */}
        {(type === 'line' || type === 'area') &&
          points.map((d, i) => {
            const cx = getX(i);
            const cy = getY(d.value);
            const isHovered = hoveredIndex === i;

            return (
              <g key={i} ref={(el) => { pointRefs.current[i] = el; }} className="atom-u-cursor-pointer" tabIndex={disabled || i !== tabbableIndex ? -1 : 0} role="img" aria-label={`${d.label}: ${d.value.toLocaleString()}`} onMouseEnter={() => setHoveredIndex(i)} onMouseLeave={() => setHoveredIndex(null)} onFocus={() => onPointFocus(i)} onBlur={() => setHoveredIndex(null)} onKeyDown={(e) => onPointKeyDown(e, i)}>
                {/* Invisible large hit area */}
                <circle cx={cx} cy={cy} r="14" fill="transparent" />

                {/* Visible Point */}
                {showPoints && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 5.5 : 3.5}
                    fill="var(--bg-primary)"
                    stroke={activeStroke}
                    strokeWidth={isHovered ? '2.5' : '2'}
                    className="atom-u-transition-all atom-u-duration-150"
                  />
                )}
              </g>
            );
          })}

        {/* 6. X-Axis Labels */}
        {showLabels &&
          points.map((d, i) => {
            const x = getCenterX(i);
            const y = svgHeight - 8;
            const isHovered = hoveredIndex === i;

            return (
              <text
                key={i}
                x={x}
                y={y}
                textAnchor="middle"
                fontSize="10"
                fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                fontWeight={isHovered ? 'bold' : 'normal'}
                className="atom-u-transition-colors atom-u-select-none"
              >
                {d.label}
              </text>
            );
          })}
      </svg>

      {/* Floating Tooltip */}
      {showTooltip && hoveredItem && hoveredIndex !== null && (
        <div
          className="atom-u-absolute atom-u-z-10 atom-u-px-2-5 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-bg-bg-primary atom-u-border atom-u-border-border-strong atom-u-text-11px atom-u-pointer-events-none atom-u-transform atom-u-translate-x-1-2 atom-u-translate-y-full atom-u-transition-all atom-u-duration-75"
          style={{
            left: `${(getCenterX(hoveredIndex) / svgWidth) * 100}%`,
            top: `${(getY(hoveredItem.value) / svgHeight) * 100 - 8}%`,
          }}
        >
          <div className="atom-u-font-semibold atom-u-text-text-primary">{hoveredItem.label}</div>
          <div className="atom-u-font-mono atom-u-font-bold" style={{ color: activeStroke }}>
            {hoveredItem.value.toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
});
Chart.displayName = 'Chart';
