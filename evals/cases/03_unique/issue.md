# uniquePreserveOrder keeps the last copy, not the first

`uniquePreserveOrder(items)` should return the distinct values in `items`,
keeping the *first* time each value appeared.

Right now the filter uses `lastIndexOf`, so later duplicates win.
For example, `uniquePreserveOrder(["b", "a", "b", "c", "a"])` must be
`["b", "a", "c"]`, not `["b", "c", "a"]`. Empty input should return [].
