<script lang="ts" module>
  // 7x7 pixel grids, '#' = lit pixel.
  const ICONS = {
    plus: ['...#...', '...#...', '...#...', '#######', '...#...', '...#...', '...#...'],
    x: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
    sun: ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...'],
    moon: ['..####.', '.##....', '##.....', '##.....', '##.....', '.##....', '..####.'],
    down: ['.......', '#.....#', '##...##', '.##.##.', '..###..', '...#...', '.......'],
    bars: ['.......', '#.#####', '.......', '#.#####', '.......', '#.#####', '.......'],
  } as const;
  export type IconName = keyof typeof ICONS;
  const cells = (rows: readonly string[]) =>
    rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [{ x, y }] : [])));
</script>

<script lang="ts">
  let { name, size = 14 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">
  {#each cells(ICONS[name]) as p}<rect x={p.x} y={p.y} width="1" height="1" />{/each}
</svg>
