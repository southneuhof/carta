import { z } from 'zod'

export const errorEnvelopeSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  issues: z.array(z.object({
    path: z.array(z.union([z.string(), z.number()])),
    message: z.string(),
    code: z.string().optional(),
  })).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
})

export type ErrorIssue = NonNullable<z.output<typeof errorEnvelopeSchema>['issues']>[number]
type HttpErrorOptions = Omit<z.output<typeof errorEnvelopeSchema>, 'error'>

export class HttpError extends Error {
  readonly issues?: ErrorIssue[]
  readonly details?: Record<string, unknown>
  constructor(readonly status: number, readonly code: string, { message, issues, details }: HttpErrorOptions = {}) {
    super(message)
    this.name = 'HttpError'
    this.issues = issues
    this.details = details
  }
}

export const isHttpError = (value: unknown): value is HttpError => value instanceof HttpError
export const isZodError = (error: unknown): error is z.core.$ZodError => error instanceof z.core.$ZodError
export const unauthorized = (message?: string) => new HttpError(401, 'unauthorized', { message })
export const forbidden = (message?: string) => new HttpError(403, 'forbidden', { message })
export const notFound = (message?: string) => new HttpError(404, 'not_found', { message })
export const validationError = (messageOrIssues: string | ErrorIssue[]) =>
  new HttpError(400, 'validation_error', typeof messageOrIssues === 'string' ? { message: messageOrIssues } : { issues: messageOrIssues })

export const zodErrorIssues = (error: z.core.$ZodError): ErrorIssue[] =>
  error.issues.map(({ path, message, code }) => ({
    path: path.filter((part): part is string | number => typeof part === 'string' || typeof part === 'number'),
    message,
    code,
  }))

export const toErrorEnvelope = ({ code, message, issues, details }: HttpError) => ({
  error: code,
  ...(message ? { message } : {}),
  ...(issues?.length ? { issues } : {}),
  ...(details ? { details } : {}),
})
