const test = require("node:test");
const assert = require("node:assert/strict");
const { initContactTransition, responseResult, SEND_ANIMATION_MS, SUCCESS_ANIMATION_MS, REQUEST_TIMEOUT_MS } = require("../contact-transition.js");

const response = (status, data) => ({status, ok: status >= 200 && status < 300, json: async () => data});
const classList = () => {
  const set = new Set();
  return { add: (...xs) => xs.forEach(x => set.add(x)), remove: (...xs) => xs.forEach(x => set.delete(x)), contains: x => set.has(x), toggle(x, force) { if (force ?? !set.has(x)) set.add(x); else set.delete(x); } };
};
function fixture({ reduced = false, noStorage = false, request } = {}) {
  const classes=classList(), handlers={}, windowHandlers={}, timers=new Map(), storage={}, redirects=[], fetches=[];
  let id=0, resets=0, nativePosts=0;
  const node=()=>({textContent:"",classList:classList(),attrs:{},hidden:true,inert:false,disabled:false,handlers:{},
    setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},
    addEventListener(k,v){this.handlers[k]=v;},removeEventListener(k){delete this.handlers[k];}
  });
  const fields=node(), button=node(), status=node(), label=node(), transfer=node(), icon=node(), verification=node();
  const values={name:"Visitor",email:"visitor@example.com",_subject:"Test",message:"Keep me",_honey:"",_next:"https://example.com/thanks",_url:"https://example.com/#contact"};
  const nodes={".contact-status":status,".contact-fields":fields,'button[type="submit"]':button,".contact-button-label":label,".transfer-copy":transfer,".transfer-symbol i":icon,".contact-verify":verification};
  function evt(){return {defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};}
  const form={action:"https://formsubmit.co/example@example.com",classList:classes,querySelector:s=>nodes[s],
    addEventListener(k,v){handlers[k]=v;},removeEventListener(k){delete handlers[k];},
    reset(){resets++;},reportValidity:()=>true,requestSubmit(){const e=evt();handlers.submit(e);if(!e.defaultPrevented)nativePosts++;}};
  const win={
    FormData:class {constructor(){return Object.entries(values);}},AbortController,
    fetch(url,opts){fetches.push({url,opts});return request ? request(url,opts) : Promise.resolve(response(200,{success:"true",message:"The form was submitted successfully."}));},
    matchMedia:()=>({matches:reduced}),sessionStorage:{setItem(k,v){if(noStorage)throw Error("disabled");storage[k]=v;}},
    location:{href:"https://example.com/portfolio/#contact",assign:url=>redirects.push(url)},
    setTimeout(fn,delay){timers.set(++id,{fn,delay});return id;},clearTimeout(key){timers.delete(key);},
    addEventListener(k,v){windowHandlers[k]=v;},removeEventListener(k){delete windowHandlers[k];}
  };
  const doc={body:{classList:{contains:c=>c==="light"}}};
  const dispose=initContactTransition(form,win,doc);
  return {classes,fields,button,status,label,transfer,verification,icon,values,storage,fetches,redirects,dispose,timers,
    get resets(){return resets;},get nativePosts(){return nativePosts;},
    submit(){const e=evt();const done=handlers.submit(e);return {e,done};},
    run(ms){for(const [key,timer] of [...timers])if(timer.delay===ms){timers.delete(key);timer.fn();}},
    back(){windowHandlers.pageshow({persisted:true});}
  };
}
const settle = async () => {for(let i=0;i<12;i++)await Promise.resolve();};

test("transfer animation waits for explicit server acceptance and submits just once",async()=>{
  const f=fixture();
  const {e,done}=f.submit();
  assert.equal(e.defaultPrevented,true);
  assert.ok(f.classes.contains("is-sending"));
  assert.equal(f.transfer.textContent,"Sending your message");
  assert.equal(f.fields.inert,true);
  assert.equal(f.button.disabled,true);
  assert.equal(f.fetches.length,1);
  assert.equal(f.fetches[0].url,"https://formsubmit.co/ajax/example@example.com");
  const payload=JSON.parse(f.fetches[0].opts.body);
  assert.equal(payload._subject,"Test");
  assert.equal(payload.message,"Keep me");
  assert.equal(payload._next,undefined);
  assert.notEqual(payload._captcha,"false");
  f.submit(); assert.equal(f.fetches.length,1);
  await settle();
  assert.equal(f.redirects.length,0);
  assert.equal(f.resets,0);
  f.run(SEND_ANIMATION_MS);await settle();
  assert.ok(f.classes.contains("is-success"));
  assert.ok(f.icon.classList.contains("fa-check"));
  assert.equal(f.resets,1);
  assert.equal(f.storage["mek-contact-theme"],"light");
  assert.equal(f.redirects.length,0);
  f.run(SUCCESS_ANIMATION_MS);await done;
  assert.deepEqual(f.redirects,["https://example.com/portfolio/contact-success.html"]);
  f.back();
  assert.equal(f.fields.inert,false);
  assert.equal(f.button.disabled,false);
  f.dispose();
});

test("HTTP 500 restores fields and never reports success",async()=>{
  const f=fixture({request:async()=>response(500,{success:"true"})});
  const {done}=f.submit();f.run(SEND_ANIMATION_MS);await done;
  assert.match(f.status.textContent,/HTTP 500/);
  assert.ok(f.status.classList.contains("is-error"));
  assert.equal(f.values.message,"Keep me");
  assert.equal(f.resets,0);assert.equal(f.redirects.length,0);
  assert.equal(f.button.disabled,false);
  assert.equal(f.label.textContent,"Try again");
  assert.equal(f.classes.contains("is-sending"),false);
  assert.equal(f.fetches.length,1);
});
test("HTTP 200 with string false and activation messages are not accepted",()=>{
  assert.equal(responseResult({ok:true,status:200},{success:"false"}).ok,false);
  assert.equal(responseResult({ok:true,status:200},{success:true,message:"This form needs Activation"}).ok,false);
  assert.equal(responseResult({ok:true,status:200},{success:true,message:"The form was submitted successfully."}).ok,true);
  assert.equal(responseResult({ok:true,status:200},null).ok,false);
});
test("timeout cancels the in-flight request; input stays and no automatic retry",async()=>{
  const f=fixture({request:()=>new Promise(()=>{})});
  const {done}=f.submit();f.run(SEND_ANIMATION_MS);f.run(REQUEST_TIMEOUT_MS);await done;
  assert.ok(f.fetches[0].opts.signal.aborted);
  assert.match(f.status.textContent,/too long/);
  assert.equal(f.resets,0);assert.equal(f.values.message,"Keep me");assert.equal(f.fetches.length,1);
  assert.equal(f.button.disabled,false);assert.equal(f.classes.contains("is-sending"),false);
});
test("network error keeps the form editable; reduced motion does not wait",async()=>{
  const f=fixture({reduced:true,request:async()=>{throw Error("offline");}});
  await f.submit().done;
  assert.match(f.status.textContent,/Could not confirm/);
  assert.equal(f.timers.size,0);assert.equal(f.resets,0);assert.equal(f.button.disabled,false);
});
test("reduced motion and blocked storage do not prevent accepted submission",async()=>{
  const f=fixture({reduced:true,noStorage:true});
  await f.submit().done;
  assert.equal(f.resets,1);
  assert.equal(f.redirects.length,1);
  assert.equal(f.timers.size,0);
});
test("a provider-requested verification is available only after explicit click",async()=>{
  const f=fixture({reduced:true,request:async()=>response(200,{success:"false",message:"Captcha required"})});
  await f.submit().done;
  assert.equal(f.verification.hidden,false);
  assert.equal(f.nativePosts,0);
  f.verification.handlers.click();
  assert.equal(f.nativePosts,1);
  assert.equal(f.fetches.length,1);
});
test("honeypot entries are not transmitted",async()=>{
  const f=fixture({reduced:true});f.values._honey="bot";
  await f.submit().done;assert.equal(f.fetches.length,0);assert.equal(f.resets,0);
});
