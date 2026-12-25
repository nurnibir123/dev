const eastern = { timeZone: 'America/New_York' };
const day = new Intl.DateTimeFormat('en-US', { ...eastern, month: 'short', day: 'numeric' });
const hour = new Intl.DateTimeFormat('en-US', { ...eastern, hour: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-US', { ...eastern, weekday: 'short' });

function Scenario({ side, path, caption, start, y, fork, reaction }) {
  const [trigger, target] = path;
  const up = side === 'bull';
  const turn = y(trigger);
  const end = target === null ? Math.min(start, turn) - 38 : y(target);
  const overshoot = Math.min(15, Math.abs(turn - end) * 0.55);
  const pivot = fork == null ? 470 : reaction ? 432 : 503;
  const approach = fork == null ? 'M394 ' + start : 'M432 ' + fork;
  const breakLeg = reaction ? '' : ' L' + (fork == null ? 441 : 468) + ' ' + (turn + (up ? -overshoot : overshoot));
  const angle = Math.atan2(end - turn, 549 - pivot) * 180 / Math.PI;
  const labelY = up ? Math.min(start - 26, end) : Math.max(start + 26, end);
  return <g className={up ? 'bull-label' : 'bear-label'}>
    <title>{caption}</title>
    <path d={`${approach}${breakLeg} L${pivot} ${turn} L549 ${end}`}
      stroke="currentColor" strokeWidth="2.7" strokeDasharray="6 5" strokeLinecap="round" fill="none" />
    <path transform={`translate(549 ${end}) rotate(${angle})`} d="M4 0L-9 -5L-6 0L-9 5Z" fill="currentColor" />
    <circle cx={pivot} cy={turn} r="4" fill="var(--surface)" stroke="currentColor" strokeWidth="2" />
    {target !== null && <text x="572" y={labelY + 5} fontWeight="650">{target.toFixed(2)}</text>}
  </g>;
}

export default function PriceChart({ symbol, bars, plan, mode }) {
  const { price, zones, paths } = plan;
  const low = Math.min(price, ...bars.map(b => b[3]), ...zones.map(z => z[0]));
  const high = Math.max(price, ...bars.map(b => b[2]), ...zones.map(z => z[1]));
  const range = Math.max(high - low, 0.1);
  // Leave room for an upward continuation arrow without implying a price target.
  const height = paths.bull?.[1] === null ? 190 : 228;
  const y = value => 262 - (value - low) * height / range;
  const start = bars[0][0] * 1000;
  const end = (bars.at(-1)[0] + 3600) * 1000;
  const sides = ['bull', 'bear'].filter(side => paths[side] && (mode === 'Both' || mode.toLowerCase() === side));
  const description = sides.map(side => plan[side]).join(' ');

  const reaction = plan.setup === 'support' ? 'bull' : plan.setup === 'resistance' ? 'bear' : null;
  const fork = reaction && paths[reaction] ? y(paths[reaction][0]) : null;
  return <figure className="price-chart">
    <figcaption>
      <span>1H candles · 48 trading hours</span>
      <span>{day.format(start)} – {day.format(end)} ET</span>
    </figcaption>
    <svg viewBox="0 0 640 306" role="img" aria-label={`${symbol}, 48 hourly candles. Plan price ${price.toFixed(2)}. ${description}`}>
      {zones.map(([lo, hi, label]) => <rect key={lo}
        className={lo > price ? 'resistance' : hi < price ? 'support' : 'pivot'}
        x="5" width="555" y={y(hi)} height={Math.max(2, y(lo) - y(hi))}>
        <title>{`${lo.toFixed(2)}–${hi.toFixed(2)} · ${label}`}</title>
      </rect>)}
      {[0, 12, 24, 36, 48].map(i => {
        const time = i === 48 ? end : bars[i][0] * 1000;
        return <g key={i}>
          <path d={`M${6 + i * 8} 17v257`} stroke="var(--grid)" strokeDasharray="3 4" />
          <text x={6 + i * 8} y="296" textAnchor={i ? 'middle' : 'start'}>
            {i % 24 === 0 && weekday.format(time) + ' '}{hour.format(time)}
          </text>
        </g>;
      })}
      {bars.map(([time, o, h, l, c], i) =>
        <g key={time} transform={`translate(${10 + i * 8},0)`} fill={c >= o ? 'var(--up)' : 'var(--down)'}>
          <title>{`${day.format(time * 1000)} · ${hour.format(time * 1000)} ET · O ${o} H ${h} L ${l} C ${c}`}</title>
          <rect x="-.65" y={y(h)} width="1.3" height={y(l) - y(h)} />
          <rect x="-2.6" y={y(Math.max(o, c))} width="5.2" height={Math.max(1.3, Math.abs(y(o) - y(c)))} />
        </g>)}
      <text x="479" y="15" textAnchor="middle" letterSpacing="1.6">{sides.length ? 'SCENARIOS' : 'NO TARGET'}</text>
      <g transform={`translate(0,${y(price)})`}>
        <rect x="564" y="-12" width="74" height="24" rx="5" fill="var(--ink)" />
        <text className="chart-price" x="601" y="5" textAnchor="middle">{price.toFixed(2)}</text>
      </g>
      {fork != null && sides.length > 0 && <path d={`M394 ${y(price)} L432 ${fork}`} stroke="currentColor" strokeDasharray="5 5" strokeWidth="2" />}
      {sides.map(side => <Scenario fork={fork} reaction={side === reaction} key={side} side={side} path={paths[side]} caption={plan[side]} start={y(price)} y={y} />)}
      <circle cx="394" cy={y(price)} r="4" fill="var(--ink)" />
    </svg>
    <div className="chart-source">
      <span>{sides.length ? '○  Zone test　⇢  Possible move' : 'No confirmed path mapped'}</span>
      <span>24H session · TradingView</span>
    </div>
  </figure>;
}
