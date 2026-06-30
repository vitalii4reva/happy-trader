import { renderHook, act } from '@testing-library/react';
import { test, expect, vi, afterEach } from 'vitest';
import { useThrottled } from './useThrottled';

afterEach(() => vi.useRealTimers());

test('emits the latest value at most once per interval', () => {
  vi.useFakeTimers();
  let value = 1;
  const { result, rerender } = renderHook(() => useThrottled(value, 100));
  expect(result.current).toBe(1);

  value = 2;
  rerender();
  value = 3;
  rerender();
  expect(result.current).toBe(1); // throttled — not yet flushed

  act(() => vi.advanceTimersByTime(100));
  expect(result.current).toBe(3); // latest value after the interval fires
});
