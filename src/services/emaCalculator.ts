export interface EmaResult {
  currentApy: number;
  ema24h: number;
  ema7d: number;
  ema30d: number;
  calculatedAt: string;
}

export class EmaCalculator {
  /**
   * Computes Exponential Moving Average for a series of values with a given smoothing period N.
   * Multiplier k = 2 / (N + 1)
   * EMA_t = Value_t * k + EMA_{t-1} * (1 - k)
   */
  calculateEma(values: number[], period: number): number {
    if (!values || values.length === 0) return 0;
    if (values.length === 1) return values[0];

    const k = 2 / (period + 1);
    let ema = values[0];

    for (let i = 1; i < values.length; i++) {
      ema = values[i] * k + ema * (1 - k);
    }

    return Number(ema.toFixed(2));
  }

  /**
   * Computes 24h, 7d, and 30d EMAs for a pool given its APY datapoint history
   */
  computePoolEma(hourlyOrDailyApySeries: number[]): EmaResult {
    if (!hourlyOrDailyApySeries || hourlyOrDailyApySeries.length === 0) {
      return {
        currentApy: 0,
        ema24h: 0,
        ema7d: 0,
        ema30d: 0,
        calculatedAt: new Date().toISOString(),
      };
    }

    const currentApy = hourlyOrDailyApySeries[hourlyOrDailyApySeries.length - 1];
    const ema24h = this.calculateEma(hourlyOrDailyApySeries, 24);
    const ema7d = this.calculateEma(hourlyOrDailyApySeries, 7);
    const ema30d = this.calculateEma(hourlyOrDailyApySeries, 30);

    return {
      currentApy,
      ema24h,
      ema7d,
      ema30d,
      calculatedAt: new Date().toISOString(),
    };
  }
}

export const emaCalculator = new EmaCalculator();
