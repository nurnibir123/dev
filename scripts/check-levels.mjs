import { symbolsForDate } from '../src/level-symbols.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const folder = new URL('../src/levels/', import.meta.url);
const files = readdirSync(folder).filter(name => name.endsWith('.json'));
assert(files.length, 'Missing Key Levels entries');
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const price = value => Number.isFinite(value) && value > 0;

for (const file of files) {
  const date = file.slice(0, -5);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().startsWith(date), file);
  const entry = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
  assert(nonempty(entry.session) && nonempty(entry.asOf), file);
  for (const symbol of symbolsForDate(date)) {
    const context = file + ' ' + symbol;
    const plan = entry[symbol];
    assert(plan && price(plan.price), context);
    if (date >= '2026-12-16') {
      assert(['bullish', 'bearish', 'neutral'].includes(plan.bias), context + ' invalid bias');
      assert(nonempty(plan.reason) && plan.reason.length <= 48 && !/[<>\r\n]/.test(plan.reason),
        context + ' needs a plain structure reason up to 48 characters');
    }
    const { zones, bull, bear, wait } = plan;
    assert(Array.isArray(zones) && zones.length <= 5, context);
    if (zones.length) assert([bull, bear].every(nonempty) && typeof wait === 'string', context);
    const single = plan.setup === 'support' || plan.setup === 'resistance';
    if (plan.setup !== undefined) {
      assert.equal(plan.setup, { bullish: 'support', bearish: 'resistance', neutral: 'breakout' }[plan.bias], context);
      if (single && plan.paths?.bull && plan.paths?.bear) {
        assert(zones.some(([lo, hi]) => lo === plan.paths.bear[0] && hi === plan.paths.bull[0]),
          context + ' both paths must use the same zone');
      }
    }
    if (date >= '2026-12-14') {
      for (const side of ['bull', 'bear']) {
        const path = plan.paths?.[side];
        const continuation = symbol === 'ANT' && side === 'bull' && path?.[1] === null;
        assert(path === null || (Array.isArray(path) && path.length === 2 &&
          price(path[0]) && (price(path[1]) || continuation)),
          context + ' needs ' + side + ' [trigger, target] or null');
        if (!path) continue;
        const [trigger, target] = path;
        const numbers = (plan[side].match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
        if (continuation) {
          assert(trigger === zones[0]?.[1] && numbers.includes(trigger),
            context + ' continuation needs the top zone edge in the bull plan');
          continue;
        }
        const up = side === 'bull';
        const index = zones.findIndex(z => z[up ? 1 : 0] === trigger);
        if (single) {
          assert(index >= 0 && (plan.setup === 'support' ? zones[index][0] <= plan.price : zones[index][1] >= plan.price),
            context + ' invalid decision zone');
          assert.equal(target, zones[index + (up ? -1 : 1)]?.[up ? 0 : 1], context + ' use the adjacent target');
        }
        assert(up ? (single || plan.price <= trigger) && trigger < target : (single || plan.price >= trigger) && trigger > target,
          context + ' invalid ' + side + ' direction');
        assert(zones.some(z => z[up ? 1 : 0] === trigger) && zones.some(z => z[up ? 0 : 1] === target),
          context + ' path must use the breakout edge and the facing target edge');
        assert(numbers.includes(trigger) && numbers.includes(target), context + ' path disagrees with plan');
      }
    }
    let ceiling = Infinity;
    for (const zone of zones) {
      assert(Array.isArray(zone) && zone.length === 3, context);
      const [low, high, label] = zone;
      assert(price(low) && price(high) && low < high && high < ceiling && nonempty(label),
        context + ' requires distinct zones ordered highest first');
      ceiling = low;
    }
  }
}

// Only the latest entry gets chart data. Exchange closures can leave gaps.
const chart = JSON.parse(readFileSync(new URL('../latest-chart.json', folder), 'utf8'));
assert.equal(chart.date + '.json', files.sort().at(-1), 'Chart must match the newest plan');
const eastern = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
for (const symbol of symbolsForDate(chart.date)) {
  const bars = chart[symbol];
  assert(Array.isArray(bars) && bars.length === 48, symbol + ' needs 48 hourly bars');
  let previous = 0;
  for (const bar of bars) {
    assert(Array.isArray(bar) && bar.length === 5, symbol);
    const [time, open, high, low, close] = bar;
    assert(Number.isSafeInteger(time) && time - previous >= 3600, symbol + ' timestamps out of order');
    assert([open, high, low, close].every(price) && low <= Math.min(open, close)
      && high >= Math.max(open, close), symbol + ' invalid candle');
    previous = time;
  }
  assert.equal(eastern.format(previous * 1000), chart.date, symbol + ' stale chart');
}
