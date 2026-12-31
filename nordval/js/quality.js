// Graphics presets.
export const QUALITY = {
  low: { label: 'LOW', px: 1, maxPx: 1.6, post: false, msaa: 0, ao: 0, mb: 0, shadow: 1024, shadowExt: 34, lod: .55, treeNear: 36, treeFar: 750, treeSpacing: 8.8, grass: 7000, grassR: 26, flowers: 0, sh: 0, traffic: 5, aniso: 4 },
  medium: { label: 'MEDIUM', px: 1, maxPx: 1.5, out: 3, post: true, msaa: 4, ao: 1, ssr: 15, mb: 6, shadow: 1536, shadowExt: 42, lod: .8, treeNear: 64, treeFar: 1100, treeSpacing: 7.4, grass: 34000, grassR: 42, flowers: 900, sh: 8, traffic: 8, aniso: 8 },
  high: { label: 'HIGH', px: 1, maxPx: 1.8, out: 3, post: true, msaa: 4, ao: 1, ssr: 22, mb: 9, shadow: 2048, shadowExt: 55, lod: 1, treeNear: 85, treeFar: 1600, treeSpacing: 6.5, grass: 72000, grassR: 60, flowers: 2600, sh: 14, traffic: 12, aniso: 8 },
  ultra: { label: 'ULTRA', px: 1.25, maxPx: 2, out: 3, post: true, msaa: 4, ao: 2, ssr: 30, mb: 14, shadow: 4096, shadowExt: 70, lod: 1.5, treeNear: 125, treeFar: 2300, treeSpacing: 6.0, grass: 130000, grassR: 78, flowers: 4500, sh: 20, traffic: 16, aniso: 16 },
};
