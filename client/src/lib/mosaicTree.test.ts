import { test, expect } from 'vitest';
import type { MosaicParent } from 'react-mosaic-component';
import { balancedTree, leavesOf } from './mosaicTree';

test('balancedTree of no leaves is null', () => {
  expect(balancedTree([])).toBeNull();
});

test('balancedTree of one leaf is the bare id', () => {
  expect(balancedTree(['a'])).toBe('a');
});

test('balancedTree of two leaves splits as a row', () => {
  expect(balancedTree(['a', 'b'])).toEqual({ direction: 'row', first: 'a', second: 'b' });
});

test('balancedTree alternates direction by depth (grid feel)', () => {
  const t = balancedTree(['a', 'b', 'c', 'd']) as MosaicParent<string>;
  expect(t.direction).toBe('row');
  expect((t.first as MosaicParent<string>).direction).toBe('column');
  expect((t.second as MosaicParent<string>).direction).toBe('column');
});

test('leavesOf round-trips balancedTree preserving order', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  expect(leavesOf(balancedTree(ids))).toEqual(ids);
});

test('leavesOf of null is empty', () => {
  expect(leavesOf(null)).toEqual([]);
});
