export type Role = 'owner' | 'admin' | 'manager' | 'cashier' | 'captain' | 'chef' | 'rider' | 'accountant'

/* resource:action. '*' = everything. Add a role or tweak access here; the whole API follows. */
const matrix: Record<Role, string[]> = {
  owner: ['*'],
  admin: ['*'],
  manager: ['orders:*', 'kitchen:*', 'menu:*', 'inventory:*', 'customers:*', 'growth:*', 'delivery:*', 'floor:*', 'finance:read', 'staff:read', 'reports:read', 'insights:read', 'online:*', 'outlets:read', 'theme:*'],
  cashier: ['outlets:read', 'orders:*', 'customers:*', 'menu:read', 'floor:*', 'kitchen:read', 'growth:read'],
  captain: ['outlets:read', 'orders:read', 'orders:write', 'menu:read', 'customers:read', 'floor:*', 'kitchen:read'],
  chef: ['outlets:read', 'kitchen:*', 'menu:read', 'inventory:read', 'inventory:write', 'orders:read'],
  rider: ['outlets:read', 'delivery:*', 'orders:read'],
  accountant: ['outlets:read', 'finance:*', 'reports:read', 'orders:read', 'insights:read', 'inventory:read', 'customers:read'],
}

export function can(role: Role | 'api', perm: string, scopes: string[] = []): boolean {
  if (role === 'api') return scopes.includes('*') || scopes.includes(perm) || scopes.includes(perm.split(':')[0] + ':*')
  const [res] = perm.split(':')
  return matrix[role]?.some((p) => p === '*' || p === perm || p === `${res}:*`) ?? false
}
/** Highest manual discount % each role may give without escalation. */
export const discountCap: Record<string, number> = { owner: 100, admin: 100, manager: 30, cashier: 10, captain: 5 }
export const roles = Object.keys(matrix) as Role[]
