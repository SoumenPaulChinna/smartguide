import assert from "node:assert/strict";
import { test } from "node:test";
import { explainMongoError, maskUri } from "../src/dbErrors";

const srv = "mongodb+srv://u:p@cluster0.abc.mongodb.net/smartguide";
const cases: [string, string, RegExp][] = [
  ["querySrv ECONNREFUSED _mongodb._tcp.cluster0.abc.mongodb.net", srv, /DNS_SERVERS/],
  ["querySrv ENOTFOUND _mongodb._tcp.YOUR_HOST.mongodb.net", srv, /real connection string/],
  ["bad auth : Authentication failed.", srv, /Database Access/],
  ["Server selection timed out after 10000 ms", srv, /Network Access/],
  ["db already exists with different case already have: [smartguide] trying to create [SmartGuide]", srv, /lowercase/],
  ["connect ECONNREFUSED 127.0.0.1:27017", "mongodb://127.0.0.1:27017/smartguide", /brew services start/],
];
for (const [msg, uri, fix] of cases) {
  test(`explains: ${msg.slice(0, 40)}`, () => assert.match(explainMongoError(new Error(msg), uri).fix, fix));
}

test("maskUri hides the password", () => {
  assert.equal(maskUri("mongodb+srv://soumen:secret123@c.mongodb.net/x"), "mongodb+srv://soumen:****@c.mongodb.net/x");
});
