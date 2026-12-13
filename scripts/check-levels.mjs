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
  for (const symbol of ['SPY', 'QQQ']) {
    const context = file + ' ' + symbol;
    const plan = entry[symbol];
    assert(plan && price(plan.price), context);
    const { zones, bull, bear, wait } = plan;
    assert(Array.isArray(zones) && zones.length <= 5, context);
    if (zones.length) assert([bull, bear, wait].every(nonempty), context);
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
