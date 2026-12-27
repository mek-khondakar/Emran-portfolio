const test = require("node:test");
const assert = require("node:assert/strict");
const { initThemeToggle, initActionFeedback } = require("../ui-interactions.js");

function fixture() {
  const handlers = {};
  const attrs = {};
  const classes = new Set();
  const target = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    removeEventListener: (type, fn) => { if (handlers[type] === fn) delete handlers[type]; },
    setAttribute: (name, value) => { attrs[name] = value; },
    getAttribute: name => attrs[name],
    classList: {
      contains: name => classes.has(name),
      toggle: name => classes.has(name) ? classes.delete(name) : classes.add(name)
    }
  };
  return { target, handlers, attrs, classes };
}

test("theme switch keeps its accessible state synchronized", () => {
  const button = fixture();
  const body = fixture();
  const disconnect = initThemeToggle(button.target, body.target);
  assert.equal(button.attrs["aria-checked"], "false");
  button.handlers.click();
  assert.ok(body.classes.has("light"));
  assert.equal(button.attrs["aria-checked"], "true");
  button.handlers.click();
  assert.ok(!body.classes.has("light"));
  assert.equal(button.attrs["aria-checked"], "false");
  disconnect();
  assert.equal(button.handlers.click, undefined);
});

test("initial light state is announced without changing the theme", () => {
  const button = fixture(), body = fixture();
  body.classes.add("light");
  initThemeToggle(button.target, body.target);
  assert.equal(button.attrs["aria-checked"], "true");
  assert.ok(body.classes.has("light"));
});

test("action feedback runs on activation, restarts on repeat, and honors reduced motion", () => {
  const root = fixture();
  let played = 0, canceled = 0, reduced = false;
  const orb = { animate(frames, options) {
    played++;
    assert.equal(frames.length, 3);
    assert.equal(options.duration, 430);
    return { cancel() { canceled++; } };
  }};
  const control = { disabled:false, getAttribute: () => null, querySelector: () => orb };
  const target = { closest: () => control };
  const disconnect = initActionFeedback(root.target, () => reduced);
  root.handlers.click({ target });
  root.handlers.click({ target });
  assert.equal(played, 2);
  assert.equal(canceled, 1);
  reduced = true;
  root.handlers.click({ target });
  assert.equal(played, 2);
  reduced = false;
  control.disabled = true;
  root.handlers.click({ target });
  assert.equal(played, 2);
  control.disabled = false;
  root.handlers.click({ target, defaultPrevented:true });
  assert.equal(played, 2);
  disconnect();
  assert.equal(root.handlers.click, undefined);
});
