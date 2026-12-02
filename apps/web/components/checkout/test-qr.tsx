/**
 * A QR-style picture for the test gateway, drawn from the payment details. It is not a scannable code:
 * a real gateway supplies the real UPI QR.
 */
export function TestQr({ payload, size = 176 }: { payload: string; size?: number }) {
  const n = 25;
  let seed = 2166136261;
  for (const ch of payload) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const finder = (x: number, y: number) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const cells: string[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && next() > 0.52) cells.push(`M${x} ${y}h1v1h-1z`);
  const eye = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} role="img" aria-label="Test UPI QR code" shapeRendering="crispEdges">
    <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
    <path d={cells.join("") + eye(0, 0) + eye(n - 7, 0) + eye(0, n - 7)} fill="#1f1b18" fillRule="evenodd" />
  </svg>;
}
