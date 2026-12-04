# Router mismatches on paths with dots, and values with special characters

Two problems with our little HTTP router:

1. A route like `/files/:name.json` is supposed to serve only paths ending in
   `.json`, but it also matches things like `/files/reportxjson`.
2. When a URL contains an encoded slash or ampersand in a path value, such as
   `/search/rock%26roll` or `/search/a%2Fb`, the handler gets the raw `%26` /
   `%2F` text instead of the decoded `&` / `/`.

Please fix the router so both work.
