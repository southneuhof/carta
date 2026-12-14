import type { CollectionLoadContext, Load } from '../contracts/load'
import type { CollectionMeta, CollectionResult } from '../contracts/results'
import type { Source } from '../resources/source'
import type { SourceGuard } from '../resources/sourceGuard'
import type { RawSchema } from '../schemas/contracts'

export type QueryNamespace = string

export type QueryValues = Record<string, unknown>

export interface QueryLocationAdapter {
  read: (namespace: QueryNamespace) => QueryValues
  write: (namespace: QueryNamespace, values: QueryValues) => void
  watch: (namespace: QueryNamespace, onChange: (values: QueryValues) => void) => () => void
}

export type QueryKey = readonly unknown[]

export interface CollectionQueryOptions<TQuery extends object = Record<string, unknown>> {
  namespace?: QueryNamespace
  querySchema?: RawSchema<object, TQuery>
  pagination?: 'auto' | 'always' | false
  pageSizeOptions?: readonly number[]
  defaultPageSize?: number
  reorderable?: boolean
}

export type CollectionSource<TRecord extends object = Record<string, unknown>, TQuery extends object = Record<string, unknown>> =
  | { data: TRecord[]; load?: never; source?: never }
  | { load: Load<CollectionLoadContext<TQuery>, CollectionResult<TRecord>>; data?: never; source?: never }
  | { source: Source<CollectionLoadContext<TQuery>, CollectionResult<TRecord>, TQuery>; data?: never; load?: never }

export interface CollectionMetaOptions<TRecord extends object = Record<string, unknown>, TQuery extends object = Record<string, unknown>> {
  meta?: CollectionMeta
  searchParameters?: Record<string, unknown>
  resource?: string
  query?: TQuery
  sourceGuard?: SourceGuard<TRecord, CollectionLoadContext<TQuery>>
}

export type CollectionSourceOptions<TRecord extends object = Record<string, unknown>, TQuery extends object = Record<string, unknown>> =
  CollectionQueryOptions<TQuery> & CollectionSource<TRecord, TQuery> & CollectionMetaOptions<TRecord, TQuery>
