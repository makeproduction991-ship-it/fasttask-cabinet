import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { after, test } from 'node:test';

const dbFile = path.join(os.tmpdir(), `fasttask-security-${process.pid}.db`);
process.env.FASTTASK_DB_PATH = dbFile;
process.env.FASTTASK_SUPERADMIN_PASSWORD = 'TestAdmin!2026';

const store = await import('../db.js');

after(() => {
  store.db.close();
  fs.rmSync(dbFile, { force: true });
  fs.rmSync(`${dbFile}-wal`, { force: true });
  fs.rmSync(`${dbFile}-shm`, { force: true });
});

test('password hashing verifies only the matching password', () => {
  const { hash, salt } = store.hashPassword('SecurePass!2026');
  assert.equal(store.verifyPassword('SecurePass!2026', hash, salt), true);
  assert.equal(store.verifyPassword('WrongPass!2026', hash, salt), false);
  assert.equal(store.verifyPassword('', null, null), false);
});

test('sessions resolve the authenticated tenant only', () => {
  const tenantA = store.createTenant({ name: 'Tenant A', slug: 'tenant-a', email: 'a@example.com', status: 'Active' }, null);
  const tenantB = store.createTenant({ name: 'Tenant B', slug: 'tenant-b', email: 'b@example.com', status: 'Active' }, null);
  const userA = store.createUser({ name: 'Owner A', email: 'owner-a@example.com', role: 'WORKSPACE OWNER', tenantId: tenantA.id }, null);
  const userB = store.createUser({ name: 'Owner B', email: 'owner-b@example.com', role: 'WORKSPACE OWNER', tenantId: tenantB.id }, null);
  store.setPassword(userA.id, 'PasswordA!2026');
  store.setPassword(userB.id, 'PasswordB!2026');
  const tokenA = store.createSession(userA.id);
  const tokenB = store.createSession(userB.id);
  assert.equal(store.getSessionUser(tokenA).tenantId, tenantA.id);
  assert.equal(store.getSessionUser(tokenB).tenantId, tenantB.id);
  assert.equal(store.getSessionUser('invalid-token'), null);
});

test('tenant records are readable and deletable only inside their tenant', () => {
  const tenantA = store.getTenantBySlug('tenant-a');
  const tenantB = store.getTenantBySlug('tenant-b');
  const userA = store.listUsers({ tenantId: tenantA.id })[0];
  const userB = store.listUsers({ tenantId: tenantB.id })[0];
  const recordA = store.createTenantRecord(tenantA.id, 'clients', { name: 'Client A' }, userA);
  const recordB = store.createTenantRecord(tenantB.id, 'clients', { name: 'Client B' }, userB);
  const aRecords = store.listTenantRecords(tenantA.id, 'clients');
  const bRecords = store.listTenantRecords(tenantB.id, 'clients');
  assert.deepEqual(aRecords.map((item) => item.id), [recordA.id]);
  assert.deepEqual(bRecords.map((item) => item.id), [recordB.id]);
  assert.equal(store.deleteTenantRecord(tenantA.id, 'clients', recordB.id, userA), false);
  assert.equal(store.deleteTenantRecord(tenantB.id, 'clients', recordB.id, userB), true);
});

test('invitations are single use and bind the user to the invited tenant', () => {
  const tenant = store.getTenantBySlug('tenant-b');
  const invitation = store.createInvitation({
    tenantId: tenant.id,
    email: 'invited@example.com',
    name: 'Invited User',
    role: 'STANDARD USER'
  }, null);
  const user = store.acceptInvitation(invitation.token, { password: 'InvitedPass!2026' });
  assert.equal(user.tenantId, tenant.id);
  assert.equal(user.role, 'STANDARD USER');
  assert.equal(store.getInvitationByToken(invitation.token), null);
  assert.equal(store.verifyPassword('InvitedPass!2026',
    store.db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id).password_hash,
    store.db.prepare('SELECT password_salt FROM users WHERE id = ?').get(user.id).password_salt), true);
});
