import { createLocalSupabaseClient } from '@/lib/local-db';

// Local-First Offline Engine (IndexedDB + Google Drive Auto-Sync)
// Zero backend/database server cost for developer.
export const supabase = createLocalSupabaseClient();
