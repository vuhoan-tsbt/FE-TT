import type { DecodedJwtPayload } from '../types/saga'

function base64UrlDecode(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  const base64 = padded + '='.repeat(padLen)
  return atob(base64)
}

export function decodeJwt(token: string | null): DecodedJwtPayload | null {
  if (!token) return null
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const json = base64UrlDecode(parts[1])
    return JSON.parse(json) as DecodedJwtPayload
  } catch {
    return null
  }
}

export function createDemoJwt(userId: number, username: string, tokenType: 'ACCESS' | 'REFRESH'): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  const nowSec = Math.floor(Date.now() / 1000)
  const expSec = nowSec + (tokenType === 'ACCESS' ? 900 : 604800)
  const payload = btoa(
    JSON.stringify({
      sub: username,
      userId,
      roles: ['ROLE_USER'],
      tokenType,
      iat: nowSec,
      exp: expSec,
    }),
  )
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  return `${header}.${payload}.demo-signature-hs256`
}
