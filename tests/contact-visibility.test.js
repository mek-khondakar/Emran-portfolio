const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");

test("contact details and form are not subject to scroll reveal",()=>{
  const source=read("script.js");
  assert.doesNotMatch(source,/sr\.reveal\(["']\.contact-(?:info-panel|form)["']/);
  assert.match(read("style.css"),/#contact \.contact-info-panel,#contact \.contact-form\s*\{\s*opacity:1!important;\s*visibility:visible!important;\s*transform:none!important;/);
});

test("the sending interaction and native verification fallback remain intact",()=>{
  const markup=read("index.html");
  assert.match(markup,/<form[^>]+id="contactForm"[^>]+method="POST"/);
  assert.match(markup,/<script src="contact-transition\.js\?v=2"><\/script>/);
  assert.equal((markup.match(/class="contact-corner corner-(?:start|end)"/g)||[]).length,2);
  assert.match(read("style.css"),/\.contact-form\.is-sending \.contact-fields\s*\{opacity:0/);
});
