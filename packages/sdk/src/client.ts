import { hc } from 'hono/client'
import type { ClientRequestOptions, Hono, Schema, TypedResponse } from 'hono'
import type { StatusCode } from 'hono/utils/http-status'
import type { ErrorIssue, FileRouteDefinition } from '@southneuhof/sprindle'
import type { RouteContract } from '@southneuhof/api/routes-contract'

type RpcError = { error: string; message?: string; issues?: ErrorIssue[] }
type Endpoint<TInput, TOutput, TStatus extends StatusCode, TFormat extends string = 'json'> = {
  input: TInput
  output: TOutput
  outputFormat: TFormat
  status: TStatus
}
type Result<TInput, TOutput, TKind extends string> =
  TOutput extends TypedResponse<infer TData, infer TStatus, infer TFormat> ? Endpoint<TInput, TData, TStatus, TFormat> :
  TOutput extends Response ? Endpoint<TInput, unknown, StatusCode, string> :
  Endpoint<TInput, TOutput, TKind extends 'create' ? 201 : 200>
type WriteMethod = 'post' | 'put' | 'patch' | 'delete'
type ErrorStatus<TKind extends string, TMethod extends string> =
  | 400 | 401 | 403 | 500
  | (TKind extends 'list' ? never : 404)
  | (TMethod extends WriteMethod ? 409 | 422 : never)

type ParamNames<TPath extends string> =
  TPath extends `${string}:${infer TParam}/${infer TRest}` ? TParam | ParamNames<`/${TRest}`> :
  TPath extends `${string}:${infer TParam}` ? TParam : never
type Query = Record<string, string | undefined>
type DefaultInput<TKind extends string, TMethod extends string> =
  TKind extends 'list' ? { query: Query } :
  TKind extends 'route' ? TMethod extends WriteMethod ? { query?: Query; json?: Record<string, unknown> } : { query?: Query } :
  { query?: Query }
type KnownInput<TInput, TKind extends string, TMethod extends string> =
  TKind extends 'create' | 'update' ? { json: TInput } :
  unknown extends TInput ? DefaultInput<TKind, TMethod> :
  TInput extends { query: infer TQuery } ? {} extends TQuery ? Omit<TInput, 'query'> & { query?: TQuery } : TInput :
  TInput
type Input<TPath extends string, TInput, TKind extends string, TMethod extends string> =
  KnownInput<TInput, TKind, TMethod> & ([ParamNames<TPath>] extends [never] ? {} : { param: Record<ParamNames<TPath>, string> })
type ContractEntry<TContract> = TContract extends { path: infer TPath extends string; method: infer TMethod extends string; definition: infer TDefinition }
  ? TDefinition extends FileRouteDefinition<infer TInput, infer TOutput, infer TKind>
    ? { [P in TPath]: { [M in `$${TMethod}`]:
      | Result<Input<TPath, TInput, TKind, TMethod>, TOutput, TKind>
      | Endpoint<Input<TPath, TInput, TKind, TMethod>, RpcError, ErrorStatus<TKind, TMethod>>
    } }
    : never
  : never
type UnionToIntersection<T> = (T extends unknown ? (value: T) => void : never) extends (value: infer U) => void ? U : never
type AppSchema = UnionToIntersection<ContractEntry<RouteContract>> extends infer TSchema extends Schema ? TSchema : never

export type RpcClient = ReturnType<typeof hc<Hono<{}, AppSchema>>>

export function createRpcClient(baseUrl: string, options: ClientRequestOptions = {}): RpcClient {
  return hc<Hono<{}, AppSchema>>(baseUrl, { ...options, init: { credentials: 'include', ...options.init } })
}
