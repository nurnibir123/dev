const eastern = { timeZone: 'America/New_York' };
const day = new Intl.DateTimeFormat('en-US', { ...eastern, month: 'short', day: 'numeric' });
const hour = new Intl.DateTimeFormat('en-US', { ...eastern, hour: 'numeric' });

function zoneType([low, high], price) {
  if (price > high) return 'support';
  if (price < low) return 'resistance';
  return 'pivot';
}

export default function PriceChart({ symbol, bars, price, zones }) {
  const low = Math.min(price, ...bars.map(b => b[3]), ...zones.map(z => z[0]));
  const high = Math.max(price, ...bars.map(b => b[2]), ...zones.map(z => z[1]));
  const range = Math.max(high - low, 0.1);
  const y = value => 192 - (value - low) * 168 / range;
  const magnitude = 10 ** Math.floor(Math.log10(range / 6));
  const step = magnitude * [1, 2, 5, 10].find(n => n * magnitude >= range / 6);
  const ticks = [];
  for (let i = Math.ceil(low / step); i <= Math.floor(high / step); i++) ticks.push(i * step);
  const start = bars[0][0] * 1000;
  const end = (bars.at(-1)[0] + 3600) * 1000;
  const types = new Set(zones.map(zone => zoneType(zone, price)));

  return <figure className="price-chart">
    <figcaption><span>1H candles · {end - start === 48 * 3600000 ? '48 hours' : '48 trading hours'}</span>ET</figcaption>
    <svg viewBox="0 0 360 236" role="img" aria-label={`${symbol}, 48 hourly candles, low ${low.toFixed(2)} to high ${high.toFixed(2)} including zones, plan price ${price.toFixed(2)}`}>
      {[0, 12, 24, 36, 48].map(i => <g key={i}>
        <path d={`M${3 + i * 6} 6v204`} stroke="var(--grid)" />
        <text x={3 + i * 6} y="228" textAnchor={i ? 'middle' : 'start'}>
          {hour.format(i === 48 ? end : bars[i][0] * 1000)}
        </text>
      </g>)}
      {zones.map(zone => <rect key={zone[0]} className={zoneType(zone, price)}
        x="3" width="288" y={y(zone[1])} height={Math.max(1, y(zone[0]) - y(zone[1]))} />)}
      {ticks.map(tick => <g key={tick}>
        <path d={`M3 ${y(tick)}h288`} stroke="var(--grid)" strokeDasharray="2 3" />
        {Math.abs(y(tick) - y(price)) > 18 &&
          <text x="353" y={y(tick) + 4} textAnchor="end">{tick.toFixed(2)}</text>}
      </g>)}
      {bars.map(([time, o, h, l, c], i) =>
        <g key={time} transform={`translate(${6 + i * 6},0)`} fill={c >= o ? 'var(--up)' : 'var(--down)'}>
          <title>{`${day.format(time * 1000)} · ${hour.format(time * 1000)} ET · O ${o} H ${h} L ${l} C ${c}`}</title>
          <rect x="-.5" y={y(h)} width="1" height={y(l) - y(h)} />
          <rect x="-2" y={y(Math.max(o, c))} width="4" height={Math.max(1, Math.abs(y(o) - y(c)))} />
        </g>)}
      <g transform={`translate(0,${y(price)})`}>
        <path d="M3 0h295" stroke="var(--ink)" strokeDasharray="3 3" opacity=".7" />
        <rect x="297" y="-10" width="62" height="20" fill="var(--ink)" rx="4" />
        <text className="chart-price" x="328" y="4" textAnchor="middle">{price.toFixed(2)}</text>
      </g>
    </svg>
    <div className="chart-key">
      {['support', 'resistance', 'pivot'].filter(type => types.has(type)).map(type =>
        <span key={type} className={type}>{type === 'pivot' ? 'In zone' : type}</span>)}
    </div>
    <div className="chart-source">{day.format(start)} – {day.format(end)} · 24-hour session · TradingView</div>
  </figure>;
}
