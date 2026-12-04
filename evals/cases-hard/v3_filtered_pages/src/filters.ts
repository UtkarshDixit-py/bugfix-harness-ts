import type { ListQuery, User } from "./types.ts";

export function byStatus(users: User[], status: ListQuery["status"]): User[] {
  return status ? users.filter((u) => u.status === status) : users;
}

export function bySearch(users: User[], search: ListQuery["search"]): User[] {
  const needle = (search ?? "").trim().toLowerCase();
  return needle ? users.filter((u) => u.name.toLowerCase().includes(needle)) : users;
}
