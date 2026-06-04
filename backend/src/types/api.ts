export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  role: "admin" | "user";
}
