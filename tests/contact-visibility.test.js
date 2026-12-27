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

test("the sending animation and verified-only submission remain intact",()=>{
  const markup=read("index.html");
  assert.match(markup,/<form[^>]+id="contactForm"[^>]+method="POST"/);
  assert.match(markup,/<script src="contact-transition\.js\?v=4"><\/script>/);
  assert.doesNotMatch(markup, /action="https:\/\/formsubmit\.co/);
  assert.match(markup, /contact-otp-config\.js/);
  assert.equal((markup.match(/class="contact-corner corner-(?:start|end)"/g)||[]).length,2);
  assert.match(read("style.css"),/\.contact-form\.is-sending \.contact-fields\s*\{opacity:0/);
});

test("paper plane floats and three dots cycle only while sending",()=>{
  const markup=read("index.html"), css=read("style.css"), js=read("contact-transition.js");
  assert.match(markup, /class="transfer-copy">Sending your message<\/span><span class="transfer-dots" aria-hidden="true"><span>\.<\/span><span>\.<\/span><span>\.<\/span>/);
  assert.match(css, /\.contact-form\.is-sending:not\(\.is-success\) \.transfer-symbol i\.fa-paper-plane\s*\{[^}]*contact-plane-hover[^}]*infinite/s);
  assert.match(css, /@keyframes contact-plane-hover\s*\{[^}]*translateY\(0\)[\s\S]*translateY\(-7px\)/);
  for (const n of [1,2,3]) assert.ok(css.includes("contact-dot-"+n));
  assert.match(css, /\.contact-form\.is-success \.transfer-dots\s*\{display:none/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)[\s\S]*\.transfer-dots > span\s*\{animation:none!important;opacity:1/);
  assert.match(js, /querySelector\("\.transfer-copy"\)/);
});
