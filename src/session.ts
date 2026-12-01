
import { base64url, jwtDecrypt, EncryptJWT } from 'jose';
import { RequestCookies, ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';
import { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';
import { cookies, headers, type UnsafeUnwrappedHeaders } from 'next/headers';
import 'server-only';

export interface SessionData {
  accessToken: string,
  tokenExp: string,
  refreshToken: string,
}

const secretKey = base64url.decode(process.env.SESSION_ENCRYPT_KEY || '');
const cookieName = 'virtual-guillotine-session'

export async function decryptSessionCookie(cookies: RequestCookies | ReadonlyRequestCookies): Promise<SessionData | null> {
  const cookie = cookies.get(cookieName);
  if (!cookie) {
    return null;
  }

  return jwtDecrypt(cookie.value, secretKey).then(result => {
    const sess = {
      accessToken: result.payload.accessToken as string,
      tokenExp: result.payload.tokenExp as string,
      refreshToken: result.payload.refreshToken as string
    }

    if (!sess.accessToken) {
      return null;
    }

    return sess;
  })
  .catch(() => {
    return null;
  });
}

export function getSession(): SessionData | null {
  if (!(/* @next-codemod-error Await this API and update its callers; remove the temporary UnsafeUnwrappedHeaders cast after repairing the migration. */
  headers() as unknown as UnsafeUnwrappedHeaders).get('session-accessToken')) {
    return null;
  }

  return {
    accessToken: (/* @next-codemod-error Await this API and update its callers; remove the temporary UnsafeUnwrappedHeaders cast after repairing the migration. */
    headers() as unknown as UnsafeUnwrappedHeaders).get('session-accessToken') as string,
    tokenExp: (/* @next-codemod-error Await this API and update its callers; remove the temporary UnsafeUnwrappedHeaders cast after repairing the migration. */
    headers() as unknown as UnsafeUnwrappedHeaders).get('session-tokenExp') as string,
    refreshToken: (/* @next-codemod-error Await this API and update its callers; remove the temporary UnsafeUnwrappedHeaders cast after repairing the migration. */
    headers() as unknown as UnsafeUnwrappedHeaders).get('session-refreshToken') as string,
  };
}

export async function setSession(cookies: RequestCookies | ReadonlyRequestCookies | ResponseCookies, data: SessionData) {
  const jwt = await new EncryptJWT({...data})
    .setProtectedHeader({ alg: 'dir', enc: 'A128CBC-HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .encrypt(secretKey)

  cookies.set(cookieName, jwt);
}

export async function destroySession() {
  (await cookies()).delete(cookieName);
}
