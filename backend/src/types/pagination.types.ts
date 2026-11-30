export interface PageQuery {
  page: number;
  limit: number;
}

export interface Paged<T> {
  data: T[];
  totalItems: number;
  totalPages: number;
  page: number;
  limit: number;
}
