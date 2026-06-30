import type { MosaicNode } from 'react-mosaic-component';

/** Flatten a mosaic tree to its leaf ids (widget ids), left-to-right. */
export function leavesOf(tree: MosaicNode<string> | null): string[] {
  if (tree == null) return [];
  if (typeof tree === 'string') return [tree];
  return [...leavesOf(tree.first), ...leavesOf(tree.second)];
}

/**
 * Build a balanced mosaic tree from leaf ids, alternating row/column splits by
 * depth so new widgets land in a tidy grid (~3-per-row feel) rather than one
 * long strip. Order of leaves is preserved.
 */
export function balancedTree(leaves: string[], depth = 0): MosaicNode<string> | null {
  if (leaves.length === 0) return null;
  if (leaves.length === 1) return leaves[0];
  const mid = Math.ceil(leaves.length / 2);
  return {
    direction: depth % 2 === 0 ? 'row' : 'column',
    first: balancedTree(leaves.slice(0, mid), depth + 1)!,
    second: balancedTree(leaves.slice(mid), depth + 1)!,
  };
}
