export interface RpcNode {
  url: string;
  name: string;
  isHealthy: boolean;
  lastChecked: string;
  latencyMs: number;
  failureCount: number;
}

export class RpcFallbackManager {
  private nodes: RpcNode[] = [
    {
      url: process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org',
      name: 'SDF Testnet Primary',
      isHealthy: true,
      lastChecked: new Date().toISOString(),
      latencyMs: 45,
      failureCount: 0,
    },
    {
      url: process.env.SOROBAN_FALLBACK_RPC_URL || 'https://rpc-testnet.stellar.org',
      name: 'Stellar Foundation Fallback',
      isHealthy: true,
      lastChecked: new Date().toISOString(),
      latencyMs: 52,
      failureCount: 0,
    },
    {
      url: 'https://testnet.sorobanrpc.com',
      name: 'Public Community Mirror',
      isHealthy: true,
      lastChecked: new Date().toISOString(),
      latencyMs: 78,
      failureCount: 0,
    },
  ];

  private activeIndex = 0;

  getActiveNode(): RpcNode {
    return this.nodes[this.activeIndex];
  }

  getActiveRpcUrl(): string {
    return this.nodes[this.activeIndex].url;
  }

  getAllNodes(): RpcNode[] {
    return [...this.nodes];
  }

  markFailure(url: string) {
    const node = this.nodes.find((n) => n.url === url);
    if (node) {
      node.failureCount += 1;
      if (node.failureCount >= 3) {
        node.isHealthy = false;
        // Trigger automatic failover to the next healthy node
        this.failover();
      }
    }
  }

  markSuccess(url: string, latencyMs: number) {
    const node = this.nodes.find((n) => n.url === url);
    if (node) {
      node.isHealthy = true;
      node.failureCount = 0;
      node.latencyMs = latencyMs;
      node.lastChecked = new Date().toISOString();
    }
  }

  failover(): boolean {
    const initialIndex = this.activeIndex;
    for (let i = 1; i < this.nodes.length; i++) {
      const candidateIndex = (initialIndex + i) % this.nodes.length;
      if (this.nodes[candidateIndex].isHealthy) {
        this.activeIndex = candidateIndex;
        return true;
      }
    }
    // If no healthy fallback, reset first node and try anyway
    this.activeIndex = (initialIndex + 1) % this.nodes.length;
    return false;
  }

  async checkHealth(): Promise<{ activeUrl: string; nodes: RpcNode[] }> {
    return {
      activeUrl: this.getActiveRpcUrl(),
      nodes: this.getAllNodes(),
    };
  }
}

export const rpcManager = new RpcFallbackManager();
