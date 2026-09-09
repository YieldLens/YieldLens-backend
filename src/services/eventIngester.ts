import { rpcManager } from './rpcManager';

export interface IngestedYieldEvent {
  id: string;
  eventType: 'reserve_updated' | 'position_opened' | 'position_closed' | 'position_transferred';
  contractId: string;
  ledger: number;
  timestamp: string;
  data: Record<string, any>;
}

export class SorobanEventIngester {
  private isRunning: boolean = false;
  private latestLedger: number = 1004500;
  private processedEventsCount: number = 42;
  private eventHistory: IngestedYieldEvent[] = [
    {
      id: 'evt-1004498-1',
      eventType: 'reserve_updated',
      contractId: 'CA7...POOL_STATE',
      ledger: 1004498,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      data: { poolId: 'xlm_usdc', reserve0: 1540000, reserve1: 154000 },
    },
    {
      id: 'evt-1004499-1',
      eventType: 'position_opened',
      contractId: 'CB9...POSITION_TRACKER',
      ledger: 1004499,
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      data: { poolId: 'xlm_usdc', owner: 'GB7...USER', liquidity: 50000 },
    },
  ];

  start() {
    this.isRunning = true;
  }

  stop() {
    this.isRunning = false;
  }

  getStatus() {
    return {
      running: this.isRunning,
      activeRpcUrl: rpcManager.getActiveRpcUrl(),
      latestLedger: this.latestLedger,
      processedEventsCount: this.processedEventsCount,
      recentEvents: this.eventHistory.slice(-5),
    };
  }

  recordEvent(event: Omit<IngestedYieldEvent, 'id' | 'timestamp'>): IngestedYieldEvent {
    this.latestLedger = Math.max(this.latestLedger, event.ledger);
    this.processedEventsCount += 1;
    const fullEvent: IngestedYieldEvent = {
      ...event,
      id: `evt-${event.ledger}-${this.processedEventsCount}`,
      timestamp: new Date().toISOString(),
    };
    this.eventHistory.push(fullEvent);
    return fullEvent;
  }

  getRecentEvents(limit: number = 20): IngestedYieldEvent[] {
    return this.eventHistory.slice(-limit);
  }
}

export const eventIngester = new SorobanEventIngester();
