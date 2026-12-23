/** Helpers for dummy-data handlers. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import { PaginatedResponse } from '@/apis/@types/general';
import { DEFAULT_PAGE_SIZE } from '@/apis/pagination';

/** One page of `items`, shaped like the backend's paginated lists (`?page=N`). */
export function paginate<T>(
  items: T[],
  query: Record<string, string | undefined>,
  pageSize = DEFAULT_PAGE_SIZE
): PaginatedResponse<T> {
  const page = Math.max(1, Number(query.page) || 1);
  const size = Number(query.page_size) || pageSize;
  const pages = Math.max(1, Math.ceil(items.length / size));
  return {
    count: items.length,
    pages_number: pages,
    next: page < pages ? `?page=${page + 1}` : null,
    previous: page > 1 ? `?page=${page - 1}` : null,
    results: items.slice((page - 1) * size, page * size),
  };
}

/** Case-insensitive match of `search` against any of the given fields. */
export const matchesSearch = (
  search: string | undefined,
  ...fields: (string | null | undefined)[]
) => !search || fields.some((field) => field?.toLowerCase().includes(search.trim().toLowerCase()));

/** "YYYY-MM-DD", `offset` days from today. */
export const day = (offset = 0) => dayjs().add(offset, 'day').format('YYYY-MM-DD');

/** ISO timestamp, `offset` days (and optional hours/minutes) from now. */
export const at = (offset = 0, hour?: number, minute = 0) => {
  let value = dayjs().add(offset, 'day');
  if (hour !== undefined) value = value.hour(hour).minute(minute).second(0);
  return value.toISOString();
};

export const minutesAgo = (minutes: number) => dayjs().subtract(minutes, 'minute').toISOString();

let counter = 1000;
/** A new unique id for records created through mock mutations. */
export const newId = (prefix: string) => `${prefix}-${++counter}`;

/** Reads a JSON body or a FormData's text fields as a plain object. */
export function readBody<T extends object = Record<string, unknown>>(body: unknown): Partial<T> {
  if (!body) return {};
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const out: Record<string, unknown> = {};
    // RN FormData keeps entries in `_parts`; web FormData supports forEach.
    const parts = (body as unknown as { _parts?: [string, unknown][] })._parts;
    if (parts) parts.forEach(([key, value]) => (out[key] = value));
    else
      (body as unknown as { forEach: (cb: (v: unknown, k: string) => void) => void }).forEach(
        (v, k) => (out[k] = v)
      );
    return out as Partial<T>;
  }
  return body as Partial<T>;
}

export const ok = { success: true };

/** A placeholder image (works offline: returns null-safe remote URL used only in dev previews). */
export const placeholderImage = (seed: string, width = 480, height = 360) =>
  `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;

/** A tiny valid PDF-ish URL for attachment rows. */
export const placeholderFile = (name: string) =>
  `https://example.com/files/${encodeURIComponent(name)}`;
