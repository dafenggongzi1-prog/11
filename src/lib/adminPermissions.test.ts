import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PERMISSION_SPECS,
  ADMIN_ROLE_PRESETS,
  ALL_ADMIN_PERMISSIONS,
  hasAdminPermission,
  inferRolePresetFromPermissions,
  resolveEffectiveAdminPermissions,
  validateNewAdminAccountInput,
  type AdminPermissionKey,
} from './adminPermissions';

test('Admin RBAC defines all 10 module permissions including moderation and permissions', () => {
  assert.equal(ADMIN_PERMISSION_SPECS.length, 10);
  assert.equal(ALL_ADMIN_PERMISSIONS.length, 10);
  assert.ok(ALL_ADMIN_PERMISSIONS.includes('moderation'));
  assert.ok(ALL_ADMIN_PERMISSIONS.includes('permissions'));
  assert.equal(ADMIN_ROLE_PRESETS.length, 5);
});

test('Primary and legacy ADMIN accounts automatically resolve full SUPER_ADMIN rights including moderation', () => {
  const legacyAdmin = { role: 'ADMIN' as const };
  const perms = resolveEffectiveAdminPermissions(legacyAdmin);
  assert.equal(perms.length, 10);
  assert.equal(hasAdminPermission(legacyAdmin, 'moderation'), true);
  assert.equal(hasAdminPermission(legacyAdmin, 'permissions'), true);

  const disabledAdmin = {
    role: 'ADMIN' as const,
    adminRolePreset: 'SUPER_ADMIN' as const,
    adminDisabled: true,
  };
  assert.equal(resolveEffectiveAdminPermissions(disabledAdmin).length, 0);
  assert.equal(hasAdminPermission(disabledAdmin, 'moderation'), false);
});

test('Limited sub-admin presets strictly enforce scoped permissions', () => {
  const modPerms: AdminPermissionKey[] = ['overview', 'moderation', 'members'];
  const modAdmin = {
    role: 'ADMIN' as const,
    adminRolePreset: 'COMMUNITY_MOD' as const,
    adminPermissions: modPerms,
  };
  assert.equal(hasAdminPermission(modAdmin, 'moderation'), true);
  assert.equal(hasAdminPermission(modAdmin, 'members'), true);
  assert.equal(hasAdminPermission(modAdmin, 'permissions'), false);
  assert.equal(hasAdminPermission(modAdmin, 'db'), false);
  assert.equal(inferRolePresetFromPermissions(['overview', 'moderation', 'members']), 'COMMUNITY_MOD');
  assert.equal(inferRolePresetFromPermissions(['overview', 'collect']), 'CUSTOM');
});

test('validateNewAdminAccountInput rejects weak passwords, invalid emails, and empty permissions', () => {
  assert.equal(
    validateNewAdminAccountInput({
      displayName: '运营甲',
      email: 'ops@starter-race.local',
      password: '123',
      permissions: ['overview'],
    }).valid,
    false,
  );
  assert.equal(
    validateNewAdminAccountInput({
      displayName: '运营甲',
      email: 'not-an-email',
      password: 'Password123',
      permissions: ['overview'],
    }).valid,
    false,
  );
  assert.equal(
    validateNewAdminAccountInput({
      displayName: '运营甲',
      email: 'ops@starter-race.local',
      password: 'Password123',
      permissions: [],
    }).valid,
    false,
  );
  assert.equal(
    validateNewAdminAccountInput({
      displayName: '社区风控官',
      email: 'mod@starter-race.local',
      phone: '13800138000',
      password: 'StrongPassword99',
      permissions: ['overview', 'moderation'],
    }).valid,
    true,
  );
});
