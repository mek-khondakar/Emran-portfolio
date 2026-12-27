const test = require("node:test");
const assert = require("node:assert/strict");
const {initContactTransition,validEndpoint,api,REQUEST_TIMEOUT_MS}=require("../contact-transition");
const endpoint="https://script.google.com/macros/s/TEST-123/exec";
const challenge="12345678-1234-1234-1234-123456789abc";
function classList(){const s=new Set();return{add:(...xs)=>xs.forEach(x=>s.add(x)),remove:(...xs)=>xs.forEach(x=>s.delete(x)),contains:x=>s.has(x),toggle:(x,b)=>{b?s.add(x):s.delete(x)}}}
function fixture({configured=true,submitResult={ok:true,sent:true},requestResult={ok:true,challenge,retryAfter:60}}={}){
  const sends=[],fetches=[],timers=new Map(),intervals=new Map(),handlers={},windowHandlers={};let id=0,resets=0;
  const node=(value="")=>({value,disabled:false,hidden:true,required:false,textContent:"",classList:classList(),handlers:{},focus(){},reportValidity(){return true;},setAttribute(){},removeAttribute(){},addEventListener(k,v){this.handlers[k]=v;},removeEventListener(k){delete this.handlers[k]}});
  const email=node("visitor@example.com"),otp=node(""),request=node(),send=node(),status=node(),fields=node(),otpStatus=node(),row=node(),icon=node(),label=node(),transfer=node(),honey=node();
  const nodes={".contact-status":status,".contact-fields":fields,'button[type="submit"]':send,".contact-button-label":label,'[name="email"]':email,".otp-code-row":row,'[name="otp"]':otp,".otp-request":request,".otp-status":otpStatus,".transfer-label":transfer,".transfer-symbol i":icon,'[name="_honey"]':honey};
  const form={classList:classList(),querySelector:s=>nodes[s],reset(){resets++},addEventListener(k,v){handlers[k]=v},removeEventListener(k){delete handlers[k]}};
  const win={MEK_CONTACT_API:configured?endpoint:"",AbortController,FormData:class{constructor(){return Object.entries({email:email.value,otp:otp.value,name:"Visitor",_subject:"Hi",message:"Keep text",_honey:""})}},
    fetch:async(url,opts)=>{const body=JSON.parse(opts.body.get("payload"));fetches.push({url,body});return {ok:true,json:async()=>body.action==="request_code"?requestResult:submitResult};},
    setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},clearTimeout(i){timers.delete(i)},setInterval(fn){intervals.set(++id,fn);return id},clearInterval(i){intervals.delete(i)},
    addEventListener(k,v){windowHandlers[k]=v},removeEventListener(k){delete windowHandlers[k]},matchMedia:()=>({matches:true}),location:{href:"https://example.com/portfolio/#contact",assign:x=>sends.push(x)},
    sessionStorage:{setItem(){}}
  };
  const dispose=initContactTransition(form,win,{body:{classList:{contains:()=>false}}});
  return{form,email,otp,request,send,status,otpStatus,row,icon,fetches,sends,fields,dispose,get resets(){return resets;},
    async requestCode(){await request.handlers.click()},async submit(){await handlers.submit({preventDefault(){}})},changeEmail(value){email.value=value;email.handlers.input()}};
}
test("only a public Google Apps Script deployment endpoint is accepted",()=>{
  assert.ok(validEndpoint(endpoint));assert.ok(!validEndpoint("https://script.google.com.evil.example/macros/s/abc/exec"));assert.ok(!validEndpoint("https://script.google.com/macros/s/abc/dev"));assert.ok(!validEndpoint(""));
});
test("unconfigured service fails closed, no FormSubmit fallback",async()=>{
  const f=fixture({configured:false});assert.equal(f.send.disabled,true);assert.equal(f.request.disabled,true);await f.submit();assert.equal(f.fetches.length,0);f.dispose();
});
test("no challenge means no submission; request and verify send through backend",async()=>{
  const f=fixture();await f.submit();assert.equal(f.fetches.length,0);assert.match(f.status.textContent,/Request an email/);
  await f.requestCode();assert.equal(f.row.hidden,false);assert.equal(f.otp.required,true);
  assert.equal(f.fetches[0].body.action,"request_code");f.otp.value="123456";await f.submit();
  assert.equal(f.fetches[1].body.action,"verify_and_send");assert.equal(f.fetches[1].body.challenge,challenge);assert.equal(f.fetches[1].body.code,"123456");
  assert.ok(f.form.classList.contains("is-success"));assert.ok(f.icon.classList.contains("fa-check"));assert.equal(f.resets,1);assert.deepEqual(f.sends,["https://example.com/portfolio/contact-success.html"]);f.dispose();
});
test("changing email invalidates prior code in the UI",async()=>{
  const f=fixture();await f.requestCode();f.otp.value="123456";f.changeEmail("other@example.com");assert.equal(f.row.hidden,true);assert.equal(f.otp.value,"");await f.submit();assert.equal(f.fetches.length,1);f.dispose();
});
test("wrong code restores the form, including message fields; no false success",async()=>{
  const f=fixture({submitResult:{ok:false,code:"invalid_code"}});await f.requestCode();f.otp.value="123456";await f.submit();
  assert.equal(f.sends.length,0);assert.equal(f.resets,0);assert.equal(f.fields.inert,false);assert.equal(f.otp.value,"");assert.match(f.status.textContent,/incorrect/);assert.equal(f.form.classList.contains("is-sending"),false);f.dispose();
});
test("backend must explicitly confirm sent; successful OTP alone is not enough",async()=>{
  const f=fixture({submitResult:{ok:true}});await f.requestCode();f.otp.value="123456";await f.submit();
  assert.equal(f.sends.length,0);assert.equal(f.resets,0);f.dispose();
});
test("network timeout cancels request and returns an error",async()=>{
  let timeout, aborted=false;
  const win={AbortController,fetch:(url,opt)=>{opt.signal.addEventListener("abort",()=>aborted=true);return new Promise(()=>{})},setTimeout:(fn,ms)=>{assert.equal(ms,REQUEST_TIMEOUT_MS);timeout=fn;return 1},clearTimeout(){}};
  const p=api(win,endpoint,{action:"request_code",email:"visitor@example.com"});timeout();assert.equal((await p).code,"network");assert.ok(aborted);
});
