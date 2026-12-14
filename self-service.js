// Compiled into the shared catalogue and scene worker by rebrand.py.
function havasProducts(original) {
  // Remove discontinued stock before allocating indices, textures and search entries.
  const products=original.filter(p=>p.brand!=="365 kun");
  const staple=(title,subtitle,weight,flour=false)=>p=>{
    const h=p.H, green="#00773f", ink="#073b2b", accent=flour?"#f3bd45":"#ffdf26";
    p.fill(p.grad(["#e6e7db","#fffef6","#f6f6ed"],"d"));
    p.rect(-1,0,102,h*.095,green);
    p.rect(-1,h*.095,102,2,accent);
    p.rect(-1,h*.91,102,h*.1,green);
    p.rect(-1,h*.89,102,2,accent);
    p.rect(30,h*.15,40,h*.27,green,{r:3,stroke:accent,lw:1.5});
    p.text("H",50,h*.297,{size:22,weight:900,color:accent,maxW:30});
    p.text("HAVAS",50,h*.376,{size:7.5,weight:900,color:"#ffffff",maxW:34});
    p.text(title,50,h*.535,{size:14,weight:900,color:ink,maxW:78});
    p.text(subtitle,50,h*.61,{size:7,weight:600,color:green,maxW:82});
    p.rect(27,h*.65,46,h*.115,accent,{r:2});
    p.text(weight,50,h*.735,{size:10,weight:800,color:ink});
    p.lines(14,h*.8,35,3);p.barcode(59,h*.795,26,h*.075);p.sheen(.07);
  };
  // Demo packs keep common grocery requests available, with their own IDs and artwork.
  for(const kg of [1,2]){
    const size=kg+" kg";
    products.push(j("flour","havas-sugar-"+kg,"Havas",A("Oq shakar","Сахар белый","White sugar"),
      size,kg===1?11898:20790,"pillow",kg===1?[.13,.19,.075]:[.165,.24,.095],
      staple("OQ SHAKAR","САХАР БЕЛЫЙ",size)));
  }
  products.push(
    j("flour","havas-flour","Havas",A("Bugʻdoy uni, oliy nav","Мука пшеничная, высший сорт","Wheat flour, top grade"),
      "1 kg",5995,"sack",[.105,.175,.07],staple("BUG‘DOY UNI","OLIY NAV","1 kg",true)),
    j("bread","havas-loaf","Havas",A("Buxanka non","Хлеб формовой","Tin loaf"),"600 g",4490,
      "loaf",[.21,.11,.11],Ei("#fff2c5","Хлеб","Buxanka non","600 g",(p,h)=>Si(p,-6,0,112,h,"#bf7c38",5))),
    j("meat","havas-mince","Havas",A("Mol goʻshti qiymasi","Фарш говяжий","Beef mince"),"400 g",38990,
      "tray",[.19,.045,.145],io(uo("#cf4a48"),{label:bo("QIYMA","Фарш говяжий","400 g","#087241")}))
  );
  return products;
}

function havasSelfService(){
  // Use the existing refrigerated wall units, shelf lighting, bread bins and price rails.
  // Explicit SKU lists also allow packaged portions of the weighed cheeses.
  function cold(id,rect,side,...bays){
    Jb(id,"multideck",rect,side,{h:2.1,stock:bays.map(sku=>({sku}))});
  }
  const salads=["salad-olivye","salad-shuba","salad-caesar","salad-vinegret"];
  const vegetables=["salad-carrot","salad-funchoza","salad-achichuk"];
  const meals=["grill-chicken","grill-wings","chicken-cutlets","palov-portion"];
  const cheese=["gouda-weighed","gollandskiy-weighed","rossiyskiy-weighed","maasdam-weighed"];
  const milk=["tilziter-weighed","marble-weighed","parmezan-weighed","smoked-weighed"];
  const soft=["mozzarella-weighed","suluguni-weighed","chechil-weighed","brinza-weighed"];
  cold("packedSalads",[19.33,22.24,20.31,25.99],"W",salads,vegetables,meals);
  cold("packedCheese",[19.33,26,20.31,29.76],"W",cheese,milk,soft);
  Jb("pastry","pastryShelf",[19.48,29.8,20.31,31.2],"W",{stock:["pastry"]});

  Jb("flatbreads","pastryShelf",[.14,48.74,2.96,49.6],"S",{stock:["non"]});
  Jb("bakedGoods","pastryShelf",[2.98,48.74,4.66,49.6],"S",{stock:["pastry"]});
  const poultry=["chicken-whole","chicken-fillet"];
  const prepared=["shashlik-marinated","lula-kabob","wings-marinated"];
  const beef=["beef-lahm","beef-ribs","beef-liver","havas-mince"];
  const fish=["salmon-fillet","trout-fresh","carp-fresh","pangasius-fillet"];
  cold("packedMeals",[4.7,48.66,7.18,49.64],"S",meals,vegetables);
  cold("packedPoultry",[7.2,48.66,10.08,49.64],"S",prepared,poultry);
  // Leave a clear opening for the rear exit at x=10.9.
  cold("packedMeat",[11.72,48.66,16.75,49.64],"S",beef,["lamb-leg","beef-lahm"],prepared,poultry);
  cold("packedFish",[16.77,48.66,20.35,49.64],"S",fish,["santa-mackerel","vici-crab","polar-shrimp"],fish);
}
