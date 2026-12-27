'use client';

import {
  FC,
  KeyboardEvent,
  PointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import dayjs from 'dayjs';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import {
  AnalyticsMetric,
  formatMetric,
  isSeries,
  metricTotal,
  useMetricLabel,
  viewsFirst,
} from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';

export type Channel = Integrations & {
  refreshNeeded?: boolean;
  analyticsDays?: number[];
};

// The numbers of a channel. The same key as the analytics page, so opening
// that page shows them at once, and every part of this one shares a request.
export const useChannelMetrics = (channel: Channel | undefined, days: number) => {
  const fetch = useFetch();
  // the longest period the platform has when it doesn't have the chosen one
  const allowed = channel?.analyticsDays || [];
  const period = allowed.includes(days) ? days : Math.max(...allowed, 0);
  const load = useCallback(async () => {
    const response = await fetch(`/analytics/${channel!.id}?date=${period}`);
    return response.json();
  }, [channel?.id, period]);

  const { data, isLoading } = useSWR<AnalyticsMetric[]>(
    channel && period && !channel.refreshNeeded
      ? `/analytics-${channel.id}-${period}`
      : null,
    load,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    }
  );

  // Today isn't over: against a whole day it would always look like a fall. The
  // total keeps it, the line and the changes stop at the last full day.
  const metrics = useMemo(() => {
    const today = newDayjs().format('YYYY-MM-DD');
    return viewsFirst(Array.isArray(data) ? data : []).map((metric) => {
      if (!isSeries(metric)) {
        return metric;
      }
      const full = metric.data.filter(
        (point) => dayjs(point.date).format('YYYY-MM-DD') < today
      );
      return full.length > 1
        ? { ...metric, total: String(metricTotal(metric)), data: full }
        : metric;
    });
  }, [data]);
  return { metrics, isLoading, period };
};

const values = (metric: AnalyticsMetric) =>
  (metric.data || []).map((point) => Number(point.total) || 0);

export interface Change {
  diff: number;
  // undefined when there was nothing to compare with (from 0)
  percent?: number;
}

// The last day against the day before it. A platform that sends only totals
// has no change to show.
export const dayChange = (metric?: AnalyticsMetric): Change | undefined => {
  if (!metric || !isSeries(metric)) {
    return undefined;
  }
  const all = values(metric);
  const last = all[all.length - 1];
  const before = all[all.length - 2];
  return {
    diff: last - before,
    percent: before ? ((last - before) / before) * 100 : undefined,
  };
};

const tone = (change?: Change) =>
  !change
    ? 'text-textItemBlur'
    : change.diff > 0
    ? 'text-[#32d583]'
    : change.diff < 0
    ? 'text-[#ff7a85]'
    : 'text-[#f5c542]';

// ▲ up, ▼ down, ■ unchanged: the way a price board tells it
export const ChangeText: FC<{
  metric?: AnalyticsMetric;
  percent?: boolean;
  className?: string;
}> = ({ metric, percent = true, className }) => {
  const t = useT();
  const change = dayChange(metric);
  if (!change || !metric) {
    return (
      <span
        className={clsx('text-textItemBlur', className)}
        title={t('market_no_change', 'The platform sends no daily numbers')}
      >
        –
      </span>
    );
  }
  const mark = change.diff > 0 ? '▲' : change.diff < 0 ? '▼' : '■';
  const amount = formatMetric(Math.abs(change.diff), metric);
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-[5px] font-[600] tabular-nums whitespace-nowrap',
        tone(change),
        className
      )}
    >
      <span className="text-[0.75em]" aria-hidden="true">
        {mark}
      </span>
      {change.diff > 0 ? '+' : change.diff < 0 ? '-' : ''}
      {amount}
      {percent && change.percent !== undefined && change.diff !== 0 && (
        <span className="opacity-80">
          ({Math.abs(change.percent) >= 1000
            ? '>999'
            : Math.abs(change.percent).toFixed(1)}
          %)
        </span>
      )}
    </span>
  );
};

export const Sparkline: FC<{
  metric?: AnalyticsMetric;
  width?: number;
  height?: number;
}> = ({ metric, width = 84, height = 30 }) => {
  if (!metric || !isSeries(metric)) {
    return <span style={{ width, height }} className="block" />;
  }
  const all = values(metric);
  const top = Math.max(...all, 0);
  const x = (index: number) => 3 + (index / (all.length - 1)) * (width - 6);
  const y = (value: number) =>
    top ? height - 4 - (value / top) * (height - 8) : height - 4;
  return (
    <svg
      width={width}
      height={height}
      aria-hidden="true"
      className={clsx('shrink-0', tone(dayChange(metric)))}
    >
      <polyline
        points={all.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={x(all.length - 1)}
        cy={y(all[all.length - 1])}
        r="2.6"
        fill="currentColor"
      />
    </svg>
  );
};

const TapeItems: FC<{ channel: Channel; days: number }> = ({
  channel,
  days,
}) => {
  const metricLabel = useMetricLabel();
  const { metrics } = useChannelMetrics(channel, days);
  return (
    <>
      {metrics.slice(0, 4).map((metric) => (
        <span
          key={metric.label}
          className="inline-flex items-center gap-[10px] px-[22px] border-e border-newTableBorder text-[13px] whitespace-nowrap"
        >
          <PlatformIcon
            identifier={channel.identifier}
            size={20}
            className="shrink-0"
            iconClassName="rounded-[5px]"
          />
          <span className="text-textItemBlur">{metricLabel(metric.label)}</span>
          <span className="font-[700] tabular-nums">
            {formatMetric(metricTotal(metric), metric)}
          </span>
          <ChangeText metric={metric} percent={false} />
        </span>
      ))}
    </>
  );
};

// The numbers of every channel running by, stops under the pointer
export const TickerTape: FC<{ channels: Channel[]; days: number }> = ({
  channels,
  days,
}) => (
  <div className="tt-tape relative overflow-hidden h-[44px] rounded-[14px] border border-newTableBorder bg-newBgColorInner">
    <div className="tt-tape-run flex w-max h-full items-center">
      {[0, 1, 2, 3].map((copy) => (
        <div
          key={copy}
          aria-hidden={copy > 0}
          className="flex items-center shrink-0"
        >
          {channels.map((channel) => (
            <TapeItems key={channel.id} channel={channel} days={days} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const Clock: FC = () => {
  const [now, setNow] = useState(() => newDayjs());
  useEffect(() => {
    const timer = setInterval(() => setNow(newDayjs()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="flex items-baseline gap-[10px] tabular-nums">
      <span className="text-[20px] font-[700]">{now.format('HH:mm:ss')}</span>
      <span className="text-[13px] text-textItemBlur">
        {now.format('DD/MM/YYYY')}
      </span>
    </div>
  );
};

// a scale that ends on a round number
const scaleOf = (highest: number, whole: boolean) => {
  if (highest <= 0) {
    return { top: whole ? 4 : 1, step: whole ? 1 : 0.25 };
  }
  const rough = highest / 4;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const factor = [1, 2, 2.5, 5, 10].find((f) => f * power >= rough) || 10;
  const step = whole
    ? Math.max(1, Math.ceil(factor * power))
    : factor * power;
  return { top: Math.ceil(highest / step) * step, step };
};

const AXIS = 58;

// One metric day by day: the line on top, the change of each day under it,
// the scale on the right and the day under the pointer read out above
export const MarketChart: FC<{ metric: AnalyticsMetric }> = ({ metric }) => {
  const t = useT();
  const label = useMetricLabel()(metric.label);
  const gradient = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number>();

  useEffect(() => {
    if (!ref.current) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width))
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const all = useMemo(() => values(metric), [metric]);
  const days = metric.data;
  useEffect(() => setActive(undefined), [metric]);

  const small = width < 560;
  const height = small ? 210 : 300;
  const barsHeight = small ? 56 : 76;
  const plot = Math.max(width - AXIS, 10);
  const whole = !metric.average && !metric.ratio && all.every(Number.isInteger);
  const { top, step } = scaleOf(Math.max(...all), whole);
  const x = (index: number) => 10 + (index / (all.length - 1)) * (plot - 20);
  const y = (value: number) => height - 8 - (value / top) * (height - 26);

  const changes = all.map((value, index) =>
    index ? value - all[index - 1] : 0
  );
  const biggest = Math.max(...changes.map(Math.abs), 1);
  const barWidth = Math.max(2, Math.min(24, (plot - 20) / all.length - 3));
  const middle = barsHeight / 2;

  const last = all.length - 1;
  const shown = active ?? last;
  const line = all.map((value, i) => `${x(i)},${y(value)}`).join(' L');
  const every = Math.max(1, Math.ceil(all.length / (small ? 4 : 7)));

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(
      ((event.clientX - box.left - 10) / (plot - 20)) * last
    );
    setActive(Math.max(0, Math.min(last, index)));
  };
  const keys = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move) {
      event.preventDefault();
      setActive(Math.max(0, Math.min(last, shown + move)));
    }
  };

  const change = changes[shown];
  return (
    <div className="flex flex-col gap-[8px] min-w-0">
      <div
        aria-live="polite"
        className="flex flex-wrap items-center gap-x-[14px] gap-y-[2px] min-h-[20px] text-[13px] tabular-nums"
      >
        <span className="text-textItemBlur">
          {dayjs(days[shown].date).format('DD/MM/YYYY')}
        </span>
        <span className="font-[700]">
          {formatMetric(all[shown], metric, false)}
        </span>
        {shown > 0 && (
          <span
            className={clsx('font-[600]', tone({ diff: change }))}
            title={t('market_vs_day_before', 'Against the day before')}
          >
            {change > 0 ? '▲ +' : change < 0 ? '▼ -' : '■ '}
            {formatMetric(Math.abs(change), metric, false)}
          </span>
        )}
      </div>
      <div
        ref={ref}
        className="w-full"
        style={{ minHeight: height + barsHeight + 26 }}
      >
        {width > 0 && (
          <svg
            width={width}
            height={height + barsHeight + 26}
            tabIndex={0}
            role="img"
            aria-label={t(
              'market_chart_label',
              '{{name}} day by day, use the arrow keys to read each day',
              { name: label, interpolation: { escapeValue: false } }
            )}
            onKeyDown={keys}
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={() => setActive(undefined)}
            className="block outline-none rounded-[8px] focus-visible:ring-2 focus-visible:ring-textItemFocused touch-pan-y cursor-crosshair"
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2F6BFF" stopOpacity=".42" />
                <stop offset="1" stopColor="#2F6BFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => (
              <g key={i}>
                <line
                  x1="0"
                  x2={plot}
                  y1={y(i * step)}
                  y2={y(i * step)}
                  stroke="var(--new-table-border)"
                  strokeOpacity=".7"
                />
                {/* the tag of the last value may stand here */}
                {Math.abs(y(i * step) - y(all[last])) > 18 && (
                  <text
                    x={plot + 10}
                    y={y(i * step) + 4}
                    fontSize="12"
                    fill="var(--new-textItemBlur)"
                    className="tabular-nums"
                  >
                    {formatMetric(i * step, metric)}
                  </text>
                )}
              </g>
            ))}
            <path
              key={`area-${metric.label}-${last}`}
              className="tt-fade"
              d={`M${line} L${x(last)},${y(0)} L${x(0)},${y(0)} Z`}
              fill={`url(#${gradient})`}
            />
            <path
              key={`line-${metric.label}-${last}`}
              className="tt-draw"
              pathLength={1}
              d={`M${line}`}
              fill="none"
              stroke="#5b8bff"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* where it stands now, across the board */}
            <line
              x1="0"
              x2={plot}
              y1={y(all[last])}
              y2={y(all[last])}
              stroke="#6fe0ff"
              strokeOpacity=".55"
              strokeDasharray="3 5"
            />
            <rect
              x={plot + 3}
              y={y(all[last]) - 11}
              width={AXIS - 4}
              height="22"
              rx="6"
              fill="#6fe0ff"
            />
            <text
              x={plot + 3 + (AXIS - 4) / 2}
              y={y(all[last]) + 4}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#080b1e"
              className="tabular-nums"
            >
              {formatMetric(all[last], metric)}
            </text>

            <line
              x1="0"
              x2={plot}
              y1={height + middle}
              y2={height + middle}
              stroke="var(--new-table-border)"
            />
            {changes.map((value, index) => {
              const size = value
                ? Math.max(3, (Math.abs(value) / biggest) * (middle - 4))
                : 0;
              return (
                !!size && (
                  <rect
                    key={index}
                    x={x(index) - barWidth / 2}
                    y={value > 0 ? height + middle - size : height + middle}
                    width={barWidth}
                    height={size}
                    rx="2"
                    fill={value > 0 ? '#32d583' : '#ff7a85'}
                    opacity={active === undefined || active === index ? 1 : 0.45}
                  />
                )
              );
            })}
            <text
              x={plot + 10}
              y={height + middle + 4}
              fontSize="12"
              fill="var(--new-textItemBlur)"
            >
              ± {t('market_day', 'day')}
            </text>

            {days.map(
              (day, index) =>
                (last - index) % every === 0 && (
                  <text
                    key={day.date}
                    x={x(index)}
                    y={height + barsHeight + 18}
                    fontSize="12"
                    fill="var(--new-textItemBlur)"
                    textAnchor={
                      index === 0
                        ? 'start'
                        : index === last
                        ? 'end'
                        : 'middle'
                    }
                    className="tabular-nums"
                  >
                    {dayjs(day.date).format('DD/MM')}
                  </text>
                )
            )}

            {active !== undefined && (
              <g pointerEvents="none">
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1="0"
                  y2={height + barsHeight}
                  stroke="var(--new-textItemBlur)"
                  strokeDasharray="4 4"
                />
                <line
                  x1="0"
                  x2={plot}
                  y1={y(all[active])}
                  y2={y(all[active])}
                  stroke="var(--new-textItemBlur)"
                  strokeDasharray="4 4"
                />
              </g>
            )}
            <circle
              cx={x(shown)}
              cy={y(all[shown])}
              r="5"
              fill="#6fe0ff"
              stroke="var(--new-bgColorInner)"
              strokeWidth="2"
              pointerEvents="none"
            />
          </svg>
        )}
      </div>
    </div>
  );
};

// A channel on the list at the side: its views, its line and today's change
export const WatchRow: FC<{
  channel: Channel;
  days: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ channel, days, selected, onSelect }) => {
  const t = useT();
  const metricLabel = useMetricLabel();
  const { metrics, isLoading } = useChannelMetrics(channel, days);
  const main = metrics[0];
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={clsx(
        'w-full flex items-center gap-[12px] px-[16px] py-[13px] text-start border-s-[3px] transition-colors',
        selected
          ? 'border-textItemFocused bg-boxFocused'
          : 'border-transparent hover:bg-boxHover'
      )}
    >
      <span className="relative shrink-0">
        <ImageWithFallback
          fallbackSrc={`/icons/platforms/${channel.identifier}.png`}
          src={channel.picture}
          className="rounded-[10px]"
          alt=""
          width={36}
          height={36}
        />
      </span>
      <span className="flex-1 min-w-0 flex flex-col gap-[3px]">
        <span className="text-[14px] font-[600] truncate">{channel.name}</span>
        <PlatformIcon
          identifier={channel.identifier}
          size={20}
          className="self-start"
          iconClassName="rounded-[5px]"
        />
      </span>
      <Sparkline metric={main} width={64} />
      <span className="w-[84px] shrink-0 flex flex-col items-end gap-[1px]">
        {isLoading ? (
          <span className="h-[18px] w-[48px] rounded-[6px] bg-newBgLineColor animate-pulse" />
        ) : !main ? (
          <span className="text-[12px] text-textItemBlur text-end">
            {t('overview_no_numbers', 'No numbers yet')}
          </span>
        ) : (
          <>
            <span
              className="text-[16px] font-[700] tabular-nums"
              title={metricLabel(main.label)}
            >
              {formatMetric(metricTotal(main), main)}
            </span>
            <span className="text-[12px]">
              <ChangeText metric={main} percent={false} />
            </span>
          </>
        )}
      </span>
    </button>
  );
};

// Every number of the channel, a row each: a click puts it in the chart
export const PriceBoard: FC<{
  metrics: AnalyticsMetric[];
  selected?: string;
  onSelect: (label: string) => void;
}> = ({ metrics, selected, onSelect }) => {
  const t = useT();
  const metricLabel = useMetricLabel();
  const cell = 'px-[12px] text-end tabular-nums whitespace-nowrap';
  return (
    <div className="overflow-x-auto tt-no-scrollbar">
      <table className="w-full text-[14px] border-collapse">
        <thead>
          <tr className="h-[38px] text-[12px] text-textItemBlur border-b border-newTableBorder [&>th]:font-[500]">
            <th className="ps-[20px] pe-[12px] text-start">
              {t('market_metric', 'Metric')}
            </th>
            <th className={cell}>{t('market_total', 'Total')}</th>
            <th className={cell}>{t('market_change', '± day')}</th>
            <th className={clsx(cell, 'mobile:hidden')}>
              {t('market_high', 'High')}
            </th>
            <th className={clsx(cell, 'mobile:hidden')}>
              {t('market_low', 'Low')}
            </th>
            <th className="w-[110px] mobile:hidden" />
          </tr>
        </thead>
        <tbody>
          {metrics.map((metric) => {
            const series = isSeries(metric);
            const all = values(metric);
            const on = selected === metric.label;
            return (
              <tr
                key={metric.label}
                onClick={series ? () => onSelect(metric.label) : undefined}
                className={clsx(
                  'h-[46px] border-b border-newTableBorder last:border-b-0 transition-colors',
                  series && 'cursor-pointer hover:bg-boxHover',
                  on && 'bg-boxFocused'
                )}
              >
                <td className="ps-[20px] pe-[12px]">
                  {series ? (
                    <button
                      type="button"
                      aria-pressed={on}
                      className={clsx(
                        'text-start font-[600]',
                        on && 'text-textItemFocused'
                      )}
                    >
                      {metricLabel(metric.label)}
                    </button>
                  ) : (
                    metricLabel(metric.label)
                  )}
                </td>
                <td
                  className={clsx(cell, 'font-[700]')}
                  title={formatMetric(metricTotal(metric), metric, false)}
                >
                  {formatMetric(metricTotal(metric), metric)}
                </td>
                <td className={cell}>
                  <ChangeText metric={metric} percent={false} />
                </td>
                <td className={clsx(cell, 'mobile:hidden')}>
                  {series ? formatMetric(Math.max(...all), metric) : '–'}
                </td>
                <td className={clsx(cell, 'mobile:hidden')}>
                  {series ? formatMetric(Math.min(...all), metric) : '–'}
                </td>
                <td className="mobile:hidden pe-[16px]">
                  <Sparkline metric={metric} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
