export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error', public details?: unknown) { super(message) }
}
export const badRequest = (m: string, d?: unknown) => new HttpError(400, m, 'bad_request', d)
export const unauthorized = (m = 'Sign in required') => new HttpError(401, m, 'unauthorized')
export const forbidden = (m = 'You do not have permission for this') => new HttpError(403, m, 'forbidden')
export const notFound = (what = 'Record') => new HttpError(404, `${what} not found`, 'not_found')
export const conflict = (m: string) => new HttpError(409, m, 'conflict')
