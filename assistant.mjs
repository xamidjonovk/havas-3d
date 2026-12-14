import {catalog,label,amount} from "./order.mjs";
import {Voice} from "./speech.mjs";
import {Shopper} from "./autopilot.mjs";

// Capture typing before the store registers its single-key shortcuts.
let captureKey;
window.addEventListener("keydown",e=>captureKey?.(e),true);

function install(app){
  const parse=catalog(app.products),voice=new Voice();
  // Migrate existing profiles once. The store's own switch still works afterwards.
  try{
    if(!localStorage.getItem("havas3d.quietMusic")){
      app.set("music",false);
      localStorage.setItem("havas3d.quietMusic","1");
    }
  }catch{app.set("music",false)}
  const mic=document.createElement("button");
  mic.className="rnd hv-mic";
  mic.title="Ovozli xarid (V)";
  mic.setAttribute("aria-label","Ovozli xarid");
  mic.innerHTML='<svg viewBox="0 0 24 24" width="25" height="25" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg><kbd>V</kbd>';
  const keys=document.createElement("button");
  keys.className="hv-type";
  keys.title="Xarid ro‘yxatini yozish";
  keys.setAttribute("aria-label",keys.title);
  keys.innerHTML='<svg width="20" height="18" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="2" width="22" height="16" rx="3"/><path d="M5 7h2m2 0h2m2 0h2m2 0h2M5 10h2m2 0h2m2 0h2m2 0h2M8 14h8"/></svg>';
  const group=document.createElement("div");
  group.className="hv-buttons";group.append(mic,keys);
  document.querySelector(".hud-btns").prepend(group);
  const box=document.createElement("section");
  box.id="havas-ai";box.hidden=true;
  box.setAttribute("aria-label","Xarid yordamchisi");
  box.innerHTML='<header><strong>Havas yordamchisi</strong><button id="sound" title="Ovozli javob"></button><button id="dismiss" aria-label="Yopish" title="Yopish">×</button></header>'+
    '<p id="status" role="status"></p><form><input autocomplete="off" maxlength="450" placeholder="Masalan, ikkita non va bir kilo olma" aria-label="Xarid ro‘yxati"><div id="preview"></div><p id="warning"></p><footer><button type="button" id="listen">Gapirish</button><button id="submit">Yig‘ishni boshlash</button></footer></form>'+
    '<div id="run"><progress></progress><div id="running"></div><footer><button id="cancel">Bekor qilish</button><button id="pause">Pauza</button></footer></div>'+
    '<div id="result"><div id="summary"></div><footer><button id="basket">Savat</button><button id="checkout">Kassani ochish</button></footer></div>';
  document.body.append(box);
  const $=selector=>box.querySelector(selector);
  const input=$("input"),status=$("#status"),warning=$("#warning");
  const options=document.createElement("div");
  options.className="hv-options";
  options.innerHTML='<label><input type="checkbox" id="manual"> O‘zim tugataman</label><meter min="0" max="1" value="0" aria-label="Mikrofon darajasi" hidden></meter>';
  input.after(options);
  const manual=$("#manual"),level=$("meter");
  try{manual.checked=localStorage.getItem("havas3d.manualFinish")==="1"}catch{}
  manual.onchange=()=>{
    try{localStorage.setItem("havas3d.manualFinish",manual.checked?"1":"0")}catch{}
    if(finish)listeningHint();
  };
  function listeningHint(){
    status.textContent=manual.checked?"Tinglayapman… 45 soniya ichida «Tugatish»ni bosing.":"Tinglayapman… Ro‘yxatni ayting.";
  }
  let controller,finish,timer,sound=true,stage="",command,spoken=false;
  const shopper=new Shopper(app,progress,complete);
  function mode(state){
    stage=state;box.dataset.mode=state;box.hidden=!state||!app.walking;
    $("form").hidden=state!=="edit";$("#run").hidden=state!=="run";$("#result").hidden=state!=="result";
    $("#dismiss").hidden=state==="run";
    mic.classList.toggle("recording",!!controller);
    document.body.classList.toggle("hv-busy",!!state);
  }
  function hush(){
    clearTimeout(timer);
    if(controller)app.audio.setVolume(app.settings.volume);
    controller?.abort();controller=null;finish=null;
    level.hidden=true;
    voice.silence();
  }
  function hide(){
    hush();mode("");input.blur();
  }
  function say(clip){
    if(!sound||!spoken)return;
    const unavailable=()=>{$("#sound").textContent="Ovoz xatosi"};
    try{voice.speak(clip,unavailable)}catch{unavailable()}
  }
  function summary(rows,el,completed=false){
    el.replaceChildren();
    for(const r of rows){
      const node=document.createElement("div");
      const name=document.createElement("span"),qty=document.createElement("b");
      name.textContent=label(r.p);qty.textContent=amount(r.p,completed?r.picked:r.count);
      node.append(name,qty);el.append(node);
    }
  }
  function refresh(){
    clearTimeout(timer);
    command=parse(input.value);
    summary(command.rows,$("#preview"));
    warning.textContent=command.issues.join(" · ");
    $("#submit").disabled=!!controller||!command.rows.length;
    $("#submit").textContent=command.issues.length?"Topilganlarini yig‘ish":"Yig‘ishni boshlash";
  }
  function start(){
    if(!app.walking||controller||shopper.active||!command?.rows.length)return;
    clearTimeout(timer);
    input.blur();mode("run");
    $("#pause").textContent="Pauza";
    say("start");
    shopper.start(command.rows);
  }
  function progress(s){
    const taken=s.rows.reduce((n,r)=>n+r.picked,0),total=s.rows.reduce((n,r)=>n+r.count,0);
    $("progress").max=total;$("progress").value=taken;
    status.textContent=s.row?label(s.row.p)+" · "+amount(s.row.p,s.row.count):"Kassaga ketyapmiz";
    $("#running").textContent=taken+" / "+total+" olindi"+(s.issues.length?" · "+s.issues.length+" ta muammo":"");
  }
  function complete(reason,arrived,rows,issues){
    mode("result");app._input.free();
    const picked=rows.filter(r=>r.picked);
    status.textContent=[reason,...issues].join(" · ");
    summary(picked,$("#summary"),true);
    $("#checkout").hidden=!arrived;
    $("#basket").textContent=app.cart.empty?"Yopish":"Savat · "+app.cart.totals.sum.toLocaleString("ru-RU")+" so‘m";
    say(arrived?(issues.length?"partial":"checkout"):"stop");
  }
  function edit(){
    if(!app.walking||shopper.active)return;
    app._input.free();app._input.release();hush();spoken=false;
    input.value="";input.readOnly=false;$("#listen").textContent="Gapirish";
    mode("edit");status.textContent="Mahsulot nomi va miqdorini ayting yoki yozing.";refresh();
  }
  async function listen(){
    if(!app.walking)return;
    if(shopper.active){pause();return}
    if(controller){if(finish)finish();else hide();return}
    edit();spoken=true;
    let recognized=false;
    const current=controller=new AbortController();
    input.readOnly=true;mode("edit");
    status.textContent="Mikrofon va o‘zbekcha nutq modeli tayyorlanyapti…";
    $("#listen").textContent="Bekor qilish";
    try{
      app.audio.setVolume(0);
      const text=await voice.listen({
        signal:current.signal,
        autoFinish:()=>!manual.checked,
        level:value=>{level.value=value},
        ready:stop=>{
          finish=stop;listeningHint();level.value=0;level.hidden=false;
          $("#listen").textContent="Tugatish";
        },
        partial:s=>{input.value=s;input.scrollLeft=input.scrollWidth},
        finishing:()=>{level.hidden=true;status.textContent="Ro‘yxatni tekshiryapman…";$("#listen").textContent="Bekor qilish";finish=null}
      });
      if(controller!==current)return;
      input.value=text;recognized=!!text;
      status.textContent=text?"Ro‘yxatni tekshiring.":"Nutq eshitilmadi. Yana ayting yoki yozing.";
    }catch(error){
      if(controller!==current)return;
      input.value="";
      status.textContent=error.name==="NotAllowedError"?"Mikrofonga ruxsat berilmadi. Ro‘yxatni yozishingiz mumkin.":
        error.name==="NotFoundError"?"Mikrofon topilmadi. Ro‘yxatni yozing.":"Mikrofon yoki nutq modeli ishlamadi. Yana urinib ko‘ring yoki yozing.";
    }finally{
      if(controller===current){
        app.audio.setVolume(app.settings.volume);
        level.hidden=true;
        controller=null;finish=null;input.readOnly=false;$("#listen").textContent="Gapirish";
        mode("edit");refresh();
        if(recognized&&command.rows.length&&!command.issues.length&&!current.signal.aborted){
          status.textContent="3 soniyadan so‘ng boshlayman. Tuzatish uchun matnni bosing.";
          timer=setTimeout(start,3000);
        }
      }
    }
  }
  function pause(){
    shopper.paused=!shopper.paused;
    $("#pause").textContent=shopper.paused?"Davom etish":"Pauza";
    if(shopper.paused)status.textContent="Yig‘ish vaqtincha to‘xtadi";
    else progress(shopper);
  }
  mic.onclick=listen;
  keys.onclick=()=>{if(shopper.active)return;edit();input.focus()};
  input.onfocus=input.oninput=()=>{if(!controller){refresh();status.textContent="Xarid ro‘yxati"}};
  $("form").onsubmit=e=>{e.preventDefault();start()};
  $("#dismiss").onclick=hide;
  $("#listen").onclick=listen;
  $("#pause").onclick=pause;
  $("#cancel").onclick=()=>shopper.stop("Yig‘ish bekor qilindi");
  $("#basket").onclick=()=>{hide();if(!app.cart.empty)app.open("basket")};
  $("#checkout").onclick=()=>{hide();app.open("checkout")};
  const toggle=()=>{$("#sound").textContent=sound?"Ovoz ✓":"Ovoz o‘chiq";if(!sound)voice.silence()};
  $("#sound").onclick=()=>{sound=!sound;toggle()};toggle();
  function sync(){
    if(!app.walking){
      if(stage==="edit")hide();
      if(shopper.active&&app.state!=="walk"&&app.state!=="paused")shopper.stop("Yig‘ish to‘xtadi");
    }
    mode(stage);
  }
  app.on("state",sync);app.on("panel",sync);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&stage==="edit")hide()});
  window.addEventListener("pagehide",hide);
  captureKey=e=>{
    if(!app.walking)return;
    if(e.code==="Escape"&&stage){
      e.preventDefault();e.stopImmediatePropagation();
      if(shopper.active)shopper.stop("Yig‘ish bekor qilindi");else hide();
      return;
    }
    if(e.target===input||(e.target===manual&&e.code==="Space")){e.stopImmediatePropagation();return}
    if(e.code==="KeyV"&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)listen();
    }
    if(shopper.active&&/^(Key[WASDTERQ]|Arrow|Space)/.test(e.code)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  };
}
window.addEventListener("DOMContentLoaded",()=>install(window.app),{once:true});
