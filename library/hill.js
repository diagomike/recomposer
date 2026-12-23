/* The replay graph as a shape, 100 wide and 30 high. Most of a graph is flat, so only what rises above its lowest part is drawn. */
window.hill = curve => {
  const v = [...curve ?? ''].map(c => parseInt(c, 36)/35); if (v.length < 20) return 'M0 30V24H100V30Z';
  const middle = v.slice(4, 92), low = Math.min(...middle), high = Math.max(...middle), y = x => 29 - (.1 + .9*Math.min(1, Math.max(0, (x - low)/(high - low || 1)))**1.3)*27;
  return `M0 30 L0 ${y(v[0]).toFixed(1)} ${v.map((x, i) => `L${((i + .5)*100/v.length).toFixed(2)} ${y(x).toFixed(1)}`).join(' ')} L100 ${y(v.at(-1)).toFixed(1)} L100 30Z` };
