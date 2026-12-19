export const funds = ['SPY', 'QQQ'];
const originalStocks = ['NVDA', 'AAPL', 'GOOGL'];
export const stocks = [...originalStocks, 'ANT'];

export function symbolsForDate(date) {
  if (date < '2026-12-14') return funds;
  return [...funds, ...(date < '2026-12-21' ? originalStocks : stocks)];
}
