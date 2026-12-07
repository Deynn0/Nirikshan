import React, { useMemo } from 'react';

const SIZE = 21;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintFinder(modules: boolean[][], ox: number, oy: number) {
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const edge = x === 0 || y === 0 || x === 6 || y === 6;
      const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      modules[oy + y][ox + x] = edge || core;
    }
  }
}

/** Crisp synthetic QR mark. No QR library is installed, so this is test-pattern geometry, not a scannable payload. */
export const SyntheticQrCode: React.FC<{
  className?: string;
  certNo?: string;
  seed?: number;
}> = ({ className, certNo = 'FSC/KLP/2026/0233', seed = 0xf5c0233 }) => {
  const modules = useMemo(() => {
    const rand = mulberry32(seed);
    const grid = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => false));
    paintFinder(grid, 0, 0);
    paintFinder(grid, SIZE - 7, 0);
    paintFinder(grid, 0, SIZE - 7);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const inFinder =
          (x < 8 && y < 8) || (x > SIZE - 9 && y < 8) || (x < 8 && y > SIZE - 9);
        if (inFinder) continue;
        if (x === 6 || y === 6) {
          grid[y][x] = (x + y) % 2 === 0;
          continue;
        }
        grid[y][x] = rand() > 0.54;
      }
    }
    return grid;
  }, [seed]);

  const cell = 4;
  const quiet = 4;
  const dim = SIZE * cell + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${dim} ${dim}`}
      className={className}
      role="img"
      aria-label={`Synthetic QR code for certificate ${certNo}`}
    >
      <rect width={dim} height={dim} fill="#ffffff" />
      {modules.map((row, y) =>
        row.map((on, x) =>
          on ? (
            <rect
              key={`${x}-${y}`}
              x={quiet + x * cell}
              y={quiet + y * cell}
              width={cell}
              height={cell}
              fill="#1c1622"
            />
          ) : null,
        ),
      )}
    </svg>
  );
};
