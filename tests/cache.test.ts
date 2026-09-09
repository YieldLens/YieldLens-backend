import { describe, it, expect, beforeEach } from 'vitest';
import { CacheService } from '../src/services/cache';

describe('TTL Cache Service', () => {
  let testCache: CacheService;

  beforeEach(() => {
    testCache = new CacheService();
  });

  it('should store and retrieve cached values', async () => {
    await testCache.set('key1', { apy: 22.4 });
    const val = await testCache.get<{ apy: number }>('key1');
    expect(val?.apy).toBe(22.4);
  });

  it('should delete keys when requested', async () => {
    await testCache.set('key2', 'data');
    await testCache.del('key2');
    const val = await testCache.get('key2');
    expect(val).toBeNull();
  });

  it('should expire keys after TTL passes', async () => {
    // Set 0.05 second TTL
    await testCache.set('key3', 'fast_expire', 0.05);
    await new Promise((r) => setTimeout(r, 80));
    const val = await testCache.get('key3');
    expect(val).toBeNull();
  });
});
