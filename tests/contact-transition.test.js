const test = require("node:test");
const assert = require("node:assert/strict");
const { initContactTransition, SEND_ANIMATION_MS } = require("../contact-transition.js");

function fixture({ reduced = false, invalidOnRetry = false, noStorage = false } = {}) {
  const classes = new Set(), formHandlers = {}, winHandlers = {}, timers = new Map(), storage = {};
  let id = 0, nativePosts = 0, requests = 0, submittedButton = null;
  const status = {textContent:""};
  const attrNode = () => ({attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});
  const fields = attrNode(), button = attrNode();
  function submitEvent(submitter = button) {
    return {submitter,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};
  }
  const form = {
    querySelector(selector){return selector===".contact-status"?status:selector===".contact-fields"?fields:button;},
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},
    addEventListener(type,fn){formHandlers[type]=fn;},removeEventListener(type){delete formHandlers[type];},
    requestSubmit(submitter){
      requests++;
      submittedButton=submitter;
      if(invalidOnRetry)return;
      const event=submitEvent(submitter);
      formHandlers.submit(event);
      if(!event.defaultPrevented)nativePosts++;
    }
  };
  const win = {
    matchMedia:()=>({matches:reduced}),sessionStorage:{setItem(key,value){if(noStorage)throw Error("blocked");storage[key]=value;}},
    setTimeout(fn,delay){assert.equal(delay,SEND_ANIMATION_MS);timers.set(++id,fn);return id;},
    clearTimeout(id){timers.delete(id);},
    addEventListener(type,fn){winHandlers[type]=fn;},removeEventListener(type){delete winHandlers[type];}
  };
  const doc = {body:{classList:{contains:c=>c==="light"}}};
  const dispose=initContactTransition(form,win,doc);
  return {
    classes, fields, button, status, timers, storage, dispose,
    get nativePosts(){return nativePosts;},get requests(){return requests;},get submittedButton(){return submittedButton;},
    submit(){
      const e=submitEvent();formHandlers.submit(e);
      if(!e.defaultPrevented)nativePosts++;
      return e;
    },
    flush(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}},
    back(){winHandlers.pageshow({persisted:true});}
  };
}

test("valid submission plays the transfer and then posts natively once",()=>{
  const f=fixture();
  assert.ok(f.submit().defaultPrevented);
  assert.ok(f.classes.has("is-sending"));
  assert.equal(f.fields.attrs["aria-busy"],"true");
  assert.equal(f.button.attrs["aria-disabled"],"true");
  assert.match(f.status.textContent,/Sending/);
  assert.equal(f.storage["mek-contact-theme"],"light");
  assert.equal(f.nativePosts,0);
  f.submit(); // repeated submit during the animation
  assert.equal(f.timers.size,1);
  f.flush();
  assert.equal(f.requests,1);
  assert.equal(f.nativePosts,1);
  assert.equal(f.submittedButton,f.button);
  f.submit();
  assert.equal(f.nativePosts,1);
  f.back();
  assert.ok(!f.classes.has("is-sending"));
  assert.equal(f.button.attrs["aria-disabled"],undefined);
  assert.equal(f.fields.attrs["aria-busy"],undefined);
  f.dispose();
});

test("reduced-motion visitors submit without delaying or animating",()=>{
  const f=fixture({reduced:true});
  assert.ok(!f.submit().defaultPrevented);
  assert.equal(f.nativePosts,1);
  assert.equal(f.timers.size,0);
  assert.ok(!f.classes.has("is-sending"));
  f.dispose();
});

test("if native validation changes during the delay, restore the editable form",()=>{
  const f=fixture({invalidOnRetry:true});
  f.submit();
  f.flush();
  assert.equal(f.requests,1);
  assert.equal(f.nativePosts,0);
  assert.ok(!f.classes.has("is-sending"));
  assert.equal(f.fields.attrs["aria-busy"],undefined);
  f.dispose();
});

test("unavailable theme storage does not prevent native submission",()=>{
  const f=fixture({noStorage:true});
  f.submit();
  f.flush();
  assert.equal(f.nativePosts,1);
  f.dispose();
});
