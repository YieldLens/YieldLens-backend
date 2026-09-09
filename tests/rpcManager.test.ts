import { describe, it, expect } from 'vitest';
import { RpcFallbackManager } from '../src/services/rpcManager';

describe('Soroban RPC Connection and Fallback Manager', () => {
  it('should initialize with primary healthy RPC node', () => {
    const manager = new RpcFallbackManager();
    const active = manager.getActiveNode();
    expect(active.isHealthy).toBe(true);
    expect(active.url).toContain('stellar.org');
  });

  it('should trigger automatic failover after repeated failures', () => {
    const manager = new RpcFallbackManager();
    const firstUrl = manager.getActiveRpcUrl();

    manager.markFailure(firstUrl);
    manager.markFailure(firstUrl);
    manager.markFailure(firstUrl); // 3 failures triggers failover

    const newUrl = manager.getActiveRpcUrl();
    expect(newUrl).not.toBe(firstUrl);
  });
});
