export interface User {
  id: number;
  name: string;
  status: "active" | "inactive";
}

export interface Page<T> {
  items: T[];
  /** 1-based page number. */
  page: number;
  pageSize: number;
  /** Number of items that match the filter (across all pages). */
  total: number;
  pageCount: number;
}

export interface ListQuery {
  status?: User["status"];
  /** Case-insensitive "name contains" search. */
  search?: string;
  page: number;
  pageSize: number;
}
