// A tiny stand-in for the `expect.js` assertion library, written for this eval
// so the upstream tests can run offline with Node's built-in test runner.
// It supports only what ms's tests use:
//   expect(x).to.be(y)                 strict equality
//   expect(fn).to.throwError()         fn must throw
//   expect(fn).to.not.throwError()     fn must not throw
const assert = require('node:assert');

function expect(actual) {
  return {
    to: {
      be(expected) {
        assert.strictEqual(actual, expected);
      },
      throwError() {
        assert.throws(actual);
      },
      not: {
        throwError() {
          assert.doesNotThrow(actual);
        },
      },
    },
  };
}

module.exports = expect;
