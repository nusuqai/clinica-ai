/** List endpoints return one page at a time. */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  pages_number: number;
  previous: string | null;
  results: T[];
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
}

/** Standard body of a successful write that returns nothing else. */
export interface SuccessResponse {
  success: boolean;
}
