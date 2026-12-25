import { useState } from 'react';
import { funds, stocks, symbolsForDate } from './level-symbols.mjs';
import { Link } from 'react-router-dom';
import PriceChart from './PriceChart';
import chart from './latest-chart.json';
import './levels.css';

const entries = Object.entries(import.meta.glob('./levels/*.json', { eager: true, import: 'default' }))
  .map(([path, plan]) => ({ date: path.split('/').pop().slice(0, 10), plan }))
  .sort((a, b) => b.date.localeCompare(a.date));
const [latest, ...previous] = entries;
const symbols = symbolsForDate(latest.date);
const tickerList = new Intl.ListFormat('en-GB').format(symbols);

function formatDay(date, month = 'short') {
  return new Date(date).toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function LevelsCard() {
  return <Link className="levels-card" to="/key-levels">
    <small>Latest update · {formatDay(latest.date)}</small>
    <strong>Key Levels</strong>
    <span>Weekday game plans for {tickerList}</span>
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

function Plans({ plan, active, mode }) {
  return <>
    {!active && <small>{plan.session} · {plan.asOf}</small>}
    {plan.note && <p className="plan-note">{plan.note}</p>}
    {[funds, stocks].map(group => {
      const available = group.filter(symbol => plan[symbol] && (!active || active === symbol));
      if (!available.length) return null;
      return <div key={group[0]} className={active ? 'levels-grid current-plan' : group === stocks && available.length === 3 ? 'levels-grid stock-grid' : 'levels-grid'}>
        {available.map(symbol => {
          const { price, bull, bear, wait, zones, bias, reason } = plan[symbol];
          const rows = {
            bull: <p key="bull"><b className="bull-label">↗ Bull</b> {bull}</p>,
            bear: <p key="bear"><b className="bear-label">↘ Bear</b> {bear}</p>,
            wait: wait && <p key="wait"><b>Wait</b> {wait}</p>,
          };
          const order = bias === 'bearish' ? ['bear', 'bull', 'wait']
            : bias === 'neutral' ? ['wait', 'bull', 'bear'] : ['bull', 'bear', 'wait'];
          return <article key={symbol}>
            <h2>
              <span>{symbol}{bias &&
                <span className={`bias-badge ${bias === 'neutral' ? 'neutral-label' : bias === 'bullish' ? 'bull-label' : 'bear-label'}`}>{bias.toUpperCase()}</span>}
              </span>
              <span>${price.toFixed(2)}</span>
            </h2>
            {reason && <p className="structure-reason">{reason}</p>}
            {active && <PriceChart symbol={symbol} bars={chart[symbol]} plan={plan[symbol]} mode={mode} />}
            {zones.length ? <>
              {order.map(side => rows[side])}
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

function Choices({ label, options, value, onChange }) {
  return <div className="level-choices" role="group" aria-label={label}>
    {options.map(option => <button key={option} type="button" aria-pressed={value === option}
      onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

export function KeyLevels() {
  const [symbol, setSymbol] = useState('SPY');
  const [mode, setMode] = useState('Both');
  return <main className="levels">
    <div className="level-heading">
      <h1>Key Levels</h1>
      <Choices label="Chart paths" options={['Both', 'Bull', 'Bear']} value={mode} onChange={setMode} />
    </div>
    <p>Updated weekdays at 8:00 a.m. ET</p>
    <small>{formatDay(latest.date, 'long')} · {latest.plan.session} · {latest.plan.asOf}</small>
    <Choices label="Ticker" options={symbols} value={symbol} onChange={setSymbol} />
    <Plans plan={latest.plan} active={symbol} mode={mode} />
    <p className="levels-note"> {latest.plan[symbol].setup === 'support' || latest.plan[symbol].setup === 'resistance'
      ? 'For a bounce or rejection, look for a 5-minute close back outside the zone. For a break, wait for a close through the zone and a retest.'
      : 'Confirmation requires a 5-minute close beyond the zone and a retest that holds.'}</p>
    <h2>Previous days</h2>
    {!previous.length && <p>Earlier plans will appear here after the next update.</p>}
    {previous.map(({ date, plan }) => <details key={date}>
      <summary>{formatDay(date)}</summary>
      <Plans plan={plan} />
    </details>)}
  </main>;
}
