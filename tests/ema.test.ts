import { describe, it, expect } from 'vitest';
import { emaCalculator } from '../src/services/emaCalculator';

describe('EMA APY Calculation Engine', () => {
  it('should calculate correct EMA for constant series', () => {
    const series = [15, 15, 15, 15];
    const ema = emaCalculator.calculateEma(series, 7);
    expect(ema).toBe(15);
  });

  it('should smooth sudden volume / APY spikes', () => {
    const normal = [10, 10, 10, 10, 10];
    const spike = [10, 10, 10, 10, 100]; // 10x surge
    const normalEma = emaCalculator.calculateEma(normal, 7);
    const spikeEma = emaCalculator.calculateEma(spike, 7);

    expect(normalEma).toBe(10);
    expect(spikeEma).toBeLessThan(100);
    expect(spikeEma).toBeGreaterThan(10);
  });

  it('should compute comprehensive pool EMA metrics', () => {
    const history = [12.5, 13.0, 14.2, 13.8, 15.1, 14.9, 15.5];
    const result = emaCalculator.computePoolEma(history);

    expect(result.currentApy).toBe(15.5);
    expect(result.ema7d).toBeGreaterThan(12);
    expect(result.ema24h).toBeGreaterThan(12);
    expect(result.calculatedAt).toBeDefined();
  });
});
