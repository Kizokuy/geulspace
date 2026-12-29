// Closed-circle Google Sign-In & cloud sync via Supabase Auth + RLS whitelist
// Note: sb_publishable_... key is public-safe ONLY when paired with supabase/setup.sql RLS policies.
window.GEUL_SUPABASE_CONFIG = {
  url: 'https://ekpigbzpfkjnnklfyuqn.supabase.co',
  anonKey: 'sb_publishable_KM_UWhej3TLFbVSjwMWElw_oysZ0OS-'
};

window.GeulAuth = (function () {
  const CFG_KEY = 'geulspace_supabase_cfg_v1';
  let client = null;
  let session = null;
  let whitelisted = false;
  let isAdmin = false;
  let checking = true;
  let listeners = [];
  let pushTimer = null;

  function getConfig() {
    // Allow optional override from localStorage, default to embedded project config
    const globalCfg = window.GEUL_SUPABASE_CONFIG || {};
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        url: (saved.url || globalCfg.url || '').trim(),
        anonKey: (saved.anonKey || globalCfg.anonKey || '').trim()
      };
    } catch {
      return { url: (globalCfg.url || '').trim(), anonKey: (globalCfg.anonKey || '').trim() };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(CFG_KEY, JSON.stringify({
      url: (cfg.url || '').trim().replace(/\/+$/, ''),
      anonKey: (cfg.anonKey || '').trim()
    }));
    client = null;
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.anonKey);
  }

  function onChange(cb) {
    listeners.push(cb);
  }

  function emit() {
    const info = getStatus();
    listeners.forEach((cb) => { try { cb(info); } catch {} });
  }

  function getStatus() {
    return {
      configured: isConfigured(),
      checking,
      signedIn: Boolean(session && session.user && whitelisted),
      email: session?.user?.email || null,
      whitelisted,
      isAdmin
    };
  }

  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Не удалось загрузить Supabase SDK'));
      document.head.appendChild(s);
    });
  }

  async function ensureClient() {
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) return null;
    if (client) return client;
    await loadSdk();
    client = window.supabase.createClient(cfg.url, cfg.anonKey);
    client.auth.onAuthStateChange(async (_evt, newSession) => {
      session = newSession;
      if (session?.user) {
        await verifyWhitelistAndPull();
      } else {
        whitelisted = false;
        isAdmin = false;
        emit();
      }
    });
    return client;
  }

  async function verifyWhitelistAndPull() {
    if (!client || !session?.user) {
      checking = false;
      return false;
    }
    checking = true;
    emit();
    const { data, error } = await client.rpc('is_whitelisted');
    checking = false;
    if (error || data !== true) {
      whitelisted = false;
      isAdmin = false;
      const email = session.user.email || '';
      await client.auth.signOut();
      session = null;
      emit();
      window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason: error ? error.message : '' } }));
      return false;
    }
    whitelisted = true;
    try {
      const adm = await client.rpc('is_admin');
      isAdmin = Boolean(!adm.error && adm.data === true);
    } catch {
      isAdmin = false;
    }
    emit();
    await pullState();
    return true;
  }

  // Re-check whitelist access whenever user returns to an open tab
  async function recheckAccessSilently() {
    if (!client || !session?.user) return;
    try {
      const { data, error } = await client.rpc('is_whitelisted');
      if (error || data !== true) {
        whitelisted = false;
        isAdmin = false;
        const email = session.user.email || '';
        await client.auth.signOut();
        session = null;
        emit();
        window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason: error ? error.message : 'Доступ отозван' } }));
      }
    } catch {}
  }

  let visibilityBound = false;
  function bindVisibilityRecheck() {
    if (visibilityBound) return;
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') recheckAccessSilently();
    });
  }

  async function init() {
    bindVisibilityRecheck();
    if (!isConfigured()) {
      checking = false;
      emit();
      return;
    }
    checking = true;
    emit();
    try {
      const c = await ensureClient();
      const { data } = await c.auth.getSession();
      session = data?.session || null;
      if (session?.user) {
        await verifyWhitelistAndPull();
      } else {
        checking = false;
        emit();
      }
    } catch {
      checking = false;
      emit();
    }
  }

  async function signInWithGoogle() {
    const c = await ensureClient();
    if (!c) throw new Error('Сначала укажите Supabase URL и Anon Key.');
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await c.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
    session = null;
    whitelisted = false;
    isAdmin = false;
    emit();
  }

  // Admin-only whitelist management (enforced by Supabase RLS public.is_admin())
  async function listWhitelist() {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const { data, error } = await client
      .from('whitelist')
      .select('email, note, added_at')
      .order('added_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function addWhitelistEmail(email, note) {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const clean = String(email || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) throw new Error('Введите корректный email');
    const { error } = await client
      .from('whitelist')
      .upsert({ email: clean, note: (note || '').trim() || null });
    if (error) throw error;
    return clean;
  }

  async function removeWhitelistEmail(email) {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const clean = String(email || '').trim().toLowerCase();
    const { error } = await client.from('whitelist').delete().eq('email', clean);
    if (error) throw error;
    return clean;
  }

  async function pullState() {
    if (!client || !session?.user || !whitelisted) return null;
    const { data, error } = await client
      .from('user_state')
      .select('drafts, history, custom_tasks, updated_at')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error || !data) return null;
    window.dispatchEvent(new CustomEvent('geul:cloud-pulled', { detail: data }));
    return data;
  }

  function schedulePush(payload) {
    if (!client || !session?.user || !whitelisted) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      try {
        await client.from('user_state').upsert({
          user_id: session.user.id,
          email: session.user.email || null,
          drafts: payload.drafts || {},
          history: payload.history || {},
          custom_tasks: payload.customTasks || [],
          updated_at: new Date().toISOString()
        });
      } catch {}
    }, 1200);
  }

  // Shared server-side cache of AI Hanja explanations (0 tokens on repeat for ALL whitelisted users!)
  async function getSharedHanjaNote(hanjaChar) {
    if (!client || !session?.user || !whitelisted || !hanjaChar) return null;
    try {
      const { data, error } = await client
        .from('hanja_notes')
        .select('hanja, hangul, meaning, ai_md, updated_at')
        .eq('hanja', hanjaChar)
        .maybeSingle();
      if (error || !data?.ai_md) return null;
      return data;
    } catch {
      return null;
    }
  }

  async function saveSharedHanjaNote(entry, aiMd) {
    if (!client || !session?.user || !whitelisted || !entry?.hanja || !aiMd) return false;
    try {
      const { error } = await client.from('hanja_notes').upsert({
        hanja: entry.hanja,
        hangul: entry.hangul || null,
        meaning: entry.meaning || null,
        ai_md: aiMd,
        updated_at: new Date().toISOString()
      });
      return !error;
    } catch {
      return false;
    }
  }

  return {
    getConfig,
    saveConfig,
    isConfigured,
    getStatus,
    onChange,
    init,
    signInWithGoogle,
    signOut,
    pullState,
    schedulePush,
    listWhitelist,
    addWhitelistEmail,
    removeWhitelistEmail,
    getSharedHanjaNote,
    saveSharedHanjaNote
  };
})();
