const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
test("portfolio pages explicitly use the dedicated EK favicon", () => {
  for (const page of ["index.html", "contact-success.html", "v2/index.html", "docs/layout-preview.html"]) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const head = html.match(/<head>[\s\S]*?<\/head>/i)[0];
    const match = head.match(/<link rel="icon" type="image\/png" sizes="64x64" href="([^"]+)">/);
    assert.ok(match, page + " must explicitly declare the favicon");
    assert.equal(path.resolve(root, path.dirname(page), match[1].split("?")[0]), path.join(root, "favicon-ek.png"));
  }
  const png = fs.readFileSync(path.join(root, "favicon-ek.png"));
  assert.equal(png.subarray(0,8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), 64);
  assert.equal(png.readUInt32BE(20), 64);
});
