const moduleSpecs = [
  ['users', 'Users', [
    ['view-users', 'View Users', 'View user accounts.'],
    ['list-users', 'List Users', 'List user accounts.'],
    ['detail-users', 'Detail Users', 'View a user account.'],
    ['create-users', 'Create Users', 'Create user accounts.'],
    ['update-users', 'Update Users', 'Update user accounts.'],
  ]],
  ['roles', 'Roles', [
    ['view-roles', 'View Roles', 'View roles.'],
    ['list-roles', 'List Roles', 'List roles.'],
    ['detail-roles', 'Detail Roles', 'View a role.'],
    ['create-roles', 'Create Roles', 'Create roles.'],
    ['update-roles', 'Update Roles', 'Update roles.'],
    ['delete-roles', 'Delete Roles', 'Delete roles.'],
  ]],
  ['permissions', 'Permissions', [
    ['view-permissions', 'View Permissions', 'View permissions.'],
    ['list-permissions', 'List Permissions', 'List permissions.'],
    ['detail-permissions', 'Detail Permissions', 'View a permission.'],
  ]],
  ['role-permissions', 'Role Permissions', [
    ['list-role-permissions', 'List Role Permissions', "List a role's permissions."],
    ['create-role-permissions', 'Grant Role Permission', 'Grant a permission to a role.'],
    ['delete-role-permissions', 'Revoke Role Permission', 'Revoke a permission from a role.'],
  ]],
  ['role-assignments', 'Role Assignments', [
    ['list-role-assignments', 'List Role Assignments', "List a user's roles."],
    ['create-role-assignments', 'Assign Role', 'Assign a role to a user.'],
    ['delete-role-assignments', 'Unassign Role', 'Remove a role from a user.'],
  ]],
] as const

export type PermissionCode = (typeof moduleSpecs)[number][2][number][0]

export const authorizationModules = moduleSpecs.map(([code, name, permissions]) => ({
  code,
  name,
  active: true as const,
  permissions: (permissions as readonly (readonly [PermissionCode, string, string])[]).map(([code, name, description]) => ({
    code,
    name,
    description,
    targetType: 'global' as const,
    active: true as const,
  })),
}))
