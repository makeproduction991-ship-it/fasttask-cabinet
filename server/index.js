import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import * as store from './db.js';

const port = Number(process.env.PORT || 4000);
const appOrigin = process.env.FASTTASK_APP_ORIGIN || 'http://localhost:5173';
const distDir = path.join(process.cwd(), 'dist');
const attempts = new Map();
const collections = new Set([
  'dashboard', 'clients', 'dossiers', 'calendrier', 'appels', 'taches', 'documents',
  'statistiques', 'assistant', 'parametres'
]);

function send(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(payload);
}

function fail(res, status, message, code = 'REQUEST_FAILED') {
  send(res, status, { error: { code, message } });
}

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 2_500_000) throw new Error('Payload trop volumineux.');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Corps JSON invalide.');
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  return header.split(';').reduce((acc, part) => {
    const [name, ...rest] = part.trim().split('=');
    if (name) acc[name] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});
}

function sessionToken(req) {
  return parseCookies(req).ft_session || null;
}

function setSessionCookie(res, token, remember) {
  const maxAge = remember ? 30 * 86400 : 8 * 3600;
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : '';
  res.setHeader('Set-Cookie', `ft_session=${encodeURIComponent(token)}; HttpOnly; ${secure}SameSite=Lax; Path=/; Max-Age=${maxAge}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'ft_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

function rateLimited(key, max, windowMs) {
  const timestamp = Date.now();
  const recent = (attempts.get(key) || []).filter((entry) => timestamp - entry < windowMs);
  attempts.set(key, recent);
  if (recent.length >= max) return true;
  recent.push(timestamp);
  return false;
}

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function validPassword(password) {
  const value = String(password || '');
  return value.length >= 10 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
}

function validLogo(value) {
  if (value === null || value === undefined || value === '') return true;
  return typeof value === 'string'
    && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(value)
    && value.length <= 2_000_000;
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function authenticated(req) {
  const user = store.getSessionUser(sessionToken(req));
  return user || null;
}

function requireAuth(req, res) {
  const user = authenticated(req);
  if (!user) {
    fail(res, 401, 'Session expirée ou invalide.', 'UNAUTHORIZED');
    return null;
  }
  return user;
}

function requireSuperAdmin(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'SUPER ADMIN') {
    fail(res, 403, 'Accès réservé au Super Admin.', 'FORBIDDEN');
    return null;
  }
  return user;
}

function requireTenantAccess(req, res, tenantId) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role === 'SUPER ADMIN' || user.tenantId !== tenantId) {
    fail(res, 403, 'Accès refusé à cet espace client.', 'TENANT_FORBIDDEN');
    return null;
  }
  return user;
}

function redirectFor(user) {
  if (user.role === 'SUPER ADMIN') return '/admin';
  if (user.tenantSlug === 'cabinet-fatma-arfaoui') return '/';
  if (user.tenantSlug) return `/workspace/${user.tenantSlug}`;
  return '/login';
}

function mimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.json': 'application/json; charset=utf-8',
    '.ico': 'image/x-icon'
  })[ext] || 'application/octet-stream';
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(distDir)) {
    fail(res, 404, 'Interface non compilée. Lancez npm run build.', 'NOT_FOUND');
    return;
  }
  const candidate = path.resolve(distDir, `.${pathname}`);
  const safe = candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
  const file = safe ? candidate : path.join(distDir, 'index.html');
  if (!fs.existsSync(file)) {
    fail(res, 404, 'Ressource introuvable.', 'NOT_FOUND');
    return;
  }
  const body = fs.readFileSync(file);
  res.writeHead(200, { 'Content-Type': mimeType(file), 'Content-Length': body.length });
  res.end(body);
}

async function handlePublicApi(req, res, pathname, body) {
  if (pathname === '/api/health' && req.method === 'GET') {
    return send(res, 200, { ok: true, service: 'FastTask API', time: store.now() });
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const email = String(body.email || '').trim();
    if (rateLimited(`login:${clientIp(req)}:${email.toLowerCase()}`, 6, 15 * 60000)) {
      return fail(res, 429, 'Trop de tentatives. Réessayez dans 15 minutes.', 'RATE_LIMITED');
    }
    const userRow = store.findUserByEmail(email);
    const valid = userRow && store.verifyPassword(body.password, userRow.password_hash, userRow.password_salt);
    if (!valid) return fail(res, 401, 'Identifiants invalides.', 'INVALID_CREDENTIALS');
    if (userRow.status !== 'Active') return fail(res, 403, 'Compte non activé ou suspendu.', 'ACCOUNT_INACTIVE');
    const user = store.getUserById(userRow.id);
    const token = store.createSession(user.id, Boolean(body.remember));
    setSessionCookie(res, token, Boolean(body.remember));
    store.logActivity(user, 'LOGIN', { metadata: { requestedArea: body.area || null } });
    return send(res, 200, { user, tenant: user.tenantId ? store.getTenant(user.tenantId) : null, redirect: redirectFor(user) });
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const user = authenticated(req);
    if (user) store.logActivity(user, 'LOGOUT');
    store.invalidateSession(sessionToken(req));
    clearSessionCookie(res);
    return send(res, 200, { ok: true });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = authenticated(req);
    if (!user) return send(res, 200, { user: null, tenant: null });
    return send(res, 200, { user, tenant: user.tenantId ? store.getTenant(user.tenantId) : null, redirect: redirectFor(user) });
  }

  if (pathname === '/api/auth/setup-password' && req.method === 'POST') {
    if (!validPassword(body.password)) {
      return fail(res, 400, 'Mot de passe : 10 caractères minimum, majuscule, minuscule et chiffre.', 'WEAK_PASSWORD');
    }
    const tokenRecord = store.consumeToken(String(body.token || ''), 'setup');
    if (!tokenRecord) return fail(res, 400, 'Lien de configuration invalide ou expiré.', 'INVALID_TOKEN');
    store.setPassword(tokenRecord.user_id, body.password, false);
    const user = store.getUserById(tokenRecord.user_id);
    const token = store.createSession(user.id, false);
    setSessionCookie(res, token, false);
    store.logActivity(user, 'PASSWORD_SETUP_COMPLETED');
    return send(res, 200, { user, tenant: user.tenantId ? store.getTenant(user.tenantId) : null, redirect: redirectFor(user) });
  }

  if (pathname === '/api/auth/change-password' && req.method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return undefined;
    if (!validPassword(body.newPassword)) {
      return fail(res, 400, 'Mot de passe : 10 caractères minimum, majuscule, minuscule et chiffre.', 'WEAK_PASSWORD');
    }
    const row = store.db.prepare('SELECT password_hash, password_salt FROM users WHERE id = ?').get(user.id);
    if (!store.verifyPassword(body.currentPassword, row.password_hash, row.password_salt)) {
      return fail(res, 400, 'Mot de passe actuel incorrect.', 'INVALID_PASSWORD');
    }
    store.setPassword(user.id, body.newPassword, false);
    store.logActivity(user, 'PASSWORD_CHANGED');
    return send(res, 200, { ok: true });
  }

  if (pathname === '/api/auth/request-reset' && req.method === 'POST') {
    if (rateLimited(`reset:${clientIp(req)}`, 4, 15 * 60000)) {
      return fail(res, 429, 'Trop de demandes. Réessayez dans 15 minutes.', 'RATE_LIMITED');
    }
    const userRow = store.findUserByEmail(body.email);
    if (userRow) {
      const token = store.createResetToken(userRow.id);
      const file = path.join(process.cwd(), 'server', '.reset-tokens.txt');
      fs.appendFileSync(file, `${userRow.email}: ${token}\n`, { encoding: 'utf8', mode: 0o600 });
      store.logActivity({ id: userRow.id, tenantId: userRow.tenant_id }, 'PASSWORD_RESET_REQUESTED');
    }
    return send(res, 200, { ok: true, message: 'Si ce compte existe, un lien de réinitialisation a été généré.' });
  }

  if (pathname === '/api/auth/reset-password' && req.method === 'POST') {
    if (!validPassword(body.password)) {
      return fail(res, 400, 'Mot de passe : 10 caractères minimum, majuscule, minuscule et chiffre.', 'WEAK_PASSWORD');
    }
    const tokenRecord = store.consumeToken(String(body.token || ''), 'reset');
    if (!tokenRecord) return fail(res, 400, 'Lien de réinitialisation invalide ou expiré.', 'INVALID_TOKEN');
    store.setPassword(tokenRecord.user_id, body.password, false);
    store.logActivity({ id: tokenRecord.user_id }, 'PASSWORD_RESET_COMPLETED');
    return send(res, 200, { ok: true, redirect: '/login' });
  }

  const invitationMatch = pathname.match(/^\/api\/invitations\/([^/]+)$/);
  if (invitationMatch && req.method === 'GET') {
    const invitation = store.getInvitationByToken(decodeURIComponent(invitationMatch[1]));
    if (!invitation) return fail(res, 404, 'Invitation invalide ou expirée.', 'INVALID_TOKEN');
    const { token_hash: _token_hash, ...safe } = invitation;
    return send(res, 200, { invitation: safe });
  }

  const acceptMatch = pathname.match(/^\/api\/invitations\/([^/]+)\/accept$/);
  if (acceptMatch && req.method === 'POST') {
    if (!validPassword(body.password)) {
      return fail(res, 400, 'Mot de passe : 10 caractères minimum, majuscule, minuscule et chiffre.', 'WEAK_PASSWORD');
    }
    const user = store.acceptInvitation(decodeURIComponent(acceptMatch[1]), body);
    const token = store.createSession(user.id, false);
    setSessionCookie(res, token, false);
    return send(res, 200, { user, tenant: user.tenantId ? store.getTenant(user.tenantId) : null, redirect: redirectFor(user) });
  }

  return null;
}

async function handleAdminApi(req, res, pathname, body) {
  if (!pathname.startsWith('/api/admin/')) return null;
  const actor = requireSuperAdmin(req, res);
  if (!actor) return undefined;

  if (pathname === '/api/admin/overview' && req.method === 'GET') {
    return send(res, 200, store.getOverview());
  }

  if (pathname === '/api/admin/stats' && req.method === 'GET') {
    return send(res, 200, store.getGlobalStats());
  }

  if (pathname === '/api/admin/slug-check' && req.method === 'GET') {
    const slug = slugify(body.slug || new URL(req.url, appOrigin).searchParams.get('q') || '');
    return send(res, 200, { slug, available: Boolean(slug) && store.isSlugAvailable(slug) });
  }

  if (pathname === '/api/admin/workspaces' && req.method === 'GET') {
    const query = new URL(req.url, appOrigin).searchParams;
    return send(res, 200, { workspaces: store.listTenants({ status: query.get('status') || '', q: query.get('q') || '' }) });
  }

  if (pathname === '/api/admin/workspaces' && req.method === 'POST') {
    if (!body.name || !validEmail(body.email)) return fail(res, 400, 'Nom et e-mail administrateur requis.', 'VALIDATION_ERROR');
    const slug = slugify(body.slug || body.name);
    if (!slug || !store.isSlugAvailable(slug)) return fail(res, 400, 'Identifiant d’espace invalide ou déjà utilisé.', 'SLUG_TAKEN');
    if (!validLogo(body.logo) || !validLogo(body.favicon)) return fail(res, 400, 'Logo ou favicon invalide.', 'VALIDATION_ERROR');
    const tenant = store.createTenant({ ...body, slug }, actor);
    let invitation = null;
    if (body.adminEmail || body.email) {
      invitation = store.createInvitation({
        tenantId: tenant.id,
        email: body.adminEmail || body.email,
        name: body.adminName || 'Administrateur',
        role: 'WORKSPACE OWNER'
      }, actor);
    }
    return send(res, 201, { tenant, invitation });
  }

  const workspaceMatch = pathname.match(/^\/api\/admin\/workspaces\/([^/]+)$/);
  if (workspaceMatch && req.method === 'GET') {
    return send(res, 200, { tenant: store.getTenant(workspaceMatch[1]) });
  }
  if (workspaceMatch && req.method === 'PATCH') {
    if (body.slug !== undefined) {
      const slug = slugify(body.slug);
      if (!slug || !store.isSlugAvailable(slug, workspaceMatch[1])) {
        return fail(res, 400, 'Identifiant d’espace invalide ou déjà utilisé.', 'SLUG_TAKEN');
      }
      body = { ...body, slug };
    }
    if (!validLogo(body.logo) || !validLogo(body.favicon)) return fail(res, 400, 'Logo ou favicon invalide.', 'VALIDATION_ERROR');
    return send(res, 200, { tenant: store.updateTenant(workspaceMatch[1], body, actor) });
  }

  const statusMatch = pathname.match(/^\/api\/admin\/workspaces\/([^/]+)\/status$/);
  if (statusMatch && req.method === 'POST') {
    const statuses = ['Active', 'Pending', 'Suspended', 'Archived'];
    if (!statuses.includes(body.status)) return fail(res, 400, 'Statut invalide.', 'VALIDATION_ERROR');
    return send(res, 200, { tenant: store.setTenantStatus(statusMatch[1], body.status, actor) });
  }

  if (pathname === '/api/admin/users' && req.method === 'GET') {
    const query = new URL(req.url, appOrigin).searchParams;
    return send(res, 200, {
      users: store.listUsers({
        tenantId: query.get('tenantId') || '', role: query.get('role') || '', q: query.get('q') || ''
      })
    });
  }

  if (pathname === '/api/admin/users' && req.method === 'POST') {
    const allowedRoles = ['SUPER ADMIN', 'WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER'];
    if (!body.name || !validEmail(body.email) || !allowedRoles.includes(body.role)) {
      return fail(res, 400, 'Nom, e-mail et rôle valides requis.', 'VALIDATION_ERROR');
    }
    if (body.role !== 'SUPER ADMIN' && !body.tenantId) {
      return fail(res, 400, 'Veuillez sélectionner un espace client.', 'VALIDATION_ERROR');
    }
    if (body.password !== undefined && !validPassword(body.password)) {
      return fail(res, 400, 'Mot de passe : 10 caractères minimum, majuscule, minuscule et chiffre.', 'WEAK_PASSWORD');
    }
    if (store.findUserByEmail(body.email)) {
      return fail(res, 409, 'Un compte avec cette adresse e-mail existe déjà.', 'EMAIL_TAKEN');
    }
    return send(res, 201, { user: store.createUser(body, actor) });
  }

  const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (userMatch && req.method === 'PATCH') {
    if (body.email !== undefined && !validEmail(body.email)) return fail(res, 400, 'E-mail invalide.', 'VALIDATION_ERROR');
    return send(res, 200, { user: store.updateUser(userMatch[1], body, actor) });
  }

  const resetMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/reset-password$/);
  if (resetMatch && req.method === 'POST') {
    const user = store.getUserById(resetMatch[1]);
    if (!user) return fail(res, 404, 'Utilisateur introuvable.', 'NOT_FOUND');
    const token = store.createResetToken(user.id);
    store.logActivity(actor, 'PASSWORD_RESET_SENT', { targetType: 'user', targetId: user.id });
    return send(res, 200, {
      message: 'Lien de réinitialisation valable 15 minutes.',
      link: `${appOrigin}/reset-password/${token}`
    });
  }

  const revokeMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/revoke-sessions$/);
  if (revokeMatch && req.method === 'POST') {
    store.revokeUserSessions(revokeMatch[1]);
    store.logActivity(actor, 'USER_SESSIONS_REVOKED', { targetType: 'user', targetId: revokeMatch[1] });
    return send(res, 200, { ok: true });
  }

  if (pathname === '/api/admin/invitations' && req.method === 'GET') {
    const query = new URL(req.url, appOrigin).searchParams;
    return send(res, 200, {
      invitations: store.listInvitations({ tenantId: query.get('tenantId') || '', status: query.get('status') || '' })
    });
  }

  if (pathname === '/api/admin/invitations' && req.method === 'POST') {
    if (!body.tenantId || !validEmail(body.email) || !body.role) {
      return fail(res, 400, 'Espace, e-mail et rôle requis.', 'VALIDATION_ERROR');
    }
    const invitation = store.createInvitation(body, actor);
    return send(res, 201, {
      invitation,
      link: `${appOrigin}/invitation/${invitation.token}`
    });
  }

  const resendMatch = pathname.match(/^\/api\/admin\/invitations\/([^/]+)\/resend$/);
  if (resendMatch && req.method === 'POST') {
    const invitation = store.resendInvitation(resendMatch[1], actor);
    return send(res, 200, { link: `${appOrigin}/invitation/${invitation.token}` });
  }

  const revokeInviteMatch = pathname.match(/^\/api\/admin\/invitations\/([^/]+)\/revoke$/);
  if (revokeInviteMatch && req.method === 'POST') {
    return send(res, 200, { invitation: store.revokeInvitation(revokeInviteMatch[1], actor) });
  }

  if (pathname === '/api/admin/logs' && req.method === 'GET') {
    const query = new URL(req.url, appOrigin).searchParams;
    return send(res, 200, {
      logs: store.listLogs({
        tenantId: query.get('tenantId') || '', actorId: query.get('actorId') || '', q: query.get('q') || ''
      })
    });
  }

  if (pathname === '/api/admin/settings' && req.method === 'GET') {
    return send(res, 200, { settings: store.getSetting('platform', {}) });
  }

  if (pathname === '/api/admin/settings' && req.method === 'PATCH') {
    return send(res, 200, { settings: store.setSetting('platform', body) });
  }

  return fail(res, 404, 'Route administration introuvable.', 'NOT_FOUND');
}

async function handleTenantApi(req, res, pathname, body) {
  const match = pathname.match(/^\/api\/tenant\/([^/]+)(\/.*)?$/);
  if (!match) return null;
  const tenantId = decodeURIComponent(match[1]);
  const rest = match[2] || '';
  const user = requireTenantAccess(req, res, tenantId);
  if (!user) return undefined;

  if (rest === '/context' && req.method === 'GET') {
    return send(res, 200, { tenant: store.getTenant(tenantId), user });
  }

  const recordsMatch = rest.match(/^\/records\/([^/]+)$/);
  if (recordsMatch) {
    const collection = recordsMatch[1];
    if (!collections.has(collection)) return fail(res, 400, 'Collection non autorisée.', 'VALIDATION_ERROR');
    if (req.method === 'GET') {
      return send(res, 200, { records: store.listTenantRecords(user.tenantId, collection) });
    }
    if (req.method === 'POST') {
      const record = store.createTenantRecord(user.tenantId, collection, body, user);
      return send(res, 201, { record });
    }
    if (req.method === 'DELETE') {
      const deleted = store.deleteTenantRecord(user.tenantId, collection, body.id, user);
      return send(res, 200, { deleted });
    }
  }

  return fail(res, 404, 'Route espace client introuvable.', 'NOT_FOUND');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, appOrigin);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Méthode non autorisée.', 'METHOD_NOT_ALLOWED');
      return serveStatic(req, res, pathname);
    }

    const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? await readBody(req) : {};
    const publicResult = await handlePublicApi(req, res, pathname, body);
    if (publicResult !== null) return publicResult;
    const adminResult = await handleAdminApi(req, res, pathname, body);
    if (adminResult !== null) return adminResult;
    const tenantResult = await handleTenantApi(req, res, pathname, body);
    if (tenantResult !== null) return tenantResult;
    return fail(res, 404, 'Route API introuvable.', 'NOT_FOUND');
  } catch (error) {
    return fail(res, 400, error.message || 'Requête invalide.', 'BAD_REQUEST');
  }
});

server.listen(port, () => {
  process.stdout.write(`FastTask API listening on http://localhost:${port}\n`);
});
