import { operationPermissions } from '../../api/meta'

type PermissionKey = keyof typeof operationPermissions
export type PermissionMethod = PermissionKey extends `${infer Method} ${string}` ? Method : never

export type PermissionPath<M extends PermissionMethod, P extends string> = P & (`${M} ${P}` extends PermissionKey ? P : never)

export function permission<M extends PermissionMethod, P extends string>(method: M, path: PermissionPath<M, P>): (typeof operationPermissions)[`${M} ${P}` & PermissionKey] {
  return operationPermissions[`${method} ${path}` as `${M} ${P}` & PermissionKey]
}
