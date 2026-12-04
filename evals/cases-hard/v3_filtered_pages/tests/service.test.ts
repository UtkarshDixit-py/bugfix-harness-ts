import { test } from "node:test";
import assert from "node:assert/strict";
import { UserRepo } from "../src/repo.ts";
import { UserService } from "../src/service.ts";
import type { User } from "../src/types.ts";

// 30 users: every third one (3, 6, 9, ...) is inactive, so 20 are active.
function makeUsers(): User[] {
  return Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    name: i % 5 === 0 ? `Alex ${i + 1}` : `User ${i + 1}`,
    status: (i + 1) % 3 === 0 ? "inactive" : "active",
  }));
}

const ids = (users: User[]) => users.map((u) => u.id);

test("unfiltered paging", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const page = svc.listUsers({ page: 2, pageSize: 10 });
  assert.deepEqual(ids(page.items), [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  assert.equal(page.total, 30);
  assert.equal(page.pageCount, 3);
});

test("filtered pages are full pages of matching users", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const page1 = svc.listUsers({ status: "active", page: 1, pageSize: 8 });
  const page2 = svc.listUsers({ status: "active", page: 2, pageSize: 8 });
  assert.deepEqual(ids(page1.items), [1, 2, 4, 5, 7, 8, 10, 11]);
  assert.deepEqual(ids(page2.items), [13, 14, 16, 17, 19, 20, 22, 23]);
});

test("the last filtered page holds the remainder", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const page3 = svc.listUsers({ status: "active", page: 3, pageSize: 8 });
  assert.deepEqual(ids(page3.items), [25, 26, 28, 29]);
});

test("total and pageCount describe the filtered list", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const page = svc.listUsers({ status: "active", page: 1, pageSize: 8 });
  assert.equal(page.total, 20);
  assert.equal(page.pageCount, 3);
});

test("status and search filters combine", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  // Alex users are ids 1, 6, 11, 16, 21, 26; of those 6 and 21 are inactive.
  const page = svc.listUsers({ status: "active", search: "ALEX", page: 1, pageSize: 3 });
  assert.deepEqual(ids(page.items), [1, 11, 16]);
  assert.equal(page.total, 4);
  assert.equal(page.pageCount, 2);
});

test("a page past the end is empty but reports the real totals", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const page = svc.listUsers({ status: "inactive", page: 5, pageSize: 4 });
  assert.deepEqual(page.items, []);
  assert.equal(page.total, 10);
  assert.equal(page.pageCount, 3);
});

test("changing a user's status refreshes cached pages", () => {
  const svc = new UserService(new UserRepo(makeUsers()));
  const before = svc.listUsers({ status: "active", page: 1, pageSize: 5 });
  assert.deepEqual(ids(before.items), [1, 2, 4, 5, 7]);
  svc.setStatus(2, "inactive");
  const after = svc.listUsers({ status: "active", page: 1, pageSize: 5 });
  assert.deepEqual(ids(after.items), [1, 4, 5, 7, 8]);
});
