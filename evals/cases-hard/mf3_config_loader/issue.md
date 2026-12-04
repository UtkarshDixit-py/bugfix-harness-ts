# Settings from one request leak into the next

In our service, each request builds its own config with `loadConfig(...)`,
passing per-request overrides. We're seeing settings from an earlier request
show up in later ones: e.g. after one request overrides the port, the next
request (which passed no overrides) still gets that port. Restarting the
process "fixes" it until it happens again.

Requests should be completely independent of each other. Please fix it.
