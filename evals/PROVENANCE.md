# Provenance of the vendored real-library cases

This file lives outside `evals/cases-hard/` on purpose: the sandbox copies only
a case folder, so a model working on a case never sees these upstream links
(which would point straight at the fix).

All three cases are snapshots of **vercel/ms** ("Tiny millisecond conversion
utility", formerly zeit/ms), https://github.com/vercel/ms, licensed **MIT**
(Copyright (c) 2016 Zeit, Inc. - the original `license.md` is kept in every
case folder).

Each case is the repository state at the commit **immediately before** a real
upstream bug fix, plus the test added by that fix. The reference fix (kept in
`evals/references/hard/<case>/index.js`) is the upstream version of `index.js`
at the fixing commit, unmodified.

| Case | Snapshot (pre-fix) commit SHA | Upstream fix commit SHA | Upstream PR |
|---|---|---|---|
| `r1_ms_negative_decimals` | `fe0bae301a6c41f68a01595658a4f4f0dcba0e84` (v2.1.1) | `2669f23e99be0bb6b65d365151884de52434301c` | https://github.com/vercel/ms/pull/111 "Fixed negative decimals less than -10 don't work" |
| `r2_ms_infinity` | `2669f23e99be0bb6b65d365151884de52434301c` | `d95e17fd75a93708c8a3daf5bb07bf649cd5931c` | https://github.com/vercel/ms/pull/116 "Support error in case of Infinity" |
| `r3_ms_malformed_minus` | `d95e17fd75a93708c8a3daf5bb07bf649cd5931c` | `d1add60365fe2340b750b1f7a254b83bea34e52d` | https://github.com/vercel/ms/pull/117 "Update regexp for `10-.5` is invalid input" |

(The PRs are their own issue text; there is no separate upstream issue.)

## What was changed from upstream, and why (so it runs offline under `node --test`)

- `tests.js` was renamed to `ms.test.js` so `node --test` discovers it, and its
  header now imports `describe` / `it` from `node:test` and loads a local
  assertion shim instead of the `expect.js` package. **The assertions are the
  upstream ones, unchanged**, including the line(s) the fix commit added.
- `support/expect.js` is a ~25-line stand-in for `expect.js` written for this
  eval; it implements only `to.be`, `to.throwError` and `to.not.throwError`,
  which are the only forms the upstream tests use.
- `package.json` is upstream's, except `scripts.test` is now `node --test`.
- Dropped as irrelevant to running the tests: `package-lock.json`,
  `.travis.yml`, `.npmrc`, `.gitignore`.
- `issue.md` is written for this eval, paraphrasing the upstream PR text
  (for r2 the code block is from the upstream PR description).
- `index.js` and `readme.md` are the upstream files at the snapshot commit.
