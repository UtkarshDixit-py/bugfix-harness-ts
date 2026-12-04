import { RecentCache } from "./cache.ts";
import { bySearch, byStatus } from "./filters.ts";
import { paginate } from "./paginate.ts";
import type { UserRepo } from "./repo.ts";
import type { ListQuery, Page, User } from "./types.ts";

export class UserService {
  private repo: UserRepo;
  private cache = new RecentCache<Page<User>>(20);

  constructor(repo: UserRepo) {
    this.repo = repo;
  }

  /** One page of users, optionally filtered by status and/or a name search. */
  listUsers(query: ListQuery): Page<User> {
    const key = JSON.stringify([query.status ?? null, query.search ?? null, query.page, query.pageSize]);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const page = paginate(this.repo.all(), query.page, query.pageSize);
    const items = bySearch(byStatus(page.items, query.status), query.search);
    const result: Page<User> = { ...page, items };
    this.cache.set(key, result);
    return result;
  }

  /** Change a user's status. Cached pages may now be out of date, so drop them. */
  setStatus(id: number, status: User["status"]): void {
    this.repo.setStatus(id, status);
    this.cache.clear();
  }
}
