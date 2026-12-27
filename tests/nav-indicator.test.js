const test = require("node:test");
const assert = require("node:assert/strict");
const { elasticFrames, activeIndex, initNavIndicator } = require("../nav-indicator.js");

test("horizontal travel stretches the light between its start and destination", () => {
  const frames = elasticFrames({x:0,y:0,width:72,height:34}, {x:350,y:0,width:90,height:34});
  assert.equal(frames[0].width, "72px");
  assert.equal(frames[2].width, "90px");
  assert.ok(parseFloat(frames[1].width) > 90);
  assert.equal(frames[2].transform, "translate3d(350px,0px,0)");
});

test("vertical mobile travel keeps the indicator width stable", () => {
  const frames = elasticFrames({x:16,y:16,width:320,height:38}, {x:16,y:192,width:320,height:38});
  assert.equal(frames[1].width, "320px");
  assert.equal(frames[2].transform, "translate3d(16px,192px,0)");
});

test("current section follows the scrolling threshold and document end", () => {
  assert.equal(activeIndex([400,800,1500], 120, false), 0);
  assert.equal(activeIndex([-700,100,400], 120, false), 1);
  assert.equal(activeIndex([-700,-100,400], 120, true), 2);
  assert.equal(activeIndex([], 120, false), -1);
});

function fixture(reduced = false) {
  let scroll = 0, animationCount = 0, rafCallback, navHandler;
  const windowHandlers = {};
  const entries = ["home","about","projects"].map((id,i) => {
    const attrs = {};
    const classes = new Set();
    const width = 60+i*10;
    return {
      id,
      link:{hash:"#"+id, attrs, classes,
        getBoundingClientRect:() => ({left:i*100,top:0,width,height:34}),
        classList:{toggle:(name, yes)=>yes?classes.add(name):classes.delete(name)},
        setAttribute:(name,value)=>{attrs[name]=value;},
        removeAttribute:name=>{delete attrs[name];}
      },
      section:{getBoundingClientRect:()=>({top:i*600-scroll})}
    };
  });
  const indicator = {
    style:{},
    getBoundingClientRect:()=>({left:0,top:0,width:60,height:34}),
    animate:()=>{animationCount++;return {cancel(){}};}
  };
  const nav = {
    clientLeft:0, clientTop:0,
    getBoundingClientRect:()=>({left:0,top:0}),
    querySelector:()=>indicator,querySelectorAll:()=>entries.map(e=>e.link),
    classList:{add(){}},
    addEventListener:(type,fn)=>{navHandler=fn;},
    removeEventListener(){}
  };
  const doc = {getElementById:id=>id==="site-header"?{getBoundingClientRect:()=>({height:78})}:entries.find(e=>e.id===id)?.section,documentElement:{scrollHeight:2400}};
  const win = {
    matchMedia:()=>({matches:reduced}),
    location:{hash:""},innerHeight:600,get scrollY(){return scroll;},
    setTimeout:()=>1,clearTimeout(){},addEventListener:(name,fn)=>{windowHandlers[name]=fn;},removeEventListener(){},
    requestAnimationFrame:fn=>{rafCallback=fn;return 1;},cancelAnimationFrame(){}
  };
  const disconnect = initNavIndicator(nav,doc,win);
  return {
    entries,indicator,disconnect,
    get animationCount(){return animationCount;},
    click:i=>navHandler({button:0,target:{closest:()=>entries[i].link}}),
    scrollTo:y=>{scroll=y;windowHandlers.scroll();rafCallback();}
  };
}

test("clicked destination lights up immediately and remains selected during smooth scroll", () => {
  const f=fixture();
  assert.equal(f.entries[0].link.attrs["aria-current"],"location");
  f.click(2);
  assert.equal(f.entries[2].link.attrs["aria-current"],"location");
  assert.equal(f.animationCount,1);
  f.scrollTo(600);
  assert.equal(f.entries[2].link.attrs["aria-current"],"location");
  f.scrollTo(1200);
  assert.equal(f.entries[2].link.attrs["aria-current"],"location");
  f.scrollTo(600);
  assert.equal(f.entries[1].link.attrs["aria-current"],"location");
  assert.equal(f.entries[2].link.attrs["aria-current"],undefined);
  assert.equal(f.animationCount,2);
  f.disconnect();
});

test("reduced motion switches selection without starting an animation", () => {
  const f=fixture(true);
  f.click(1);
  assert.equal(f.entries[1].link.attrs["aria-current"],"location");
  assert.equal(f.animationCount,0);
  f.disconnect();
});
