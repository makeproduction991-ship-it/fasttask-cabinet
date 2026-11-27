import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dbPath = process.env.FASTTASK_DB_PATH || path.join(process.cwd(), 'server', 'data', 'fasttask.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS tenants (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    industry TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('Active', 'Pending', 'Suspended', 'Archived')) DEFAULT 'Pending',
    logo_data TEXT,
    favicon_data TEXT,
    primary_color TEXT NOT NULL DEFAULT '#101B2B',
    secondary_color TEXT NOT NULL DEFAULT '#B99A62',
    accent_color TEXT NOT NULL DEFAULT '#64748B',
    display_name TEXT NOT NULL DEFAULT '',
    welcome_message TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'fr',
    timezone TEXT NOT NULL DEFAULT 'Africa/Tunis',
    currency TEXT NOT NULL DEFAULT 'TND',
    date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    modules_json TEXT NOT NULL DEFAULT '[]',
    settings_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL CHECK (role IN ('SUPER ADMIN', 'WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER')),
    status TEXT NOT NULL CHECK (status IN ('Active', 'Suspended', 'Pending Setup')) DEFAULT 'Active',
    password_hash TEXT,
    password_salt TEXT,
    must_change_password INTEGER NOT NULL DEFAULT 0,
    last_login_at TEXT,
    session_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tokens (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('setup', 'reset', 'invitation')),
    expires_at TEXT NOT NULL,
    used_at TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invitations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email TEXT NOT NULL COLLATE NOCASE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER')),
    token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Accepted', 'Revoked', 'Expired')) DEFAULT 'Pending',
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    accepted_at TEXT,
    invited_by TEXT REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT REFERENCES users(id),
    tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT '',
    target_id TEXT NOT NULL DEFAULT '',
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    collection TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS platform_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_logs_tenant ON activity_logs(tenant_id);
  CREATE INDEX IF NOT EXISTS idx_logs_created ON activity_logs(created_at);
  CREATE INDEX IF NOT EXISTS idx_records_tenant_collection ON records(tenant_id, collection);
  CREATE INDEX IF NOT EXISTS idx_invitations_tenant ON invitations(tenant_id);
`);

const USER_FIELDS = ['name', 'email', 'phone', 'role', 'status', 'must_change_password', 'tenant_id'];

export const now = () => new Date().toISOString();
export const uid = (prefix) => `${prefix}_${randomBytes(10).toString('hex')}`;
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  if (!password || !hash || !salt) return false;
  const candidate = scryptSync(String(password), salt, 64);
  const stored = Buffer.from(hash, 'hex');
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export function parseJSON(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeTenant(row) {
  if (!row) return null;
  const { logo_data, favicon_data, modules_json, settings_json, ...rest } = row;
  return {
    ...rest,
    logo: logo_data || null,
    favicon: favicon_data || null,
    modules: parseJSON(modules_json, []),
    settings: parseJSON(settings_json, {})
  };
}

function serializeUser(row) {
  if (!row) return null;
  const {
    password_hash: _password_hash,
    password_salt: _password_salt,
    session_version: _session_version,
    tenant_id,
    tenant_slug,
    tenant_name,
    must_change_password,
    ...rest
  } = row;
  return {
    ...rest,
    tenantId: tenant_id || null,
    tenantSlug: tenant_slug || null,
    tenantName: tenant_name || null,
    mustChangePassword: Boolean(must_change_password)
  };
}

function bootstrap() {
  const timestamp = now();
  const modules = [
    'dashboard', 'clients', 'dossiers', 'calendrier', 'appels', 'taches', 'documents',
    'statistiques', 'assistant', 'parametres'
  ];

  db.prepare(`
    INSERT OR IGNORE INTO tenants (
      id, slug, name, industry, description, email, phone, website, address, city, country, status,
      primary_color, secondary_color, accent_color, display_name, welcome_message, modules_json,
      settings_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'tenant_fatma_arfaoui',
    'cabinet-fatma-arfaoui',
    'Cabinet Maître Fatma Arfaoui',
    'Legal',
    'Cabinet d’avocat — gestion des clients, dossiers, audiences et documents.',
    'contact@avocat-arfaouifatma.com',
    '',
    'https://www.avocat-arfaouifatma.com/',
    'International City Center, Tour des Bureaux, 5ème étage, Bureau N° B06, Centre Urbain Nord',
    'Tunis',
    'Tunisia',
    'Active',
    '#101B2B',
    '#B99A62',
    '#64748B',
    'Cabinet Maître Fatma Arfaoui',
    'Bienvenue dans votre espace professionnel.',
    JSON.stringify(modules),
    JSON.stringify({ retentionPolicy: 'Archived workspaces are retained until manual deletion.' }),
    timestamp,
    timestamp
  );

  const superEmail = process.env.FASTTASK_SUPERADMIN_EMAIL || 'Fahdrifi@gmail.com';
  db.prepare(`
    INSERT OR IGNORE INTO users (id, tenant_id, name, email, phone, role, status, created_at, updated_at)
    VALUES (?, NULL, ?, ?, '', 'SUPER ADMIN', 'Pending Setup', ?, ?)
  `).run('user_super_admin', 'FastTask Super Admin', superEmail, timestamp, timestamp);

  db.prepare(`
    INSERT OR IGNORE INTO users (id, tenant_id, name, email, phone, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, '', 'WORKSPACE OWNER', 'Pending Setup', ?, ?)
  `).run(
    'user_fatma_owner',
    'tenant_fatma_arfaoui',
    'Maître Fatma Arfaoui',
    'fatma.admin@avocat-arfaouifatma.com',
    timestamp,
    timestamp
  );

  const envPassword = process.env.FASTTASK_SUPERADMIN_PASSWORD;
  if (envPassword) {
    const user = db.prepare('SELECT id FROM users WHERE id = ? AND password_hash IS NULL').get('user_super_admin');
    if (user) setPassword(user.id, envPassword, true);
  }

  const fatmaPassword = process.env.FATMA_ADMIN_PASSWORD;
  if (fatmaPassword) {
    const user = db.prepare('SELECT id FROM users WHERE id = ? AND password_hash IS NULL').get('user_fatma_owner');
    if (user) setPassword(user.id, fatmaPassword, false);
  }

  const setupUserIds = [
    ['user_super_admin', 'SUPER ADMIN'],
    ['user_fatma_owner', 'WORKSPACE OWNER (Cabinet Maître Fatma Arfaoui)']
  ];

  for (const [userId, label] of setupUserIds) {
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
    if (user && !user.password_hash) ensureSetupToken(userId, label);
  }
}
bootstrap();

export function ensureSetupToken(userId, label) {
  const existing = db.prepare(`
    SELECT id FROM tokens WHERE user_id = ? AND type = 'setup' AND used_at IS NULL AND expires_at > ?
  `).get(userId, now());
  if (existing) return null;

  const token = randomBytes(24).toString('base64url');
  const tokenHash = hashToken(token);
  const timestamp = now();
  db.prepare(`
    INSERT INTO tokens (id, token_hash, user_id, tenant_id, type, expires_at, metadata_json, created_at)
    VALUES (?, ?, ?, NULL, 'setup', ?, ?, ?)
  `).run(uid('token'), tokenHash, userId, new Date(Date.now() + 7 * 86400000).toISOString(), JSON.stringify({ label }), timestamp);

  const file = path.join(process.cwd(), 'server', '.bootstrap-tokens.txt');
  const previous = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const line = `${label}: ${token}`;
  const next = previous.split('\n').filter((entry) => entry && !entry.startsWith(`${label}:`)).concat(line).join('\n');
  fs.writeFileSync(file, `${next}\n`, { encoding: 'utf8', mode: 0o600 });
  return token;
}

export function setPassword(userId, password, mustChange = false) {
  const { hash, salt } = hashPassword(password);
  const timestamp = now();
  db.prepare(`
    UPDATE users SET password_hash = ?, password_salt = ?, must_change_password = ?, status = 'Active',
    session_version = session_version + 1, updated_at = ? WHERE id = ?
  `).run(hash, salt, mustChange ? 1 : 0, timestamp, userId);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function consumeToken(token, type) {
  const tokenHash = hashToken(token);
  const record = db.prepare(`
    SELECT * FROM tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > ?
  `).get(tokenHash, type, now());
  if (!record) return null;
  db.prepare('UPDATE tokens SET used_at = ? WHERE id = ?').run(now(), record.id);
  return record;
}

export function createSession(userId, remember = false) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + (remember ? 30 * 86400000 : 8 * 3600000)).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(hashToken(token), userId, expiresAt, now());
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now(), userId);
  return token;
}

export function getSessionUser(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.*, t.slug AS tenant_slug, t.name AS tenant_name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN tenants t ON t.id = u.tenant_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'Active'
  `).get(hashToken(token), now());
  return serializeUser(row);
}

export function invalidateSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function revokeUserSessions(userId) {
  db.prepare('UPDATE users SET session_version = session_version + 1 WHERE id = ?').run(userId);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function logActivity(actor, action, options = {}) {
  db.prepare(`
    INSERT INTO activity_logs (id, actor_id, tenant_id, action, target_type, target_id, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uid('log'),
    actor?.id || null,
    options.tenantId || actor?.tenantId || null,
    action,
    options.targetType || '',
    options.targetId || '',
    JSON.stringify(options.metadata || {}),
    now()
  );
}

export function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(String(email || '').trim());
}

export function getUserById(id) {
  const row = db.prepare(`
    SELECT u.*, t.slug AS tenant_slug, t.name AS tenant_name FROM users u
    LEFT JOIN tenants t ON t.id = u.tenant_id WHERE u.id = ?
  `).get(id);
  return serializeUser(row);
}

export function listUsers(filters = {}) {
  const clauses = [];
  const params = [];
  if (filters.tenantId) {
    clauses.push('u.tenant_id = ?');
    params.push(filters.tenantId);
  }
  if (filters.role) {
    clauses.push('u.role = ?');
    params.push(filters.role);
  }
  if (filters.q) {
    clauses.push('(u.name LIKE ? OR u.email LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT u.*, t.slug AS tenant_slug, t.name AS tenant_name FROM users u
    LEFT JOIN tenants t ON t.id = u.tenant_id ${where} ORDER BY u.created_at DESC
  `).all(...params);
  return rows.map(serializeUser);
}

export function createUser(payload, actor) {
  const timestamp = now();
  const id = uid('user');
  const hasPassword = typeof payload.password === 'string' && payload.password.length > 0;
  const creds = hasPassword ? hashPassword(payload.password) : { hash: null, salt: null };
  const status = hasPassword ? 'Active' : 'Pending Setup';
  const mustChange = hasPassword ? 0 : 1;

  db.prepare(`
    INSERT INTO users (id, tenant_id, name, email, phone, role, status, password_hash, password_salt, must_change_password, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    payload.role === 'SUPER ADMIN' ? null : (payload.tenantId || null),
    payload.name.trim(),
    payload.email.trim().toLowerCase(),
    payload.phone || '',
    payload.role,
    status,
    creds.hash,
    creds.salt,
    mustChange,
    timestamp,
    timestamp
  );
  if (!hasPassword) {
    ensureSetupToken(id, `${payload.role} (${payload.email})`);
  }
  logActivity(actor, 'USER_CREATED', { tenantId: payload.role === 'SUPER ADMIN' ? null : payload.tenantId, targetType: 'user', targetId: id });
  return getUserById(id);
}

export function updateUser(id, payload, actor) {
  const fields = USER_FIELDS.filter((field) => payload[field] !== undefined);
  if (!fields.length) return getUserById(id);
  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  db.prepare(`UPDATE users SET ${assignments}, updated_at = ? WHERE id = ?`)
    .run(...fields.map((field) => payload[field]), now(), id);
  logActivity(actor, 'USER_UPDATED', { tenantId: payload.tenantId, targetType: 'user', targetId: id, metadata: fields });
  return getUserById(id);
}

export function listTenants(filters = {}) {
  const clauses = [];
  const params = [];
  if (filters.status) {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.q) {
    clauses.push('(name LIKE ? OR slug LIKE ? OR email LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`SELECT * FROM tenants ${where} ORDER BY created_at DESC`).all(...params).map(serializeTenant);
}

export function getTenant(id) {
  return serializeTenant(db.prepare('SELECT * FROM tenants WHERE id = ?').get(id));
}

export function getTenantBySlug(slug) {
  return serializeTenant(db.prepare('SELECT * FROM tenants WHERE slug = ?').get(slug));
}

export function createTenant(payload, actor) {
  const timestamp = now();
  const id = uid('tenant');
  const values = {
    name: payload.name,
    slug: payload.slug,
    industry: payload.industry || '',
    description: payload.description || '',
    email: payload.email || '',
    phone: payload.phone || '',
    website: payload.website || '',
    address: payload.address || '',
    city: payload.city || '',
    country: payload.country || '',
    status: payload.status || 'Pending',
    logo_data: payload.logo || null,
    favicon_data: payload.favicon || null,
    primary_color: payload.primaryColor || '#101B2B',
    secondary_color: payload.secondaryColor || '#B99A62',
    accent_color: payload.accentColor || '#64748B',
    display_name: payload.displayName || payload.name,
    welcome_message: payload.welcomeMessage || '',
    language: payload.language || 'fr',
    timezone: payload.timezone || 'Africa/Tunis',
    currency: payload.currency || 'TND',
    date_format: payload.dateFormat || 'DD/MM/YYYY',
    modules_json: JSON.stringify(payload.modules || []),
    settings_json: JSON.stringify(payload.settings || {})
  };
  const columns = Object.keys(values);
  db.prepare(`
    INSERT INTO tenants (id, ${columns.join(', ')}, created_at, updated_at)
    VALUES (?, ${columns.map(() => '?').join(', ')}, ?, ?)
  `).run(id, ...Object.values(values), timestamp, timestamp);
  logActivity(actor, 'WORKSPACE_CREATED', { tenantId: id, targetType: 'tenant', targetId: id });
  return getTenant(id);
}

export function updateTenant(id, payload, actor) {
  const mapping = {
    name: 'name', slug: 'slug', industry: 'industry', description: 'description', email: 'email',
    phone: 'phone', website: 'website', address: 'address', city: 'city', country: 'country',
    status: 'status', logo: 'logo_data', favicon: 'favicon_data', primaryColor: 'primary_color',
    secondaryColor: 'secondary_color', accentColor: 'accent_color', displayName: 'display_name',
    welcomeMessage: 'welcome_message', language: 'language', timezone: 'timezone', currency: 'currency',
    dateFormat: 'date_format'
  };
  const assignments = [];
  const params = [];
  for (const [key, column] of Object.entries(mapping)) {
    if (payload[key] !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(payload[key]);
    }
  }
  if (payload.modules !== undefined) {
    assignments.push('modules_json = ?');
    params.push(JSON.stringify(payload.modules));
  }
  if (payload.settings !== undefined) {
    assignments.push('settings_json = ?');
    params.push(JSON.stringify(payload.settings));
  }
  if (!assignments.length) return getTenant(id);
  db.prepare(`UPDATE tenants SET ${assignments.join(', ')}, updated_at = ? WHERE id = ?`).run(...params, now(), id);
  logActivity(actor, 'WORKSPACE_UPDATED', { tenantId: id, targetType: 'tenant', targetId: id, metadata: Object.keys(payload) });
  return getTenant(id);
}

export function setTenantStatus(id, status, actor) {
  const tenant = updateTenant(id, { status }, actor);
  logActivity(actor, `WORKSPACE_STATUS_${status.toUpperCase()}`, { tenantId: id, targetType: 'tenant', targetId: id });
  return tenant;
}

export function listInvitations(filters = {}) {
  const clauses = [];
  const params = [];
  if (filters.tenantId) {
    clauses.push('tenant_id = ?');
    params.push(filters.tenantId);
  }
  if (filters.status) {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT i.id, i.tenant_id AS tenantId, t.name AS tenantName, i.email, i.name, i.role, i.status,
      i.expires_at AS expiresAt, i.created_at AS createdAt, i.accepted_at AS acceptedAt
    FROM invitations i JOIN tenants t ON t.id = i.tenant_id ${where} ORDER BY i.created_at DESC
  `).all(...params);
}

export function createInvitation(payload, actor) {
  const tenant = getTenant(payload.tenantId);
  if (!tenant) throw new Error('Tenant introuvable.');
  const token = randomBytes(24).toString('base64url');
  const timestamp = now();
  const id = uid('invite');
  db.prepare(`
    INSERT INTO invitations (id, tenant_id, email, name, role, token_hash, status, expires_at, created_at, invited_by)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)
  `).run(
    id, payload.tenantId, payload.email.toLowerCase(), payload.name, payload.role, hashToken(token),
    new Date(Date.now() + 7 * 86400000).toISOString(), timestamp, actor?.id || null
  );
  logActivity(actor, 'INVITATION_CREATED', {
    tenantId: payload.tenantId, targetType: 'invitation', targetId: id, metadata: { email: payload.email, role: payload.role }
  });
  return { ...getInvitationById(id), token };
}

export function getInvitationById(id) {
  return db.prepare(`
    SELECT i.*, t.name AS tenantName, t.slug AS tenantSlug FROM invitations i
    JOIN tenants t ON t.id = i.tenant_id WHERE i.id = ?
  `).get(id);
}

export function getInvitationByToken(token) {
  const row = db.prepare(`
    SELECT i.*, t.name AS tenantName, t.slug AS tenantSlug FROM invitations i
    JOIN tenants t ON t.id = i.tenant_id
    WHERE i.token_hash = ? AND i.status = 'Pending' AND i.expires_at > ?
  `).get(hashToken(token), now());
  if (!row) return null;
  const { token_hash: _token_hash, ...safe } = row;
  return safe;
}

export function acceptInvitation(token, payload) {
  const invitation = getInvitationByToken(token);
  if (!invitation) throw new Error('Invitation invalide ou expirée.');
  const existing = findUserByEmail(invitation.email);
  const timestamp = now();
  const { hash, salt } = hashPassword(payload.password);
  let userId;
  if (existing) {
    userId = existing.id;
    db.prepare(`
      UPDATE users SET name = ?, role = ?, tenant_id = ?, password_hash = ?, password_salt = ?,
      must_change_password = 0, status = 'Active', updated_at = ? WHERE id = ?
    `).run(invitation.name, invitation.role, invitation.tenant_id, hash, salt, timestamp, userId);
  } else {
    userId = uid('user');
    db.prepare(`
      INSERT INTO users (id, tenant_id, name, email, phone, role, status, password_hash, password_salt,
      must_change_password, created_at, updated_at) VALUES (?, ?, ?, ?, '', ?, 'Active', ?, ?, 0, ?, ?)
    `).run(userId, invitation.tenant_id, invitation.name, invitation.email, invitation.role, hash, salt, timestamp, timestamp);
  }
  db.prepare("UPDATE invitations SET status = 'Accepted', accepted_at = ? WHERE id = ?").run(timestamp, invitation.id);
  logActivity({ id: userId, tenantId: invitation.tenant_id }, 'INVITATION_ACCEPTED', {
    tenantId: invitation.tenant_id, targetType: 'user', targetId: userId
  });
  return getUserById(userId);
}

export function revokeInvitation(id, actor) {
  const invitation = getInvitationById(id);
  if (!invitation) throw new Error('Invitation introuvable.');
  db.prepare("UPDATE invitations SET status = 'Revoked' WHERE id = ?").run(id);
  logActivity(actor, 'INVITATION_REVOKED', {
    tenantId: invitation.tenant_id, targetType: 'invitation', targetId: id
  });
  return getInvitationById(id);
}

export function resendInvitation(id, actor) {
  const invitation = getInvitationById(id);
  if (!invitation) throw new Error('Invitation introuvable.');
  const token = randomBytes(24).toString('base64url');
  db.prepare(`
    UPDATE invitations SET token_hash = ?, status = 'Pending', expires_at = ? WHERE id = ?
  `).run(hashToken(token), new Date(Date.now() + 7 * 86400000).toISOString(), id);
  logActivity(actor, 'INVITATION_RESENT', {
    tenantId: invitation.tenant_id, targetType: 'invitation', targetId: id
  });
  return { ...getInvitationById(id), token };
}

export function createResetToken(userId) {
  const token = randomBytes(24).toString('base64url');
  const user = getUserById(userId);
  db.prepare(`
    INSERT INTO tokens (id, token_hash, user_id, tenant_id, type, expires_at, metadata_json, created_at)
    VALUES (?, ?, ?, ?, 'reset', ?, '{}', ?)
  `).run(uid('token'), hashToken(token), userId, user?.tenantId || null, new Date(Date.now() + 3600000).toISOString(), now());
  return token;
}

export function listLogs(filters = {}) {
  const clauses = [];
  const params = [];
  if (filters.tenantId) {
    clauses.push('l.tenant_id = ?');
    params.push(filters.tenantId);
  }
  if (filters.actorId) {
    clauses.push('l.actor_id = ?');
    params.push(filters.actorId);
  }
  if (filters.q) {
    clauses.push('l.action LIKE ?');
    params.push(`%${filters.q}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT l.*, u.name AS actorName, u.email AS actorEmail, t.name AS tenantName
    FROM activity_logs l LEFT JOIN users u ON u.id = l.actor_id LEFT JOIN tenants t ON t.id = l.tenant_id
    ${where} ORDER BY l.created_at DESC LIMIT 500
  `).all(...params).map((row) => ({ ...row, metadata: parseJSON(row.metadata_json, {}) }));
}

export function getOverview() {
  const scalar = (sql) => db.prepare(sql).get().value;
  return {
    totalWorkspaces: scalar('SELECT COUNT(*) AS value FROM tenants'),
    activeWorkspaces: scalar("SELECT COUNT(*) AS value FROM tenants WHERE status = 'Active'"),
    pendingWorkspaces: scalar("SELECT COUNT(*) AS value FROM tenants WHERE status = 'Pending'"),
    suspendedWorkspaces: scalar("SELECT COUNT(*) AS value FROM tenants WHERE status = 'Suspended'"),
    totalUsers: scalar('SELECT COUNT(*) AS value FROM users'),
    superAdmins: scalar("SELECT COUNT(*) AS value FROM users WHERE role = 'SUPER ADMIN'"),
    pendingInvitations: scalar("SELECT COUNT(*) AS value FROM invitations WHERE status = 'Pending'"),
    activityToday: scalar("SELECT COUNT(*) AS value FROM activity_logs WHERE created_at >= date('now')"),
    recentWorkspaces: listTenants().slice(0, 6),
    recentActivity: listLogs().slice(0, 8)
  };
}

export function getGlobalStats() {
  const byStatus = db.prepare('SELECT status, COUNT(*) AS value FROM tenants GROUP BY status').all();
  const byRole = db.prepare('SELECT role, COUNT(*) AS value FROM users GROUP BY role').all();
  const byDay = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS value FROM activity_logs
    GROUP BY date(created_at) ORDER BY day DESC LIMIT 14
  `).all();
  return { byStatus, byRole, byDay };
}

export function getSetting(key, fallback = {}) {
  const row = db.prepare('SELECT value_json FROM platform_settings WHERE key = ?').get(key);
  return row ? parseJSON(row.value_json, fallback) : fallback;
}

export function setSetting(key, value) {
  db.prepare(`
    INSERT INTO platform_settings (key, value_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), now());
  return value;
}

export function listTenantRecords(tenantId, collection) {
  return db.prepare(`
    SELECT id, data_json, created_at, updated_at FROM records
    WHERE tenant_id = ? AND collection = ? ORDER BY created_at DESC
  `).all(tenantId, collection).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...parseJSON(row.data_json, {})
  }));
}

export function createTenantRecord(tenantId, collection, data, actor) {
  const id = uid('record');
  db.prepare(`
    INSERT INTO records (id, tenant_id, collection, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, collection, JSON.stringify(data), now(), now());
  logActivity(actor, 'RECORD_CREATED', { tenantId, targetType: collection, targetId: id });
  return { id, ...data };
}

export function deleteTenantRecord(tenantId, collection, id, actor) {
  const result = db.prepare('DELETE FROM records WHERE tenant_id = ? AND collection = ? AND id = ?').run(tenantId, collection, id);
  if (result.changes) logActivity(actor, 'RECORD_DELETED', { tenantId, targetType: collection, targetId: id });
  return result.changes > 0;
}

export function isSlugAvailable(slug, excludeId = null) {
  const row = db.prepare('SELECT id FROM tenants WHERE slug = ?').get(slug);
  return !row || row.id === excludeId;
}
