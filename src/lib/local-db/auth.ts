import { localDB } from './storage';
import { ensureSeedData, DEFAULT_OWNER_USER_ID, DEFAULT_TENANT_ID } from './seed';

const SESSION_KEY = 'zeger_offline_auth_session_v1';
const SIGNED_OUT_KEY = 'zeger_offline_signed_out_v1';

type AuthCallback = (event: string, session: any) => void;
const authListeners = new Set<AuthCallback>();

function buildSession(user: { id: string; email: string; user_metadata?: Record<string, any> }) {
  return {
    access_token: `offline-token-${user.id}`,
    refresh_token: `offline-refresh-${user.id}`,
    token_type: 'bearer',
    expires_in: 3600 * 24 * 365,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 365,
    user: {
      id: user.id,
      email: user.email,
      app_metadata: { provider: 'offline', providers: ['offline'] },
      user_metadata: user.user_metadata || {},
      aud: 'authenticated',
      role: 'authenticated',
      created_at: new Date().toISOString(),
    },
  };
}

function getStoredSession(): any | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredSession(session: any | null) {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.removeItem(SIGNED_OUT_KEY);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

function emitAuth(event: string, session: any) {
  authListeners.forEach((cb) => {
    try {
      cb(event, session);
    } catch {
      // ignore
    }
  });
}

export const localAuth = {
  async getSession() {
    await ensureSeedData();
    let session = getStoredSession();
    const explicitlySignedOut = localStorage.getItem(SIGNED_OUT_KEY) === '1';

    if (!session && !explicitlySignedOut) {
      // Auto-login as local Owner on fresh offline device
      const profiles = localDB.getTable('profiles');
      const owner = profiles.find((p) => p.role === 'ho_admin') || profiles[0];
      if (owner) {
        session = buildSession({
          id: owner.user_id || DEFAULT_OWNER_USER_ID,
          email: owner.email || 'owner@toko.local',
          user_metadata: { full_name: owner.full_name, tenant_id: DEFAULT_TENANT_ID },
        });
        setStoredSession(session);
      }
    }
    return { data: { session }, error: null };
  },

  async getUser() {
    const { data } = await this.getSession();
    return { data: { user: data.session?.user ?? null }, error: null };
  },

  async signInWithPassword({ email, password }: { email: string; password?: string }) {
    await ensureSeedData();
    const profiles = localDB.getTable('profiles');
    const cleanEmail = String(email || '').trim().toLowerCase();
    const found = profiles.find(
      (p) =>
        String(p.email || '').toLowerCase() === cleanEmail ||
        String(p.full_name || '').toLowerCase() === cleanEmail
    );

    if (!found) {
      return { data: { user: null, session: null }, error: { message: 'Akun tidak ditemukan di perangkat ini' } };
    }

    const expectedSecret = found.password_hash || found.pos_pin_hash;
    if (expectedSecret && password && String(expectedSecret) !== String(password)) {
      return { data: { user: null, session: null }, error: { message: 'Email atau password salah' } };
    }

    const session = buildSession({
      id: found.user_id || found.id,
      email: found.email || cleanEmail,
      user_metadata: { full_name: found.full_name, tenant_id: found.tenant_id || DEFAULT_TENANT_ID },
    });
    setStoredSession(session);
    emitAuth('SIGNED_IN', session);
    return { data: { user: session.user, session }, error: null };
  },

  async signUp({ email, password, options }: { email: string; password?: string; options?: any }) {
    await ensureSeedData();
    const profiles = localDB.getTable('profiles');
    const cleanEmail = String(email || '').trim().toLowerCase();
    const existing = profiles.find((p) => String(p.email || '').toLowerCase() === cleanEmail);
    if (existing) {
      return this.signInWithPassword({ email: cleanEmail, password });
    }

    const userId = `user-${Date.now()}`;
    const branch = localDB.getTable('branches')[0];
    const newProfile = {
      id: `prof-${Date.now()}`,
      user_id: userId,
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: branch?.id || null,
      full_name: options?.data?.full_name || cleanEmail.split('@')[0],
      email: cleanEmail,
      role: options?.data?.role || 'ho_admin',
      password_hash: password || null,
      pos_pin_hash: '1234',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    await localDB.setTable('profiles', [...profiles, newProfile]);

    const session = buildSession({
      id: userId,
      email: cleanEmail,
      user_metadata: options?.data || {},
    });
    setStoredSession(session);
    emitAuth('SIGNED_IN', session);
    return { data: { user: session.user, session }, error: null };
  },

  async signOut() {
    localStorage.setItem(SIGNED_OUT_KEY, '1');
    setStoredSession(null);
    emitAuth('SIGNED_OUT', null);
    return { error: null };
  },

  async updateUser(attrs: { email?: string; password?: string; data?: Record<string, any> }) {
    const session = getStoredSession();
    if (!session) return { data: { user: null }, error: { message: 'Not authenticated' } };
    const updatedUser = {
      ...session.user,
      email: attrs.email || session.user.email,
      user_metadata: { ...session.user.user_metadata, ...(attrs.data || {}) },
    };
    const nextSession = { ...session, user: updatedUser };
    setStoredSession(nextSession);
    emitAuth('USER_UPDATED', nextSession);
    return { data: { user: updatedUser }, error: null };
  },

  async resetPasswordForEmail(_email: string) {
    return { data: {}, error: null };
  },

  onAuthStateChange(callback: AuthCallback) {
    authListeners.add(callback);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            authListeners.delete(callback);
          },
        },
      },
    };
  },

  admin: {
    async getUserById(userId: string) {
      await ensureSeedData();
      const profiles = localDB.getTable('profiles');
      const found = profiles.find((p) => p.user_id === userId || p.id === userId);
      return {
        data: {
          user: found
            ? { id: found.user_id || found.id, email: found.email || '', user_metadata: { full_name: found.full_name } }
            : null,
        },
        error: null,
      };
    },

    async listUsers() {
      await ensureSeedData();
      const profiles = localDB.getTable('profiles');
      return {
        data: {
          users: profiles.map((p) => ({
            id: p.user_id || p.id,
            email: p.email || '',
            user_metadata: { full_name: p.full_name },
          })),
        },
        error: null,
      };
    },

    async deleteUser(userId: string) {
      await ensureSeedData();
      const profiles = localDB.getTable('profiles');
      const next = profiles.filter((p) => p.user_id !== userId && p.id !== userId);
      await localDB.setTable('profiles', next);
      return { data: { user: null }, error: null };
    },

    async updateUserById(userId: string, attrs: { email?: string; password?: string; user_metadata?: Record<string, any> }) {
      await ensureSeedData();
      const profiles = localDB.getTable('profiles');
      const now = new Date().toISOString();
      const next = profiles.map((p) =>
        p.user_id === userId || p.id === userId
          ? {
              ...p,
              email: attrs.email ?? p.email,
              password_hash: attrs.password ?? p.password_hash,
              full_name: attrs.user_metadata?.full_name ?? p.full_name,
              updated_at: now,
            }
          : p
      );
      await localDB.setTable('profiles', next);
      return { data: { user: next.find((p) => p.user_id === userId || p.id === userId) || null }, error: null };
    },

    async createUser(attrs: { email: string; password?: string; user_metadata?: Record<string, any> }) {
      return localAuth.signUp({ email: attrs.email, password: attrs.password, options: { data: attrs.user_metadata } });
    },
  },
};

