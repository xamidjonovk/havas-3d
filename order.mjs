// Canonical variants for short spoken requests. Longer names come from the catalogue.
const preferred = {
  "banana-ecuador":"banan|banon", "apple-fuji":"olma|fudzi olma", "apple-semerenko":"yashil olma",
  "apple-gala":"qizil olma", "pear-asian":"nok", "grapes-black":"uzum", "potato-washed":"kartoshka",
  "onion-yellow":"piyoz", tomato:"pomidor|pamidor", cucumber:"bodring|badring", carrot:"sabzi",
  "sherin-doktor":"kolbasa|kalbasa|doktor kolbasa|doktor kolbasasi",
  "non-obi":"non|obi non|tandir non", "non-patir":"patir", "havas-loaf":"buxanka|buxanka non",
  "lactel-25":"sut|laktel|laktel sut|oddiy sut", "lactel-32":"yogli sut", "musaffo-milk":"musaffo sut",
  "eggs-10":"tuxum|tovuq tuxumi|tuhum", "musaffo-kefir":"kefir", "kamilka-ayran":"ayron",
  "brest-gollandskiy":"pishloq", "president-82":"sariyog|sariq yog", "havas-sugar-1":"shakar|oq shakar",
  "havas-flour":"un|bugdoy uni", "extra-salt":"tuz|osh tuzi", "rice-alanga":"guruch|alanga|alanga guruch",
  "iz-rice-lazer":"lazer guruch|lazer", "iz-rice-devzira":"devzira", "pasta-burama":"makaron",
  "oleina-1":"yog|osimlik yogi|kungaboqar yogi|moy", "beef-lahm":"gosht|mol goshti|mol gosht|lahm gosht",
  "lamb-leg":"qoy goshti", "chicken-whole":"tovuq|tovuq goshti", "havas-mince":"qiyma", "carp-fresh":"baliq",
  "sherin-sutli":"sosiska", "flecha-zira":"kok choy|choy", "bayce-black":"qora choy", "jockey-classic":"kofe|qahva",
  "coca-cola-15":"kola|koka kola|koka|coca cola|kokakola|cola", "coca-cola-zero-1":"kola zero|shakarsiz kola",
  "pepsi-15":"pepsi|pepsi kola", "fanta-orange-15":"fanta", "sprite-15":"sprayt|sprait|sprite",
  "hydrolife-15":"suv|gazsiz suv|ichimlik suvi|oddiy suv", "bonaqua-gas-1":"gazli suv|gazlangan suv",
  "gardi-orange":"sharbat|sok|apelsin sharbati", "kitkat-4":"shokolad|kit kat|kitkat", snickers:"snikers|snickers"
};
const numbers={bir:1,bitta:1,bita:1,birorta:1,ikki:2,ikita:2,uch:3,tort:4,tortta:4,besh:5,olti:6,yetti:7,sakkiz:8,toqqiz:9,on:10,yigirma:20,ottiz:30,yuz:100,ming:1000,yarim:.5};
const units={kg:"kg",kilogramm:"kg",kilogram:"kg",kilo:"kg",kila:"kg",gramm:"g",gram:"g",gr:"g",g:"g",litr:"l",l:"l",litir:"l",ml:"ml",dona:"pc",ta:"pc",quti:"pack",pachka:"pack",paket:"pack",shisha:"pack",bog:"pack"};
const ignore=new Set("va ham yana bilan keyin undan song menga men kerak iltimos savatga savatimga aravachaga sol solib solgin soling ol olib oling olgin bering ber bergin berasizmi qoy qoying bor keling kel kelgin uchun xarid qil qilib sotib kassa kassaga boramiz borib donadan tadan xohlayman shu mana shularni olish qosh qoshib qoshing qoshgin yig yigib yiging kerakli kerak edi".split(" "));
for(const w of "salom assalomu alaykum havas yordamchi marhamat endi yana hamda hammasini shuningdek kelib keltir keltirib keltiring keltirgin kelish kelasanmi kelasizmi bersangiz bervor olvol olaver olavering olibkel olibber qoygin yubor yuboring qoyib qoyasizmi xaridlar royxati royxatim boladi bolsin rahmat tamom".split(" "))ignore.add(w);
function clean(text){
  return String(text||"").toLowerCase().replace(/(\d),(\d)/g,"$1.$2").replace(/['’‘ʻʼ\x60´ʹ]/g,"")
    .replace(/(\d)(?=[a-z])/g,"$1 ").replace(/[^\p{L}\d.]+/gu," ").replace(/\.(?!\d)/g," ").trim().replace(/\s+/g," ");
}
function quantity(w){
  if(!w||w==="tort")return null;
  const k=w.replace(/(tadan|tasini|tasi|tani|ta|dan)$/,"");
  return numbers[w]??numbers[w.replace(/dan$/,"")]??numbers[k]??(/^\d+(\.\d+)?$/.test(k)?Number(k):null);
}
// Join spoken quantities before matching either "besh yuz gramm olma" or "olmadan besh yuz gramm".
function normalizeCounts(words){
  const out=[];
  for(let i=0;i<words.length;i++){
    let n=quantity(words[i]);
    if(n>0&&n<10&&["yuz","ming"].includes(words[i+1])){
      n*=numbers[words[++i]];
      out.push(String(n));
    }else if(n>0&&words[i+1]==="yarim"){
      out.push(String(n+.5));i++;
    }else out.push(words[i]);
  }
  return out;
}
// Only offer a single unambiguous near match. It always requires confirmation.
function oneEdit(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return oneEdit(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  return a.slice(i+Number(a.length===b.length))===b.slice(i+1);
}
export const label=p=>[p.brand,p.name.uz].filter(Boolean).join(" ");
export const amount=(p,c)=>p.unit==="kg" ? +(p.portion*c).toFixed(3)+" kg" : c+" × "+(p.size||"1 dona");
function scale(n,u){return [u==="g"||u==="ml"?n/1000:n,u==="g"?"kg":u==="ml"?"l":u]}
function portion(p){
  if(p.unit==="kg")return [p.portion,"kg"];
  const m=clean(p.size).match(/^([\d.]+)\s*(kg|g|ml|l|dona)\b/);
  return m?scale(+m[1],units[m[2]]):[];
}
function fit(p,count,u,options){
  const [target,kind]=scale(count,u);
  let best;
  for(const x of [p,...options]){
    const [v,k]=portion(x),ratio=target/v;
    if(k!==kind||Math.abs(ratio-Math.round(ratio))>.0001)continue;
    if(!best||ratio<best.count)best={p:x,count:Math.round(ratio)};
  }
  return best;
}
export function catalog(products){
  const map=new Map(),byId=new Map(products.map(p=>[p.id,p]));
  function put(k,p,score){
    k=clean(k);
    if(!p||!k||/^\d+$/.test(k))return;
    if(!map.has(k))map.set(k,new Map());
    const a=map.get(k);
    if(!a.has(p)||a.get(p)<score)a.set(p,score);
  }
  for(const p of products){
    put(label(p),p,90);put(p.name.uz,p,80);put(p.name.ru,p,65);put(p.name.en,p,65);put(p.brand,p,50);
    const name=clean(p.name.uz).split(" ");
    for(let i=0;i<name.length;i++){
      if(name[i].length>=4&&!ignore.has(name[i]))put(name[i],p,25-i);
      if(i+1<name.length&&!ignore.has(name[i])&&!ignore.has(name[i+1]))put(name.slice(i,i+2).join(" "),p,38);
    }
    put(p.id.replace(/-(05|15|1|2|5|10|30)$/,""),p,32);
  }
  const spoken=new Map();
  for(const [id,names] of Object.entries(preferred))for(const word of names.split("|")){
    const product=byId.get(id);
    put(word,product,120);
    if(product&&word.length>=5&&!word.includes(" "))spoken.set(word,product);
  }
  function match(words,i){
    for(let j=Math.min(words.length,i+10);j>i;j--){
      const k=words.slice(i,j).join(" ");
      if(/\b(va|keyin|ham|yana|bilan)\b/.test(k))continue;
      for(const key of [k,k.replace(/(lardan|larni|larga|lar|dan|ni|ga|ham)$/,"")]){
        const choices=map.get(key);
        if(choices){
          const ranked=[...choices].sort((a,b)=>b[1]-a[1]);
          return {key,end:j,weak:ranked[0][1]<40,choices:ranked.map(([p])=>p)};
        }
      }
    }
    const token=words[i];
    if(token.length>=5){
      const candidates=new Set();
      for(const [word,p] of spoken)if(oneEdit(token,word))candidates.add(p);
      if(candidates.size===1)return {key:token,end:i+1,weak:true,choices:[...candidates]};
    }
  }
  return text=>{
    const separated=text.replace(/[,;.](?!\d)/g," va ").replace(/\bto['’‘ʻʼ\x60´ʹ]rt\b/gi,"4");
    const words=normalizeCounts(clean(separated).split(" ").filter(Boolean)),rows=[],issues=[];
    if(words.some(w=>/^(emas|olmay|olmasin|olmang|olmagin|olmasdan|kelma|kelmang|solma|solmang|qoshma|qoshmang|kerakmas|bekor|kerakmasdi)$/.test(w))){
      return {rows,issues:["Faqat olmoqchi bo‘lgan mahsulotlaringizni ayting."]};
    }
    let n=null,u=null;
    for(let i=0;i<words.length;){
      const w=words[i],q=quantity(w);
      if(q!==null||(w==="tort"&&units[words[i+1]])){
        n=q??4;i++;
        if(n>=10&&n%10===0&&quantity(words[i])>0&&quantity(words[i])<10)n+=quantity(words[i++]);
        if(words[i]==="yarim"){n+=.5;i++}
        continue;
      }
      if(units[w]||units[w.replace(/dan$/,"")]){
        u=units[w]||units[w.replace(/dan$/,"")];i++;continue;
      }
      if(ignore.has(w)&&!(w==="qoy"&&words[i+1]==="goshti")){i++;continue}
      const m=match(words,i);
      if(!m){issues.push("Topilmadi — "+w);n=u=null;i++;continue}
      i=m.end;
      let p=m.choices[0],count=n??1;
      if(m.weak)issues.push("Tekshiring — "+m.key);
      const afterAmount=i+(units[words[i+1]]?2:1);
      if(n===null&&quantity(words[i])!==null&&(units[words[i+1]]||/ta$/.test(words[i]))&&
         (!words[afterAmount]||ignore.has(words[afterAmount]))){
        count=quantity(words[i++]);u=units[words[i]]||"pc";if(units[words[i]])i++;
      }
      if(p.cat==="eggs"&&u!=="pack"&&count>=10&&count%10===0){
        if(count%30===0)p=byId.get("eggs-30")||p;
        else p=byId.get("eggs-10")||p;
        count/=portion(p)[0];
      }else if(p.cat==="eggs"&&u!=="pack"&&(n!==null||u==="pc")){
        issues.push("Tuxum 10 yoki 30 donalik qutida. Quti sonini ayting.");
        n=u=null;continue;
      }else if(u&&!["pc","pack"].includes(u)){
        const related=products.filter(x=>x.cat===p.cat&&clean(x.name.uz)===clean(p.name.uz)
          &&(x.brand===p.brand||["suv","gazsiz suv","ichimlik suvi","oddiy suv","sut"].includes(m.key)));
        const result=fit(p,count,u,related);
        if(!result){issues.push(label(p)+" uchun miqdorni aniqlang");n=u=null;continue}
        ({p,count}=result);
      }
      const existing=rows.find(r=>r.p===p);
      if(!Number.isInteger(count)||count<1||count+(existing?.count||0)>99)issues.push("Miqdor mos kelmadi — "+label(p));
      else if(existing)existing.count+=count;
      else rows.push({p,count});
      n=u=null;
    }
    if(n!==null)issues.push("Miqdordan keyin mahsulotni ayting");
    return {rows,issues};
  };
}
