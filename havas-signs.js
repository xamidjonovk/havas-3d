// Embedded in both the store and its texture workers by rebrand.py.
// All measurements are in the native sign painter's millimetres.
function havasSigns(atlas) {
  const green="#007b3c", dark="#00562e", yellow="#ffdf24", ink="#172721", white="#fffef7";
  const rect=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  function field(ctx,w,h,base=green,edge=dark){
    const g=ctx.createLinearGradient(0,0,w*.35,h);
    g.addColorStop(0,base);g.addColorStop(1,edge);
    rect(ctx,-1,-1,w+2,h+2,g);
  }
  function line(ctx,s,x,y,size,width,color=ink,weight=800,align="center"){
    Y(ctx,s,x,y,{size,max:width,weight,align,italic:false,color,font:"Montserrat",squeeze:1});
  }
  function stripe(ctx,w,h){
    [yellow,"#ed7d37",green].forEach((c,i)=>rect(ctx,w*i/3,h-h*.022,w/3+.5,h*.024,c));
  }
  function set(name,draw,px){
    const orig=atlas[name];
    atlas[name]={...orig,draw,px:px||orig.px};
  }
  function banner(ctx,w,h,title,sub){
    field(ctx,w,h);
    const badge=Math.min(w*.23,h*.68);
    paintHavas(ctx,w*.165,h*.48,badge);
    line(ctx,title,w*.32,h*.47,h*.26,w*.63,white,800,"left");
    line(ctx,sub,w*.32,h*.71,h*.135,w*.62,yellow,700,"left");
    stripe(ctx,w,h);
  }
  function upright(ctx,w,h,words){
    field(ctx,w,h);
    paintHavas(ctx,w*.5,h*.205,Math.min(w*.61,h*.29));
    words.forEach((s,i)=>line(ctx,s,w*.5,h*(.44+i*.112),Math.min(w*.23,h*.09),w*.88,i===1?yellow:white));
    line(ctx,"#xalqxizmatida",w*.5,h*.925,w*.088,w*.9,white,600);
    stripe(ctx,w,h);
  }
  set("pole",(c,w,h,{number,open})=>{
    field(c,w,h);
    paintHavas(c,w/2,134,196);
    line(c,"KASSA",w/2,327,60,w*.86,white);
    line(c,String(number||""),w/2,553,260,w*.83,yellow);
    rect(c,0,609,w,191,yellow);
    line(c,open?"OCHIQ":"YOPIQ",w/2,688,52,w*.88,dark);
    line(c,open?"ОТКРЫТО":"ЗАКРЫТО",w/2,741,30,w*.88,ink,600);
  },820);
  set("loyalty",(c,w,h)=>{
    field(c,w,h);
    paintHavas(c,54,63,87);
    line(c,"HAVAS",107,62,48,229,white,800,"left");
    line(c,"#xalqxizmatida",109,88,20,225,yellow,600,"left");
    rect(c,0,124,w,186,yellow);
    line(c,"Xaridingiz uchun",w/2,181,29,w*.91);
    line(c,"rahmat!",w/2,230,45,w*.9,dark);
    line(c,"Спасибо за покупку!",w/2,275,19,w*.9,ink,600);
    stripe(c,w,h);
  },1120);
  const screen=atlas.posscreen.draw;
  set("posscreen",(c,w,h,opts)=>{
    if(opts.kind!=="tablet")return screen(c,w,h,opts);
    field(c,w,h);
    paintHavas(c,w*.18,h*.34,h*.46);
    line(c,"HAVAS",w*.35,h*.37,h*.21,w*.59,white,800,"left");
    line(c,"DISKAUNTER",w*.35,h*.52,h*.09,w*.59,yellow,700,"left");
    rect(c,0,h*.68,w,h*.32,yellow);
    line(c,"Har kuni arzon narxlar",w/2,h*.88,h*.12,w*.93,dark);
  });
  set("beltbar",(c,w,h)=>{
    field(c,w,h);
    paintHavas(c,23,22,36);
    line(c,"HAVAS",46,30,22,94,white,800,"left");
    line(c,"Keyingi xaridor",w-13,29,18,178,yellow,600,"right");
  },1400);
  set("trolleyHandle",(c,w,h)=>{
    field(c,w,h,"#ffffff","#eaece6");
    for(const x of [w*.25,w*.75])line(c,"HAVAS",x,h*.765,h*.73,w*.4,green);
  });
  set("tv",(c,w,h)=>banner(c,w,h,"HAVAS","Har kuni arzon narxlar"));
  set("promoBoxSide",(c,w,h)=>banner(c,w,h,"HAVAS","Hafta takliflari"));
  set("kitkatHead",(c,w,h)=>banner(c,w,h,"Shirinliklar","HAVAS"));
  set("kitkatLip",(c,w,h)=>{
    field(c,w,h);
    line(c,"HAVAS",w/2,h*.72,h*.62,w*.82,white);
  });
  set("kitkatClip",(c,w,h)=>{
    field(c,w,h);
    paintHavas(c,w/2,w*.67,w*.76);
    c.save();c.translate(w*.68,h*.92);c.rotate(-Math.PI/2);
    line(c,"Shirinliklar",0,0,w*.61,h*.65,yellow,800,"left");
    c.restore();
  });
  set("kitkatDisc",(c,w,h)=>{
    field(c,w,h);
    paintHavas(c,w*.5,h*.5,h*.74);
  });
  set("coldboard",(c,w,h,{items})=>{
    field(c,w,h);
    line(c,"HAVAS",w/2,46,38,w*.8,white);
    const step=(w-14)/items.length;
    items.forEach(({name,ru,size,price},i)=>{
      const x=7+step*(i+.5);
      rect(c,x-step/2+2,62,step-4,h-71,yellow);
      line(c,name,x,95,18,step-12);
      line(c,ru,x,114,13,step-12,ink,500);
      line(c,size||"",x,139,16,step-12,ink,600);
      line(c,d3(price),x,201,50,step-15);
      line(c,"SO‘M",x,226,14,step-12);
    });
  });
  set("raffle",(c,w,h,{lang})=>banner(c,w,h,lang==="ru"?"Низкие цены":"Arzon narxlar",lang==="ru"?"Каждый день в HAVAS":"Har kuni HAVASda"));
  set("superboard",(c,w,h)=>banner(c,w,h,"Hafta narxlari","HAVAS  •  #xalqxizmatida"));
  set("salehang",(c,w,h)=>banner(c,w,h,"Chegirmalar","Скидки"));
  set("flag",(c,w,h)=>upright(c,w,h,["Har kuni","arzon","narxlar"]));
  set("javobblade",(c,w,h)=>upright(c,w,h,["HAVAS","Har kuni","tejamkor","xarid"]));
  set("saleblade",(c,w,h)=>upright(c,w,h,["HAVAS","Chegirma","Скидки"]));
  set("superblade",(c,w,h)=>upright(c,w,h,["Hafta","narxlari","HAVAS"]));
  set("superstrip",(c,w,h,{lang})=>upright(c,w,h,lang==="ru"?["Цены","недели","HAVAS"]:["Hafta","narxlari","HAVAS"]));
  set("bananas",(c,w,h)=>upright(c,w,h,["Banan","Бананы","HAVAS"]));
  const house=atlas.house.draw;
  set("house",(c,w,h,o)=>o.part==="prices"?house(c,w,h,o):upright(c,w,h,["Uy uchun","mahsulotlar","HAVAS"]));
  set("poster",(c,w,h,{name,pic,pic2})=>{
    field(c,w,h,"#fffef8","#f4f1df");
    rect(c,0,0,w,138,green);
    paintHavas(c,62,68,104);
    line(c,"HAVAS",127,91,69,w-155,white,800,"left");
    e6(c,w/2,h*.48,w*.72,pic,pic2);
    rect(c,0,h*.76,w,h*.24,yellow);
    k3(c,name||"Har kuni arzon narxlar",w/2,h*.87,{size:34,max:w*.91,align:"center",weight:700,italic:false,mid:true,lines:3,lead:1.12,color:ink});
    stripe(c,w,h);
  },680);
  set("sheet",(c,w,h,{price,old,unit,name,ru,kind})=>{
    const sale=old>price||kind==="chegirma";
    field(c,w,h,sale?"#ffb55d":"#ffea53",sale?"#ff9239":yellow);
    rect(c,0,0,w,63,green);
    line(c,sale?"CHEGIRMA":"HAVAS",w/2,47,42,w*.91,white);
    line(c,name||"",w/2,112,29,w*.91);
    line(c,ru||"",w/2,146,22,w*.89,ink,500);
    if(old>price)U3(c,w*.64,h*.49,old,30,ink);
    line(c,d3(price),w/2,h*.8,124,w*.92);
    line(c,unit==="kg"?"SO‘M / KG":"SO‘M",w/2,h*.93,26,w*.8,ink,600);
  },720);
  for(const name of ["railPlain","railOwn","railArzon"]){
    set(name,(c,w,h)=>{
      field(c,w,h,"#0d964e","#006234");
      for(const [y,clr] of [[0,"#d5ded7"],[.055,"#ffffff6b"],[.86,"#003c2480"],[.95,"#aaaead"]])
        rect(c,0,h*y,w,h*.055,clr);
      if(name!=="railPlain")for(const x of [.2,.7])line(c,"HAVAS",w*x,h*.69,h*.52,w*.27,white);
    });
  }
  const fresh=atlas.freshBags.draw;
  set("freshBags",(c,w,h,o)=>{
    fresh(c,w,h,{...o,plain:true});
    if(!o.plain){c.save();c.globalAlpha=.83;paintHavas(c,w*.5,h*.51,172);c.restore()}
  });
  set("talker",(c,w,h,o)=>{
    field(c,w,h);
    if(o.kind==="new")line(c,"YANGI",w/2,h*.58,26,w*.92,yellow);
    else paintHavas(c,w/2,h*.5,h*.8);
  });
  // The price list is prepared from the same SKUs as the real shelf stock.
  atlas.havasRail={
    size:[3.8,.39],px:350,
    draw(c,w,h,{offers}){
      field(c,w,h,"#e6ebe8","#bbc3bf");
      rect(c,9,10,w-18,h-20,green);
      rect(c,10,10,w-20,6,"#004721");
      rect(c,10,h-16,w-20,5,"#90b89d");
      for(const x of [24,w-24])for(const y of [25,h-25])T3(c,x,y,5,5,0,"#a1bbb0");
      paintHavas(c,256,h*.5,287);
      const dx=(w-500)/offers.length;
      offers.forEach(([name,unit,price,sale],i)=>{
        const x=500+(i+.5)*dx;
        rect(c,x-137,19,284,h-34,"#004b2b");
        rect(c,x-142,16,284,h-34,sale?"#ff9b40":"#ffe331");
        if(sale)rect(c,x-128,28,256,49,ink);
        line(c,sale?"CHEGIRMA":"HAVAS",x,66,34,230,sale?white:dark);
        line(c,name,x,127,38,265);
        line(c,unit,x,173,31,256,ink,600);
        line(c,d3(price),x,282,94,262);
        line(c,"SO‘M",x,338,28,265,ink,600);
      });
    }
  };
  return atlas;
}
