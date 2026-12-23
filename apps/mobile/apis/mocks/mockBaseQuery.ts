/**
 * Dummy-data base query — TEMPORARY, for previewing the UI without a backend.
 * `apis/index.ts` uses it instead of `baseQueryWithReauth`. Every request is
 * answered by the handlers in `apis/mocks/handlers` after a short delay, so
 * loading states still show. Unknown routes answer 404 and log a warning.
 */
import { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { RootState } from '@/redux';
import routes from './handlers';
import { createRouter, MockHttpError } from './router';
import { setMockUser } from './session';

const resolve = createRouter(routes);
const DELAY_MS = 350;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Handlers return shared seed objects: hand RTK Query its own copy. */
const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

const mockBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api
) => {
  setMockUser((api.getState() as RootState).auth.userData);
  const { route, request } = resolve(args);
  await wait(DELAY_MS);

  if (!route) {
    if (__DEV__) console.warn(`[mock api] no handler for ${request.method} ${request.path}`);
    return {
      error: { status: 404, data: { message: `No mock for ${request.method} ${request.path}` } },
    };
  }

  try {
    const data = await route.handler(request);
    return { data: clone(data ?? null) };
  } catch (error) {
    if (error instanceof MockHttpError) {
      return { error: { status: error.status, data: error.data } };
    }
    if (__DEV__) console.warn(`[mock api] ${request.method} ${request.path} threw`, error);
    return { error: { status: 500, data: { message: String(error) } } };
  }
};

export default mockBaseQuery;
