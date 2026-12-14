import { funds, stocks } from './level-symbols.mjs';
import { Link } from 'react-router-dom';
import PriceChart from './PriceChart';
import chart from './latest-chart.json';
import './levels.css';

const entries = Object.entries(import.meta.glob('./levels/*.json', { eager: true, import: 'default' }))
  .map(([path, plan]) => ({ date: path.split('/').pop().slice(0, 10), plan }))
  .sort((a, b) => b.date.localeCompare(a.date));
const [latest, ...previous] = entries;

function formatDay(date, month = 'short') {
  return new Date(date).toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function LevelsCard() {
  return <Link className="levels-card" to="/key-levels">
    <small>Latest update · {formatDay(latest.date)}</small>
    <strong>Key Levels</strong>
    <span>Weekday game plans for SPY, QQQ, NVDA, AAPL and GOOGL</span>
    <svg aria-hidden="true" viewBox="0 0 160 110" stroke="currentColor">
      {[67, 60, 72, 80, 66, 47, 53, 42, 30, 45, 38, 21].map((y, i) =>
        <g key={i} transform={`translate(${6 + i * 13},${y})`}>
          <path d="M0 -17V18" />
          <rect x="-3.5" y="-9" width="7" height="18" fill={[2, 3, 6, 9].includes(i) ? 'none' : 'currentColor'} />
        </g>)}
    </svg>
    <b>View latest levels</b>
  </Link>;
}

function Plans({ plan, charts }) {
  return <>
    <small>{plan.session} · {plan.asOf}</small>
    {plan.note && <p className="plan-note">{plan.note}</p>}
    {[funds, stocks].map(group => {
      const available = group.filter(symbol => plan[symbol]);
      if (!available.length) return null;
      return <div key={group[0]} className={group === stocks ? 'levels-grid stock-grid' : 'levels-grid'}>
        {available.map(symbol => {
          const { price, bull, bear, wait, zones } = plan[symbol];
          return <article key={symbol}>
            <h2>{symbol}<span>${price.toFixed(2)}</span></h2>
            {charts && <PriceChart symbol={symbol} bars={charts[symbol]} price={price} zones={zones} />}
            {zones.length ? <>
              <p><b>Bull</b> {bull}</p>
              <p><b>Bear</b> {bear}</p>
              <p><b>Wait</b> {wait}</p>
              <details>
                <summary>{zones.length} {zones.length === 1 ? 'zone' : 'zones'}</summary>
                {zones.map(([low, high, label]) =>
                  <p key={low}><b>{low.toFixed(2)}–{high.toFixed(2)}</b> {label}</p>)}
              </details>
            </> : <p>No clear setup.</p>}
          </article>;
        })}
      </div>;
    })}
  </>;
}

export function KeyLevels() {
  return <main className="levels">
    <h1>Key Levels</h1>
    <p>Updated weekdays at 7:00 a.m. ET</p>
    <small>{formatDay(latest.date, 'long')} · </small><Plans plan={latest.plan} charts={chart} />
    <p className="levels-note">Confirmation requires a 5-minute close beyond the zone and a retest that holds.</p>
    <h2>Previous days</h2>
    {!previous.length && <p>Earlier plans will appear here after the next update.</p>}
    {previous.map(({ date, plan }) => <details key={date}>
      <summary>{formatDay(date)}</summary>
      <Plans plan={plan} />
    </details>)}
  </main>;
}
