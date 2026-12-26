import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { CfdDisplayPayload, CfdLiveState } from './customer-display';

const RELAY_URL =
  import.meta.env.VITE_REALTIME_RELAY_URL || 'https://kfdnckvfcrxsarnjirhs.supabase.co';
const RELAY_KEY =
  import.meta.env.VITE_REALTIME_RELAY_KEY || 'sb_publishable_rQzVmccvfL5-bUg6MHWr5w_vqfgj3ez';

let _relayClient: SupabaseClient | null = null;

export function getRealtimeRelay(): SupabaseClient | null {
  if (!RELAY_URL || !RELAY_KEY) return null;
  if (!_relayClient) {
    _relayClient = createClient(RELAY_URL, RELAY_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 10 } },
    });
  }
  return _relayClient;
}

export const cfdRelayTopic = (pairCode: string) => `cfd-lite-${pairCode.trim().toUpperCase()}`;
export const kdsRelayTopic = (kdsToken: string) => `kds-lite-${kdsToken.trim().toUpperCase()}`;

export interface CfdRelayPacket {
  state: CfdLiveState;
  config?: Partial<CfdDisplayPayload>;
}

export interface KdsRelaySyncPacket {
  branch_id: string;
  branch_name: string;
  tickets: any[];
  recent: any[];
  at: string;
}

export interface KdsRelayActionPacket {
  type: 'status' | 'item';
  ticket_id: string;
  status?: string;
  item_id?: string;
  is_done?: boolean;
}

export function createRelayChannel(topic: string): RealtimeChannel | null {
  const client = getRealtimeRelay();
  if (!client) return null;
  return client.channel(topic, { config: { broadcast: { self: false, ack: false } } });
}

export function removeRelayChannel(ch: RealtimeChannel | null) {
  if (!ch || !_relayClient) return;
  try {
    void _relayClient.removeChannel(ch);
  } catch {
    // ignore cleanup errors
  }
}
