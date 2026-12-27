const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const source = fs.readFileSync(path.join(__dirname,"..","backend","Code.gs"),"utf8");
function fixture({quota=100}={}) {
  const properties = {}, sent = [];
  let now = 1700000000000, remaining = quota, failSend = false;
  const env = {
    Date: {now:()=>now}, PropertiesService:{getScriptProperties:()=>({
      getProperty:k=>properties[k]??null,setProperty:(k,v)=>{properties[k]=v;},deleteProperty:k=>delete properties[k],getProperties:()=>({...properties})
    })},
    Utilities:{getUuid:()=>crypto.randomUUID(),
      computeHmacSha256Signature:(val,key)=>Array.from(crypto.createHmac("sha256",key).update(val).digest()),
      base64EncodeWebSafe:b=>Buffer.from(b).toString("base64url")
    },
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    MailApp:{getRemainingDailyQuota:()=>remaining,sendEmail(m){if(failSend)throw Error("mail down"); sent.push(m);remaining--;}},
    ContentService:{MimeType:{JSON:"json"},createTextOutput:text=>({text,setMimeType(){return this;}})}
  };
  vm.createContext(env);vm.runInContext(source,env);
  env.initializeContactBackend();
  function post(data){return JSON.parse(env.doPost({parameter:{payload:JSON.stringify(data)}}).text);}
  function request(email="visitor@example.com"){return post({action:"request_code",email,honey:""});}
  function otp(){return sent.at(-1)?.body.match(/code is: (\d{6})/)?.[1];}
  function submit(challenge,code,email="visitor@example.com",extra={}){return post({action:"verify_and_send",email,challenge,code,name:"Visitor",subject:"Test",message:"Hello",...extra});}
  return {properties,sent,env,post,request,otp,submit,advance(ms){now+=ms;},fail(){failSend=true;}};
}
test("only verified mailbox holder can send, code is not persisted, replay blocked",()=>{
  const f=fixture(); const r=f.request();
  assert.equal(r.ok,true);const code=f.otp();
  assert.match(code,/^\d{6}$/);
  assert.equal(JSON.stringify(f.properties).includes('"code":'),false);
  assert.ok(!JSON.stringify(r).includes(code));
  const result=f.submit(r.challenge,code);
  assert.equal(result.sent,true);assert.equal(f.sent.length,2);
  assert.equal(f.sent[1].to,"mek.khondakar@gmail.com");
  assert.equal(f.sent[1].replyTo,"visitor@example.com");
  assert.match(f.sent[1].subject,/^\[Verified portfolio\]/);
  assert.equal(f.submit(r.challenge,code).ok,false);assert.equal(f.sent.length,2);
});
test("wrong email, tampered challenge and wrong code do not send owner email",()=>{
  const f=fixture(),r=f.request(),code=f.otp();
  assert.equal(f.submit(r.challenge,code,"other@example.com").ok,false);
  assert.equal(f.submit(crypto.randomUUID(),code).ok,false);
  assert.equal(f.submit(r.challenge,code==="000000"?"111111":"000000").code,"invalid_code");
  assert.equal(f.sent.length,1);
});
test("five guesses consume OTP; correct OTP no longer accepted",()=>{
  const f=fixture(),r=f.request(),code=f.otp(),wrong=code==="000000"?"111111":"000000";
  for(let i=0;i<5;i++)assert.equal(f.submit(r.challenge,wrong).ok,false);
  assert.equal(f.submit(r.challenge,code).ok,false);assert.equal(f.sent.length,1);
});
test("OTP expires after ten minutes, resend invalidates previous challenge",()=>{
  const f=fixture(),r=f.request(),code=f.otp();
  assert.equal(f.request().code,"cooldown");
  f.advance(61000);const again=f.request();const next=f.otp();
  assert.equal(f.submit(r.challenge,code).ok,false);
  f.advance(600001);assert.equal(f.submit(again.challenge,next).code,"expired");
});
test("rate limits cap malicious OTP requests per address and globally",()=>{
  const f=fixture();
  for(let i=0;i<3;i++){assert.equal(f.request().ok,true);f.advance(61000);}
  assert.equal(f.request().code,"email_limit");
  for(let i=0;i<37;i++)assert.equal(f.request("visitor"+i+"@example.com").ok,true);
  assert.equal(f.request("other@example.com").code,"daily_limit");assert.equal(f.sent.length,40);
});
test("invalid email, honeypot and malformed payload cannot send OTP",()=>{
  const f=fixture();
  assert.equal(f.request("victim@example.com,other@example.com").code,"invalid_email");
  assert.equal(f.post({action:"request_code",email:"visitor@example.com",honey:"bot"}).code,"invalid_request");
  assert.equal(f.post({action:"request_code",email:"visitor@example.com\nBcc:other@example.com"}).code,"invalid_email");
  assert.equal(f.sent.length,0);
});
test("quota reserve protects ability to send final contact",()=>{
  const f=fixture({quota:1});
  assert.equal(f.request().code,"daily_limit");assert.equal(f.sent.length,0);
});
test("mail failure never reports success or allows duplicate final delivery",()=>{
  const f=fixture(),r=f.request(),code=f.otp();
  f.fail();assert.equal(f.submit(r.challenge,code).code,"message_delivery_unknown");
  assert.equal(f.submit(r.challenge,code).ok,false);assert.equal(f.sent.length,1);
});
