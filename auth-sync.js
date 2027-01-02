// Closed-circle Google Sign-In & cloud sync via Supabase Auth + RLS whitelist
// Note: sb_publishable_... key is public-safe ONLY when paired with supabase/setup.sql RLS policies.
window.GEUL_SUPABASE_CONFIG = {
  url: 'https://ekpigbzpfkjnnklfyuqn.supabase.co',
  anonKey: 'sb_publishable_KM_UWhej3TLFbVSjwMWElw_oysZ0OS-'
};

window.GeulAuth = (function () {
  const CFG_KEY = 'geulspace_supabase_cfg_v1';
  const PENDING_INVITE_KEY = 'geulspace_pending_invite_v1';
  const PENDING_INVITE_TTL_MS = 10 * 60 * 1000;

  function captureInviteFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = (params.get('invite') || '').trim();
      if (token && token.length >= 16) {
        localStorage.setItem(PENDING_INVITE_KEY, JSON.stringify({ token, ts: Date.now() }));
        params.delete('invite');
        const qs = params.toString();
        const cleanUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {}
  }

  function getPendingInviteToken() {
    try {
      const raw = (localStorage.getItem(PENDING_INVITE_KEY) || '').trim();
      if (!raw) return '';
      if (raw.startsWith('{')) {
        const parsed = JSON.parse(raw);
        if (!parsed?.token || !parsed?.ts || Date.now() - Number(parsed.ts) > PENDING_INVITE_TTL_MS) {
          localStorage.removeItem(PENDING_INVITE_KEY);
          return '';
        }
        return String(parsed.token).trim();
      }
      // Legacy plain string without timestamp: clear so stale banners never stick
      localStorage.removeItem(PENDING_INVITE_KEY);
      return '';
    } catch {
      try { localStorage.removeItem(PENDING_INVITE_KEY); } catch {}
      return '';
    }
  }

  function clearPendingInviteToken() {
    try { localStorage.removeItem(PENDING_INVITE_KEY); } catch {}
  }

  function cleanOAuthHashFromUrl() {
    try {
      const h = window.location.hash || '';
      if (
        h.includes('access_token=') ||
        h.includes('refresh_token=') ||
        h.includes('provider_token=') ||
        h.includes('error_description=')
      ) {
        window.history.replaceState({}, '', window.location.pathname + window.location.search);
      }
    } catch {}
  }

  captureInviteFromUrl();
  let client = null;
  let session = null;
  let whitelisted = false;
  let isAdmin = false;
  let canInvite = false;
  let lastPresencePing = 0;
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
      isAdmin,
      canInvite: isAdmin || canInvite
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
        cleanOAuthHashFromUrl();
        await verifyWhitelistAndPull();
      } else {
        whitelisted = false;
        isAdmin = false;
        emit();
      }
    });
    return client;
  }

  async function pingPresence(force = false) {
    if (!client || !session?.user || !whitelisted) return;
    const now = Date.now();
    // Max 1 lightweight RPC per 3 minutes so DB stays ultra-light
    if (!force && now - lastPresencePing < 180000) return;
    lastPresencePing = now;
    try { await client.rpc('ping_presence'); } catch {}
  }

  async function verifyWhitelistAndPull() {
    if (!client || !session?.user) {
      checking = false;
      return false;
    }
    checking = true;
    emit();
    let { data, error } = await client.rpc('is_whitelisted');
    if (error || data !== true) {
      const pendingToken = getPendingInviteToken();
      if (pendingToken) {
        clearPendingInviteToken();
        try {
          const redeem = await client.rpc('redeem_invite_token', { p_token: pendingToken });
          if (!redeem.error && (redeem.data === 'ok' || redeem.data === 'already_whitelisted')) {
            const recheck = await client.rpc('is_whitelisted');
            data = recheck.data;
            error = recheck.error;
            if (!error && data === true && redeem.data === 'ok') {
              window.dispatchEvent(new CustomEvent('geul:invite-redeemed', { detail: { email: session.user.email || '' } }));
            }
          } else {
            const reason = redeem.error
              ? redeem.error.message
              : (redeem.data === 'closed'
                ? 'Ссылка-приглашение сейчас закрыта владельцем.'
                : 'Ссылка-приглашение устарела или недействительна.');
            checking = false;
            whitelisted = false;
            isAdmin = false;
            canInvite = false;
            const email = session.user.email || '';
            await client.auth.signOut();
            session = null;
            emit();
            window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason } }));
            return false;
          }
        } catch (err) {
          checking = false;
          whitelisted = false;
          isAdmin = false;
          canInvite = false;
          const email = session.user.email || '';
          await client.auth.signOut();
          session = null;
          emit();
          window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason: err?.message || 'Ошибка активации ссылки' } }));
          return false;
        }
      }
    }
    checking = false;
    if (error || data !== true) {
      whitelisted = false;
      isAdmin = false;
      canInvite = false;
      const email = session.user.email || '';
      await client.auth.signOut();
      session = null;
      emit();
      window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason: error ? error.message : '' } }));
      return false;
    }
    whitelisted = true;
    clearPendingInviteToken();
    try {
      const adm = await client.rpc('is_admin');
      isAdmin = Boolean(!adm.error && adm.data === true);
    } catch {
      isAdmin = false;
    }
    if (isAdmin) {
      canInvite = true;
    } else {
      try {
        const ci = await client.rpc('can_invite_users');
        canInvite = Boolean(!ci.error && ci.data === true);
      } catch {
        canInvite = false;
      }
    }
    emit();
    pingPresence(true);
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
        canInvite = false;
        const email = session.user.email || '';
        await client.auth.signOut();
        session = null;
        emit();
        window.dispatchEvent(new CustomEvent('geul:auth-denied', { detail: { email, reason: error ? error.message : 'Доступ отозван' } }));
      } else {
        pingPresence(false);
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
      cleanOAuthHashFromUrl();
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
    clearPendingInviteToken();
    if (!client) return;
    await client.auth.signOut();
    session = null;
    whitelisted = false;
    isAdmin = false;
    emit();
  }

  // Admin-only whitelist list (gracefully falls back if presence/role columns aren't migrated yet)
  async function listWhitelist() {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const res = await client
      .from('whitelist')
      .select('email, note, added_at, last_seen_at, can_invite')
      .order('last_seen_at', { ascending: false, nullsFirst: false });
    if (!res.error) return { items: res.data || [], hasPresenceCols: true };
    const fallback = await client
      .from('whitelist')
      .select('email, note, added_at')
      .order('added_at', { ascending: false });
    if (fallback.error) throw fallback.error;
    return { items: fallback.data || [], hasPresenceCols: false };
  }

  async function addWhitelistEmail(email, note) {
    if (!client || (!isAdmin && !canInvite)) throw new Error('Нет прав на приглашение');
    const clean = String(email || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) throw new Error('Введите корректный email');
    const { error } = await client
      .from('whitelist')
      .upsert({ email: clean, note: (note || '').trim() || null });
    if (error) throw error;
    return clean;
  }

  async function setCanInvite(email, allow) {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const clean = String(email || '').trim().toLowerCase();
    const { error } = await client
      .from('whitelist')
      .update({ can_invite: Boolean(allow) })
      .eq('email', clean);
    if (error) throw error;
    return clean;
  }

  async function updateWhitelistNote(email, note) {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const clean = String(email || '').trim().toLowerCase();
    const { error } = await client
      .from('whitelist')
      .update({ note: (note || '').trim() || null })
      .eq('email', clean);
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

  function generateInviteToken() {
    const bytes = new Uint8Array(18);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function buildInviteUrl(token) {
    if (!token) return '';
    return `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(token)}`;
  }

  async function getInviteLinkState() {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const { data, error } = await client
      .from('invite_link_state')
      .select('token, is_active, uses_count, updated_at')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { exists: false, token: '', url: '', isActive: false, usesCount: 0, updatedAt: null };
    return {
      exists: true,
      token: data.token || '',
      url: buildInviteUrl(data.token),
      isActive: Boolean(data.is_active),
      usesCount: Number(data.uses_count || 0),
      updatedAt: data.updated_at || null
    };
  }

  async function generateNewInviteLink() {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const token = generateInviteToken();
    const updatedBy = (session?.user?.email || '').toLowerCase() || null;
    const now = new Date().toISOString();
    const { error } = await client
      .from('invite_link_state')
      .upsert({
        id: 1,
        token,
        is_active: true,
        uses_count: 0,
        updated_at: now,
        updated_by: updatedBy
      }, { onConflict: 'id' });
    if (error) throw error;
    return {
      exists: true,
      token,
      url: buildInviteUrl(token),
      isActive: true,
      usesCount: 0,
      updatedAt: now
    };
  }

  async function setInviteLinkActive(active) {
    if (!client || !isAdmin) throw new Error('Доступно только владельцу');
    const updatedBy = (session?.user?.email || '').toLowerCase() || null;
    const { data, error } = await client
      .from('invite_link_state')
      .update({
        is_active: Boolean(active),
        updated_at: new Date().toISOString(),
        updated_by: updatedBy
      })
      .eq('id', 1)
      .select('token, is_active, uses_count, updated_at')
      .single();
    if (error) throw error;
    return {
      exists: true,
      token: data.token || '',
      url: buildInviteUrl(data.token),
      isActive: Boolean(data.is_active),
      usesCount: Number(data.uses_count || 0),
      updatedAt: data.updated_at || null
    };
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

  let lastPushedHash = '';
  let pendingPayload = null;

  function compactPayload(payload) {
    // 1. Strip empty drafts (keep meta keys like __meta, __deleted, __srs, __ai)
    const drafts = {};
    const rawDrafts = payload.drafts || {};
    Object.keys(rawDrafts).forEach((k) => {
      const v = rawDrafts[k];
      if (k.startsWith('__')) {
        if (k === '__deleted' && Array.isArray(v)) drafts[k] = v.slice(-100);
        else if (v !== undefined && v !== null) drafts[k] = v;
      } else if (typeof v === 'string') {
        if (v.trim()) drafts[k] = v;
      } else if (v && typeof v === 'object' && ((v.a || '').trim() || (v.b || '').trim())) {
        drafts[k] = v;
      }
    });

    // 2. Cap AI review history (max 10 attempts/task, max 5000 chars/review)
    const history = {};
    const rawHist = payload.history || {};
    Object.keys(rawHist).forEach((tid) => {
      const arr = rawHist[tid];
      if (!Array.isArray(arr) || !arr.length) return;
      history[tid] = arr.slice(0, 10).map((item) => ({
        at: item.at,
        score: typeof item.score === 'number' ? item.score : null,
        maxPoints: item.maxPoints || 0,
        tokens: item.tokens || 0,
        md: typeof item.md === 'string' ? item.md.slice(0, 5000) : ''
      }));
    });

    // 3. Cap custom tasks (max 40)
    const customTasks = Array.isArray(payload.customTasks) ? payload.customTasks.slice(0, 40) : [];

    return { drafts, history, customTasks };
  }

  function fastHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36) + ':' + str.length;
  }

  async function flushPush() {
    if (!pendingPayload || !client || !session?.user || !whitelisted) return;
    const raw = pendingPayload;
    pendingPayload = null;
    clearTimeout(pushTimer);
    pushTimer = null;
    try {
      const compact = compactPayload(raw);
      const sig = fastHash(JSON.stringify(compact));
      if (sig === lastPushedHash) return; // Zero redundant DB writes
      const { error } = await client.from('user_state').upsert({
        user_id: session.user.id,
        email: session.user.email || null,
        drafts: compact.drafts,
        history: compact.history,
        custom_tasks: compact.customTasks,
        updated_at: new Date().toISOString()
      });
      if (!error) lastPushedHash = sig;
    } catch {}
  }

  function schedulePush(payload) {
    if (!client || !session?.user || !whitelisted) return;
    pendingPayload = payload;
    clearTimeout(pushTimer);
    // Gentler 3.5s debounce to cut DB write load by ~3x
    pushTimer = setTimeout(flushPush, 3500);
  }

  // Flush unsaved edits cleanly when user switches tab or closes app
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && pendingPayload) flushPush();
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      if (pendingPayload) flushPush();
    });
  }

  function estimatePayloadBytes(payload) {
    try {
      const compact = compactPayload(payload || {});
      const json = JSON.stringify(compact);
      if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(json).length;
      return json.length;
    } catch {
      return 0;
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
    estimatePayloadBytes,
    listWhitelist,
    addWhitelistEmail,
    updateWhitelistNote,
    setCanInvite,
    removeWhitelistEmail,
    getInviteLinkState,
    generateNewInviteLink,
    setInviteLinkActive,
    hasPendingInvite: () => Boolean(getPendingInviteToken()),
    pingPresence
  };
})();
