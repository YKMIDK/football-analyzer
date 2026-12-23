export interface Point2D {
  x: number;
  y: number;
}

/**
 * Calcola la matrice di omografia 3x3 (row-major, 9 elementi con h[8] = 1)
 * che mappa 4 punti sorgente (video normalizzato 0..100) in 4 punti destinazione
 * (campo 2D normalizzato 0..100) tramite eliminazione di Gauss con pivoting parziale.
 */
export function computeHomography(
  src: [Point2D, Point2D, Point2D, Point2D],
  dst: [Point2D, Point2D, Point2D, Point2D],
): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) {
        pivotRow = r;
      }
    }
    if (Math.abs(M[pivotRow][col]) < 1e-10) {
      return null;
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }
    const pivot = M[col][col];
    for (let c = col; c <= n; c += 1) {
      M[col][c] /= pivot;
    }
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c += 1) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const h = M.map((row) => row[n]);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function applyHomography(h: number[], p: Point2D): Point2D | null {
  const denom = h[6] * p.x + h[7] * p.y + h[8];
  if (Math.abs(denom) < 1e-8) return null;
  const x = (h[0] * p.x + h[1] * p.y + h[2]) / denom;
  const y = (h[3] * p.x + h[4] * p.y + h[5]) / denom;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}
