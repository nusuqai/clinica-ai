/**
 * Dummy-data layer — TEMPORARY, for previewing the UI without a backend.
 * Remove `apis/mocks/` and restore `baseQuery: baseQueryWithReauth` in `apis/index.ts`
 * when the real API is integrated.
 */
import { FetchArgs } from '@reduxjs/toolkit/query/react';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface MockRequest {
  method: HttpMethod;
  /** Path without the query string, e.g. `/patients/p1`. */
  path: string;
  /** `:name` segments from the route pattern. */
  params: Record<string, string>;
  /** Query-string values merged with `FetchArgs.params`. */
  query: Record<string, string | undefined>;
  /** JSON body, or a `FormData` for uploads. */
  body: unknown;
}

/** Return the response body, or throw `mockError(...)` to answer with an error status. */
export type MockHandler = (req: MockRequest) => unknown;

export interface MockRoute {
  method: HttpMethod;
  /** e.g. `/patients/:id/appointments`. */
  path: string;
  handler: MockHandler;
}

export class MockHttpError extends Error {
  constructor(
    public status: number,
    public data: unknown
  ) {
    super(`Mock ${status}`);
  }
}

export const mockError = (status: number, message: string) =>
  new MockHttpError(status, { message });

interface CompiledRoute extends MockRoute {
  regex: RegExp;
  keys: string[];
}

const compile = (route: MockRoute): CompiledRoute => {
  const keys: string[] = [];
  const pattern = route.path
    .replace(/\/+$/, '')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([A-Za-z_]+)/g, (_, key: string) => {
      keys.push(key);
      return '([^/]+)';
    });
  return { ...route, keys, regex: new RegExp(`^${pattern}/?$`) };
};

export const createRouter = (routes: MockRoute[]) => {
  // Static segments win over params: `/patients/search` before `/patients/:id`.
  const compiled = routes
    .map(compile)
    .sort((a, b) => a.keys.length - b.keys.length || b.path.length - a.path.length);

  return (args: string | FetchArgs) => {
    const fetchArgs = typeof args === 'string' ? { url: args } : args;
    const method = ((fetchArgs.method ?? 'GET').toUpperCase() as HttpMethod) || 'GET';
    const [rawPath, search = ''] = fetchArgs.url.split('?');
    const path = rawPath.replace(/\/+$/, '') || '/';

    const query: Record<string, string | undefined> = {};
    search
      .split('&')
      .filter(Boolean)
      .forEach((pair) => {
        const [key, value = ''] = pair.split('=');
        query[decodeURIComponent(key)] = decodeURIComponent(value);
      });
    Object.entries((fetchArgs.params ?? {}) as Record<string, unknown>).forEach(([key, value]) => {
      if (value !== undefined && value !== null) query[key] = String(value);
    });

    for (const route of compiled) {
      if (route.method !== method) continue;
      const match = route.regex.exec(path);
      if (!match) continue;
      const params: Record<string, string> = {};
      route.keys.forEach((key, index) => {
        params[key] = decodeURIComponent(match[index + 1]);
      });
      return { route, request: { method, path, params, query, body: fetchArgs.body } };
    }
    return { route: undefined, request: { method, path, params: {}, query, body: fetchArgs.body } };
  };
};
