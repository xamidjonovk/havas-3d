"""Build the Havas demo from the locally archived single-page store."""

import base64
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT.parent / "korzinka-original-snapshot.html"
BRAND = ROOT / "brand"
ORIGINAL = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/"
STANDARD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
STRING_TABLE = re.compile(r"function Uw\(\)\{let e=`([^`]+)`\.split\(`\.`\)")


def replace_once(source, before, after):
    if source.count(before) != 1:
        raise ValueError(f"Unexpected template near {before[:55]}")
    return source.replace(before, after, 1)


def replace_block(source, start, end, replacement):
    left = source.index(start)
    right = source.index(end, left + len(start))
    return source[:left] + replacement + source[right:]


def encode(text):
    raw = base64.b64encode(text.encode()).decode().rstrip("=")
    return raw.translate(str.maketrans(STANDARD, ORIGINAL))


def decode(text):
    raw = text.translate(str.maketrans(ORIGINAL, STANDARD))
    return base64.b64decode(raw + "===").decode()


def rename(text):
    for old, new in [
        ("Rubik, Oswald", "Circe · Montserrat, Rubik, Oswald"),
        ("Iz Korzinki", "Havas"), ("IZ KORZINKI", "HAVAS"),
        ("Korzinkada", "Havasda"), ("KORZINKA", "HAVAS"),
        ("KORZINKI", "HAVAS"), ("КОРЗИНКИ", "HAVAS"),
        ("Корзинка", "Havas"), ("Korzinka", "Havas"),
        ("Korzinki", "Havas"), ("korzinka", "havas"), ("korzinki", "havas"),
    ]:
        text = text.replace(old, new)
    return text


def brand_string(text):
    translations = {
        "Ansor AI": "Codify.uz",
        "Ansor AI: ishlab chiquvchi va asoschilar": "Codify.uz",
        "Ansor AI: разработчик и основатели": "Codify.uz",
        "Ansor AI: the maker and its founders": "Codify.uz",
        "Follow Ansor AI on Instagram (@ansor_ai.uz)": "Visit Codify.uz",
        "Подписаться на Ansor AI в Instagram (@ansor_ai.uz)": "Перейти на Codify.uz",
        "https://www.instagram.com/ansor_ai.uz/": "https://codify.uz/",
        "Haqiqiy Korzinka supermarketining 3D nusxasi. Demo.": "Havas do‘konining 3D modeli. Demo.",
        "Копия настоящего супермаркета Korzinka в 3D. Демо.": "3D-модель магазина Havas. Демо.",
        "Abduhamid_Mannonov": "", "Abduhakimovabdulhay": "",
        "KomiljonovRaximjon": "", "raximjondev": "",
    }
    if text.startswith("data:image/webp;base64,"):
        return "brand/codify.png"
    if text.startswith("data:"):
        return text
    if "let along = in.uv.y" in text:
        text = text.replace("vec3f( 0.72, 0.018, 0.025 )", "vec3f( 0.06, 0.38, 0.025 )")
    return translations.get(text, rename(text))


def update_strings(source):
    # Both the rendering workers and main thread read this indexed table.
    # Preserve its order and all unrelated encoded bytes, including models.
    match = STRING_TABLE.search(source)
    strings = match[1].split(".")
    for index, record in enumerate(strings):
        value = decode(record)
        replacement = brand_string(value)
        if replacement != value:
            strings[index] = encode(replacement)
    return source[:match.start(1)] + ".".join(strings) + source[match.end(1):]


def logo_drawer():
    # Canvas textures are also generated in OffscreenCanvas workers without DOM.
    svg = ET.parse(BRAND / "havas.svg").getroot()
    _, _, width, height = svg.get("viewBox").split()
    colors = dict(re.findall(r"\.(fil\d+)\s*\{fill:(#\w+)", "".join(svg.itertext())))
    paths = [(colors[node.get("class")], node.get("d")) for node in svg.findall(".//{*}path")]
    # The yellow H in the source artwork is a polygon, separate from the frame.
    for shape in svg.findall(".//{*}polygon"):
        paths.append((colors[shape.get("class")], "M" + shape.get("points").strip() + "Z"))
    if not paths:
        raise ValueError("Missing Havas artwork")
    return f"""
const havasPaths = {json.dumps(paths)};
function paintHavas(context, x, y, height) {{
    context.save();
    context.translate(x, y);
    context.scale(height / {height}, height / {height});
    context.translate(-{width} / 2, -{height} / 2);
    for (const [color, path] of havasPaths) {{
        context.fillStyle = color;
        context.fill(new Path2D(path), 'evenodd');
    }}
    context.restore();
}}
function P3(context, x, y, radius) {{
    paintHavas(context, x, y, radius * 2);
}}
"""


def dress_staff(script):
    # The avatar painter runs in a separate worker. Use vector outlines rather
    # than relying on loaded fonts, and keep the original UVs, folds and rig.
    svg = ET.parse(BRAND / "havas.svg").getroot()
    letters = svg.find(".//{*}path[@class='fil3']").get("d")
    uniform = """
function havasUniformPrint(ctx, x, y, width, height, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 13400, height / 2900);
    ctx.translate(-2150, -15750);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(WORDMARK), "evenodd");
    ctx.restore();
}
function Pk(size) {
    // The existing chest and back shader samples the red channel of this mask.
    const ctx = new OffscreenCanvas(size, size).getContext("2d", {willReadFrequently:true});
    ctx.scale(size / 512, size / 512);
    ctx.fillStyle = "#000";
    ctx.fillRect(0,0,512,512);
    havasUniformPrint(ctx, 21, 183, 470, 104, "#fff");
    return {width:size, height:size, data:new Uint8Array(ctx.getImageData(0,0,size,size).data.buffer)};
}
""".replace("WORDMARK", json.dumps(letters))
    script = replace_block(script, 'function Pk(e)', 'function Fk(', uniform)
    # Green work shirts and caps, dark green aprons, gold piping and badges.
    for before, after in {
        'pk=X(12567,13317)': 'pk="#397936"',
        'top:X(5964,8106),sleeves:X(12078,14171)': 'top:pk,sleeves:"#234f20"',
        'top:X(8165,12486)': 'top:"#609950"',
        'top:`#d0cec8`': 'top:"#609950"',
        'scarf:X(2247,7026)': 'scarf:"havas"',
        'e[i(10377,13384)]===i(137,6428)?pk': 'e.scarf==="havas"?"#356c2d"',
        's[bk[g(6426,10651)]]=ok(t.sleeves||t.top)': 's[bk.COLLAR]=ok(t.top===pk||t.apron?"#fadf00":t.sleeves||t.top)',
        '[190,24,28]': '[250,223,0]',
        '[90,90,96]': '[31,73,30]',
        # Palette slot 0 is shared by shoppers' handheld baskets and apron ties.
        'var nO=[X(15941,13317)': 'var nO=["#356c2d"',
        'col:1},{c:[0,-.30000000000000004,-.08]': 'col:4},{c:[0,-.30000000000000004,-.08]',
        'n[i(9810,2665)]=i(-1447,536)': 'n.strokeStyle="#fadf00",havasUniformPrint(n,99,61,314,18,"#fffef2")',
        'n[i(7426,11142)]=2,n[i(9508,5309)](6,3,500,340)': 'n.lineWidth=4,n.strokeRect(6,3,500,340),n.lineWidth=2',
        # On the deli model, the apron overlaps the lower edge of the chest print.
        'apron:pk,logo:!0,skin:X(11175,11948)': 'apron:pk,skin:X(11175,11948)',
        '===pk?X(4709,3994):e.top': '===pk?"#234f20":e.top',
        # Seasonal shop decorations and the frame on the service counter.
        'n(11186,7347)': '"#fadf00"',
        'n(13863,8521)': '"#dbff81"',
        'u(3031,3047)': '"#285922"',
        'MT=[X(6057,10935),`#ff4a3d`': 'MT=[X(6057,10935),"#fadf00"',
        'NT=[X(1429,6714),DT,`#c9ccd1`,X(8859,6714)': 'NT=["#82bb42",DT,`#c9ccd1`,"#fadf00"',
        '`#b0121c`,DT': '"#41823a",DT',
        '`#c8302b`)[S(11122,10530)]': '"#356c2d")[S(11122,10530)]',
    }.items():
        script = replace_once(script, before, after)
    if script.count('apron:pk') != 5:
        raise ValueError("Unexpected staff apron count")
    return script.replace('apron:pk', 'apron:"#285922"')


def configure_checkouts(script):
    # Build only the two staffed lanes. The renderer, navigation grid, map,
    # belt anchors and overhead garland all use this same fixture list.
    script = replace_once(script, '[9.3,6.7,4.1,1.5].forEach', '[9.3,6.7].forEach')
    script = replace_once(script, 'number:t+1,open:t<2,pole:', 'number:t+1,open:true,pole:')
    # Preserve the opt-in outfit preview independently of the store roster.
    script = replace_once(script, 's8={x:17.4,z:-1.4,yaw:.12}', '''
havasUniformView=typeof document!=="undefined" && new URLSearchParams(location.search).get("formalar")==="1",
havasView=typeof document!=="undefined"&&!havasUniformView&&new URLSearchParams(location.search).get("joy"),
s8=new Map([
    ["kassa",{x:11.03,z:-5.52,yaw:2.22,pitch:-.14}],
    ["kassalar",{x:11.66,z:-1.1,yaw:.76,pitch:-.12}],
    ["yolak",{x:8.96,z:-14.35,yaw:.13,pitch:.12}],
    ["sut",{x:1.94,z:-22.6,yaw:.63,pitch:.04}],
    ["meva",{x:17.4,z:-1.4,yaw:.12,pitch:.10}]
]).get(havasView)||{x:17.4,z:-1.4,yaw:havasUniformView?0:.12}''')
    script = replace_once(script, 'pitch:r,vx:0,vz:0,walked:0',
                          'pitch:e===s8.x&&t===s8.z?(havasUniformView?-.22:s8.pitch??r):r,vx:0,vz:0,walked:0')
    script = replace_once(script, ',DA=[8,7,4],OA=', ',OA=')
    return replace_block(script, 'function kA(e,t=1){', 'var AA=[[[9.1,20.4]', '''
function kA(anchors){
    if (havasUniformView) {
        return ["cashier","vest","baker","butcher","cook","deli","sweater"].map((look,j)=>({
            look, who:_k[look].who, name:"staff:"+look, variant:j,
            x:17.4+(j-3)*.63, z:-3.45, yaw:0
        }));
    }
    // Bind the body and uniform to the lane, not to a filtered staff index.
    return [
        {name:"cashier:till1",look:"cashier",clip:"idle_neutral",variant:0},
        {name:"cashier:till2",look:"vest",clip:"idle_look_around",variant:1}
    ].filter(person=>anchors[person.name]).map(person=>{
        const {x,z,yaw}=anchors[person.name];
        return {...person,who:_k[person.look].who,x,z,yaw};
    });
}
''')


def apply_fonts(html, script):
    # Use the store's font loader so signs have the same metrics in workers
    # and the main thread, even when there is no network connection.
    faces = []
    for subset, codepoints in [
        ("latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"),
        ("latin-ext", "U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02D9,U+02DD-02FF,U+1E00-1EFF"),
        ("cyrillic", "U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"),
    ]:
        raw = (BRAND / "fonts" / f"Montserrat-{subset}.woff2").read_bytes()
        assert raw.startswith(b"wOF2")
        faces.append(["Montserrat", "data:font/woff2;base64," + base64.b64encode(raw).decode(),
                      "100 900", "normal", codepoints])
    script = replace_once(script, ',er=[[`Rubik`', ',er=[' + json.dumps(faces)[1:-1] + ',[`Rubik`')
    script = replace_once(script, 'font:u=X(9294,5701)', 'font:u="Montserrat"')
    script = replace_once(script, 'font:f=m(4972,9793)', 'font:f="Montserrat"')
    start, end = script.index('function Y('), script.index('var L6=')
    script = script[:start] + script[start:end].replace("px Rubik", "px Montserrat") + script[end:]
    styles = ""
    for variant, weight in [("Regular", "400 500"), ("Bold", "600 700"), ("ExtraBold", "800 900")]:
        path = f"brand/fonts/Circe-{variant}.woff"
        assert (ROOT / path).read_bytes().startswith(b"wOFF")
        styles += f'@font-face{{font-family:Circe;src:url("{path}") format("woff");font-weight:{weight};font-display:swap}}\n'
    html = html.replace("Rubik,", "Circe,Rubik,")
    html = replace_once(html, "</head>", "<style>" + styles + """
.poster :is(h1,.h1),.poster-3d,.poster-band,.price,.price-u,.rc header h1,.btn{
  font-family:Montserrat,Circe,Rubik,sans-serif;font-style:normal
}
.poster :is(h1,.h1){font-weight:800;letter-spacing:-.035em}
.price{font-weight:800;letter-spacing:-.025em}
@media(max-width:380px){.poster :is(h1,.h1){font-size:clamp(32px,10vw,38px)}}
</style></head>""")
    return html, script


def fit_store(script):
    # Touch only the music bus, after its on/off control and before room effects.
    script = replace_once(script, 'volume:.7,music:!0', 'volume:.7,music:!1')
    script = replace_once(script, 'a.under=r(.26)', 'a.under=r(.035)')
    # Modify the material bindings at the fixture, not the shared colour table.
    # Products, extinguishers, scanner lights and safety labels keep their hues.
    for color, bindings in {
        '#007b3c': [
            'X(14729,13820)', 'c(-360,-140)', 'c(14173,21199)',  # frames
            'a(7145,1562)', 'a(14616,11156)', 'a(13199,11156)',  # bakery
            'r(257,5871)', 'r(11665,5871)',  # price scanner
            'd(5626,2830)', 'y(15310,15398)', 'b(3918,9258)', 'o(9940,15924)',
            'f(7030,12617)', 'o(-1180,410)', 'l(5197,7658)', 'x(6981,8671)',
            'g(17970,14666)', 'm(12830,8e3)', 'X(-1101,4305)', # aisle ends
            'f(9529,7445)', 'f(10701,7348)', # promotional bins
            'r(5070,8006)', 'i(6523,6023)', 'l(9994,8644)', 'l(8031,8549)',
            'o(6426,11281)', 'r(3809,9602)',
            'y(10315,12840)', 'D(8579,2789)',  # chilled shelf lips
            'i(13740,8255)', 'i(1607,8255)', 'i(11381,8255)', '`#cf2230`',
            'i(5998,13026)', 'r(6225,10396)', '`#8e2a22`',
            'l(-2967,3600)', 'l(2343,3600)', 'l(7925,3600)', '`#c92a2f`',
            'l(7899,3540)', 'l(6087,3540)', # deli menu holders
            '`#d02018`', 's(1900,-4399)', 's(6481,179)', 'i(7832,7105)',
            'm(7528,7899)', 'i(9347,9291)', 's(7682,1344)', # aisle clip racks
        ],
        '#00532e': ['a(9953,6160)', 'o(12978,10006)', 'r(3585,8899)', 'p(6957,497)'],
        '#ffdf24': ['c(-5105,973)', 'i(3495,-601)'],
    }.items():
        for binding in bindings:
            script = replace_once(script, binding, json.dumps(color))
    for before, after in {
        'Z8=X(1410,1103)': 'Z8="#136641"',
        'y=v?O(17703,11557):F9': 'y="#007b3c"',
        'J3(e,t,n,l,u?p(14252,9273):b3)': 'J3(e,t,n,l,u?"#ffab56":"#ffe53f")',
        'C3(e,t,n,s&&!c?l(17693,13103):b3)': 'C3(e,t,n,s&&!c?"#ffab56":"#ffe53f")',
        'X(15534,12416),words:[[X(6320,899),X(6142,6612)]]': '"#9fd295",words:[["HAVAS","#003d26"]]',
        'X(-953,2532),g3],[X(14446,10519)': '"HAR KUNI",g3],["ARZON"',
        'X(12589,12593),X(8600,14336)],[X(18631,13614),g3': '"HAVAS","#ffffff"],["TANLOVI",g3',
        'X(7083,10670),ru:X(14331,7173),en:X(6117,10747)': '"Har kuni arzon",ru:"Низкие цены каждый день",en:"Everyday low price"',
        'X(-241,5578),ru:X(-4734,2045),en:`Super price of the week`': '"Hafta narxi",ru:"Цена недели",en:"Weekly offer"',
        '`NARXIGA`,t/2-12': '"HAVAS",t/2-12',
        'p(8614,8510),t/2-6': '"TANLOVI",t/2-6',
        'H3(e,300,80,78,"#356c2d"),Y(e,`365`,330,96,{size:25,weight:800,italic:!1,color:"#234f20"}),Y(e,r(6826,10298),330,118,{size:25,weight:800,italic:!1,color:"#234f20"})': 'paintHavas(e,320,86,116)',
        '`#c9232a`': '"#007b3c"',
        'a(1499,2239)': '"HAVAS · Kassa"',
        '`#b92c2c`,l(9623,3994),l(889,7167),`#b92c2c`,l(5460,12125)': '"#007b3c","#efefdf","#ffdf24","#007b3c","#efe9d9"',
        'kind:t[i(-1134,2833)]||i(7951,7961)': 'number:t.number,open:t.open',
        '`NARXIGA JAVOB!`': '"#xalqxizmatida"',
        'd?p(12752,18631):p(11505,13339)': 'd?"#ffa751":"#ffe53f"',
        'u===l6[p(9325,10409)]&&H3(e,t-8,4.2,6)': 'u===l6.own&&paintHavas(e,t-8,4.2,7)',
        'X(6619,11916),ru:`Отвечаем за цену!`,en:X(11503,13561)': '"Havas tanlovi",ru:"Выбор HAVAS",en:"Havas selection"',
    }.items():
        script = replace_once(script, before, after)
    script = replace_block(script, 'function R3(', 'function z3(', '''
function R3(ctx,x,y,h){paintHavas(ctx,x,y,h*1.28)}
''')
    script = replace_block(script, 'function z3(', 'function B3(', '''
function z3(ctx,x,y,h,{max=168}={}){
  return Y(ctx,"HAR KUNI ARZON",x,y,{size:h*.88,max,color:"#ffef74",italic:false,weight:800});
}
''')
    script = replace_block(script, 'function V3(', 'function H3(', '''
function V3(ctx,x,y,h){paintHavas(ctx,x,y,h*2.34)}
''')
    # These sign definitions are used by the texture atlas on every quality level.
    painters = (ROOT / 'havas-signs.js').read_text(encoding='utf-8')
    atlas = '{tag:u6,...t6,...f6,...E6,...bb,...Mb,...U8,...q8}'
    script = replace_once(script, 'J8='+atlas, 'J8=havasSigns('+atlas+')')
    script = replace_once(script, 'function W8(e)', '\n'+painters+'\nfunction W8(e)')
    script = replace_once(script, 'a8();var o8=', '''a8();
// Suspend from the existing ceiling. Clear the pillars, signage and customer paths.
for(const [x,z,y,side,group] of [
    [17.55,7.76,2.36,"S","produce"], [14.55,12.25,2.36,"S","produce"],
    [3.1,9.05,2.34,"N","basics"], [8.1,9.05,2.34,"N","drinks"],
    [4.02,16.6,2.58,"W","basics"], [7.68,16.6,2.58,"E","drinks"],
    [4.02,25.45,2.58,"W","dairy"], [7.68,25.45,2.58,"E","dairy"],
    [10.6,24.3,2.58,"E","basics"], [3.2,20.83,2.65,"S","dairy"],
    [8.6,20.83,2.65,"S","drinks"], [16,20.58,2.6,"S","drinks"],
    [5.3,30.95,2.6,"S","basics"], [8.55,38.92,2.6,"S","basics"],
    [16.4,38.79,2.6,"N","basics"],
    [2.4,48.52,1.93,"S","bread"], [7.32,48.42,2.23,"S","poultry"],
    [14.22,48.42,2.23,"S","meat"], [18.56,48.42,2.23,"S","fish"],
    [19.08,24.02,2.23,"W","salads"], [19.08,27.94,2.23,"W","cheese"]
]) n8("havasRail",x,z,y,side,{w:3.8,group});
var o8=''')
    script = replace_once(script,'function zw(e,t){', '''
Iw.havasRail=function(store,fixture,ceiling,atlas){
    const items={
        produce:["apple-fuji","banana-ecuador","carrot","tomato","potato-washed","onion-yellow"],
        dairy:["lactel-25","musaffo-kefir","eggs-10","lactel-32","kamilka-ayran","president-82"],
        drinks:["hydrolife-15","gardi-orange","fanta-orange-15","coca-cola-15","pepsi-15","sprite-15"],
        basics:["rice-alanga","havas-sugar-1","havas-flour","extra-salt","oleina-1","non-obi"],
        bread:["non-obi","non-patir","non-kepakli","samsa-meat","croissant","puff-cheese"],
        poultry:["grill-chicken","chicken-cutlets","palov-portion","chicken-whole","chicken-fillet","wings-marinated"],
        meat:["beef-lahm","beef-ribs","lamb-leg","beef-liver","havas-mince","lula-kabob"],
        fish:["trout-fresh","salmon-fillet","carp-fresh","vici-crab","santa-mackerel","polar-shrimp"],
        salads:["salad-olivye","salad-shuba","salad-caesar","salad-carrot","salad-achichuk","salad-funchoza"],
        cheese:["gouda-weighed","tilziter-weighed","maasdam-weighed","marble-weighed","chechil-weighed","brinza-weighed"]
    };
    const offers=items[fixture.group].map(id=>D_.get(id)).filter(Boolean).map(p=>[
        p.name.uz,p.unit==="kg"?"1 kg":p.size||"1 dona",p.price,p.old>p.price
    ]);
    const ref=atlas.ref("havasRail",{offers});
    yw(store.g,ref,0,0,ref.w,ref.h,{t:.024,edge:"#dbded9"});
    Pw(store.g,ref.w-.48,ref.h,ceiling,{r:.0026});
};
function zw(e,t){''')
    return script


def self_service(script):
    # Keep catalogue indices consistent on the UI thread and in both scene workers.
    marker = 'E_=[...Qs,...$s,...T_].map'
    catalog, layout = script.split(marker)
    # Fixed plans include literal IDs and references into the snapshot's string table.
    # Apply substitutions only to consumers, never to the source product definitions.
    replacements = {
        'havas-loaf': ["X(15913,13362)","f(17846,12693)"],
        'eggs-white-10': ["eggs-365-white"],
        'andalus-salami': ["u(8263,7312)"],
        'vici-crab': ["365-mintay"],
        'sibirskaya-700': ["X(2154,7890)"],
        'seasons-mexican': ["X(2444,2800)"],
        'seasons-hawaiian': ["X(10973,9062)"],
        'mistral-basmati': ["X(4207,2019)","X(2253,2019)"],
        'uvelka-buckwheat': ["X(-2359,2231)"],
        'makiz-horns': ["X(11354,14015)"],
        'makfa-penne': ["X(10368,3948)"],
        'makfa-spaghetti': ["X(8996,2491)"],
        'havas-sugar-1': ["X(8039,6908)","x(3167,7924)","365-sugar-1"],
        'havas-sugar-2': ["X(-1687,5119)","X(12130,5119)"],
        'havas-flour': ["365-flour"],
        'oleina-1': ["365-sunflower-1"],
        'oleina-5': ["i(18799,13862)","365-sunflower-5"],
        'nesquik-balls': ["X(4244,7709)"],
        'milka-cookies': ["X(10313,7698)","n(8106,10481)","365-wafers"],
        'havas-apricot': ["r(6295,2777)","r(6295,6530)"],
        'iz-walnuts': ["r(1714,3009)","r(1714,984)","365-peanuts"],
        'havas-cashew': ["r(7970,14089)","r(7970,10095)"],
        'havas-prunes': ["365-almonds"],
        'kitchen-cloths-3': ["d(539,-4801)","kun-sponges"],
        'foil-forms-5': ["X(3300,2225)","d(1918,-624)"],
    }
    for sku, references in replacements.items():
        for ref in references:
            if ref not in layout:
                raise ValueError("Stock plan changed near " + ref)
            layout = layout.replace(ref, json.dumps(sku) if '(' in ref else sku)
    script = catalog + 'E_=havasProducts([...Qs,...$s,...T_]).map' + layout
    script = replace_once(script, 'name:f(-1509,-576),ru:`Хлеб формовой 365 kun, 600 г`',
                         'name:"Havas buxanka non, 600 g",ru:"Хлеб формовой Havas, 600 г"')
    # Replace the shared package and promotion marks, including secondary labels.
    script = replace_block(script,'function Gr(e,t,n,r,','function Kr(e,t,n,r,','''
function Gr(p,x,y,r){
    p.rect(x-r*.62,y-r*.48,r*1.24,r*.96,"#00753b",{r:r*.1,stroke:"#ffdf25",lw:r*.05});
    p.text("H",x,y+r*.26,{size:r*.79,weight:900,color:"#ffdf25",maxW:r*.88});
}
''')
    script = replace_block(script,'kc=(e,t,n,r,','Ac=(e,t,n,r,','kc=(p,x,y,r)=>Gr(p,x,y,r*.6),')
    script = replace_block(script,'function cd(e,t,n,r,','function ld(e,t,n,r,','function cd(p,x,y,r){Gr(p,x,y,r*.6)}')
    script = replace_block(script,'function H3(e,t,n,r,','function U3(', 'function H3(c,x,y,h){paintHavas(c,x,y,h*1.3)}')
    script = replace_block(script,'H3(e,312,638,74)','T3(e,t/2,1478,205','paintHavas(e,350,645,135),')
    script = replace_block(script,'H3(e,t/2,44,42)','))}},f6[','paintHavas(e,t/2,60,91')
    script = replace_once(script,'365 kun|havas','havas')

    # Remove the staffed bays and all of their anchors, solids and accessory racks.
    scene = (ROOT / 'self-service.js').read_text(encoding='utf-8')
    script = replace_once(script, 'function Jb(e,t,', '\n'+scene+'\nfunction Jb(e,t,')
    script = replace_block(script,'Jb(`salads`,X(-253,1791)', 'Jb(X(2069,7029),X(4527,6275)', 'havasSelfService(),')
    script = replace_block(script,'Jb(X(12236,6751),X(4836,6751)', 'Jb(X(17290,13694),X(9441,12882)', '')
    script = replace_block(script,'var R5=[{picture:', 'function B5(e){','''
var R5=[];
function z5(e){
    const back=e.b.hall.n1;
    I5(e,"S",back,10.9,1,2.1,{back:-.03,glazed:[1.35,1.85]});
    P5(e,10.9,2.28,back,"S");
}
''')
    script = replace_once(script,'function n8(e,t,n,r,i,a={}){',
                          'function n8(e,t,n,r,i,a={}){if(["bread","grill","beef"].includes(e))return;')
    # Match the scanner cladding to the refrigerated shelving. Keep safety equipment intact.
    script = replace_once(script, 'r(13498,12775));for(let e=0;e<Wx;', '"#007b3c");for(let e=0;e<Wx;')
    script = replace_block(script,'Jb(X(282,861),X(4283,9306)', 'Jb(X(12116,8424),`controlScale`', '')
    # Boxed pizza needs its own facing next to the bagged frozen food.
    script = replace_once(script,'$b([2,`icecream`],[1,X(5684,11099)],[2,X(14045,9134)])',
                          '[...$b([2,`icecream`],[1,X(5684,11099)],[1,X(14045,9134)]),{sku:["ristorante-salame","miratorg-nuggets"]}]')
    return script


def direct_entry(source):
    # Keep the existing error view and language controls in Settings, but never
    # instantiate the marketing sheet, product previews or developer panel.
    source = replace_block(source, ',CM=X(6592,12136)', ',MM=[[', ''',
jM=class {
    constructor(ui) {
        this.ui=ui;
        this.el=document.createElement("progress");
        this.el.className="store-loading";
        this.el.value=0;
        ui.app.on("progress",({value})=>{this.el.value=value});
    }
    lang(){this.el.setAttribute("aria-label",this.ui.t("load.start"))}
    open(){this.el.value=0}
    state(){this.el.hidden=this.ui.failed||this.ui.app.state!=="loading"}
    go(){this.ui.app.enter()}
}''')
    source = replace_block(source, 'var Wj=`data:image/webp;base64,', '`,Gj=', 'var Wj=`codify.uz')
    source = replace_once(source, '$(r(6874,6621),{src:Wj,width:300,height:239,alt:r(1412,1062),draggable:r(7381,4456)})', 'Wj')
    # Spawn only once the renderer, shelf inventory and input are ready.
    source = replace_once(source, 'this[p(14436,11235)](p(-4538,1630))', 'this.enter()')
    return replace_block(source,'[X(368,1113)](){if','[X(-3530,2230)](e){','''
enter(){
    if(this.state!=="loading")return;
    this.player.place(s8.x,s8.z,s8.yaw);
    this.trolley.place(this.player);
    this.audio.setVolume(this.settings.volume);
    this.audio.setMusic(this.settings.music);
    this._setState("walk");
    // Audio and device orientation can require a user gesture. The usual
    // canvas click handler still captures the mouse when the user wants it.
    const wake=()=>{
        window.removeEventListener("pointerdown",wake,true);
        window.removeEventListener("keydown",wake,true);
        this.audio.start();
        if(this.canTilt&&this.settings.tilt)this.tilt.start();
    };
    window.addEventListener("pointerdown",wake,{capture:true,passive:true});
    window.addEventListener("keydown",wake,true);
}
''')


def build():
    source = SOURCE.read_text(encoding="utf-8")
    source = update_strings(source)
    source = replace_block(source, '<link rel="icon"', '<style>', '<link rel="icon" href="brand/havas.svg">\n')
    source = replace_once(source, 'Instagramda Ansor AI ga obuna boʻlish (@ansor_ai.uz)', 'Codify.uz saytiga o‘tish')
    source = replace_once(source, 'A 3D copy of a real Korzinka supermarket. Demo.', 'A 3D model of a Havas store. Demo.')
    source = replace_once(source, '365 kun|iz korzinki|из корзинки|korzinka', '365 kun|havas')
    source = replace_once(source, 'https://www.instagram.com/ansor_ai.uz/', 'https://codify.uz/')
    source = direct_entry(source)
    source = replace_block(source, 'function N3(e,t,n,r,i,a)', 'function F3(', logo_drawer())
    source = replace_block(source, 'function _8(e,t,n,r,i)', 'var v8=', '''
function _8(context, x, y, size) {
    paintHavas(context, x, y, size * 1.1);
}
''')
    source = replace_once(source, ',e[t(11757,8473)](`iz`,r*.2,a*.36,{size:r*.15,color:t(8777,8894),weight:600});', ';')
    source = replace_once(source, 'od={red:X(2131,6765)', 'od={red:"#356c2d"')
    source = rename(source)
    html, script = source.split('<script type="module" id="store">')
    for old, new in {
        "#d8232a":"#356c2d", "#b5161d":"#234f20", "#a21219":"#234f20",
        "#fbe3dc":"#e4f0df", "#ffdf3a":"#fadf00", "#ffe36b":"#fadf00",
        "#c01c14":"#234f20", "#ffb0a8":"#b8e6a6",
        "#f0160c":"#398134", "#ff3d3390":"#6ab54690",
    }.items():
        html = html.replace(old, new)
    html = replace_once(html, '</head>', '''<style>
.store-loading{position:fixed;inset:0 0 auto;width:100%;height:3px;appearance:none;border:0;background:#254631;color:#fadf00;pointer-events:none}
.store-loading::-webkit-progress-bar{background:#254631}
.store-loading::-webkit-progress-value{background:#fadf00}
.store-loading::-moz-progress-bar{background:#fadf00}
.hud a.mk-mark{top:var(--t);display:block;width:auto;height:auto;aspect-ratio:auto;padding:4px 10px;
  font:700 14px/18px Circe,system-ui,sans-serif;color:white;white-space:nowrap;text-decoration:none;
  background:#15231ccc;border-radius:7px;box-shadow:0 1px 4px #0002}
.hud a.mk-mark:hover,.hud a.mk-mark:focus-visible{background:#153622;text-decoration:underline;text-underline-offset:3px}
@media(min-width:720px){.hud .hud-m{top:calc(var(--t) + 36px)}}
@media(max-width:719px){
  .hud a.mk-mark{font-size:13px;padding:3px 8px}
  .hud .hud-r{top:calc(var(--t) + 32px)}
  .hud .hud-m{top:calc(var(--t) + 116px)}
}
</style>
</head>''')
    # Keep red fruit and other product labels intact.
    # Only replace the store fixtures and sign materials at their call sites.
    for old, new in {
        # Entrance greeting, ribbons, promo bins and frames.
        'o(5714,3689)': '"#356c2d"',
        'o(13846,13705)': '"#193f18"',
        'o(-1225,1335)': '"rgba(165,210,68,0.23)"',
        'o(5349,11257)': '"rgba(165,210,68,0)"',
        'o(8121,11775)': '"#fadf00"',
        'o(8868,7475)': '"#fadf00"',
        'o(9738,9174)': '"#fadf00"',
        'o(7454,8352)': '"#fadf00"',
        'stroke:`#5a0a10`': 'stroke:"#193f18"',
        'size:250,weight:400,italic:!1,font:o(6273,11550)': 'size:220,weight:800,italic:!1,font:"Montserrat"',
        'g(3367,8918)': '"#356c2d"',
        'd(12587,5703)': '"#356c2d"',
        '[.36,.06,.06]': '[.05,.2,.04]',
        'edge:o(9969,9909)': 'edge:"#285922"',
        'n(6096,8970)': '"#285922"',
        's(1566,223)': '"#234f20"',
        'r(7688,10307)': '"rgba(14,59,8,0.25)"',
        'r(1005,-1792)': '"#f3f9ce"',
        '`#b01c22`': '"#285922"',
        'x3=X(-5245,845)': 'x3="#285922"',
        'ink:a=X(11183,8043)': 'ink:a="#234f20"',
        'r(10295,5497)': '"#356c2d"',
        'r(534,6792)': '"#285922"',
        'c(8132,5912)': '"#285922"',
        's(13675,14487)': '"#356c2d"',
        's(5841,3806)': '"#285922"',
        's(21448,14288)': '"#356c2d"',
        's(7666,4189)': '"#44843b"',
        's(1730,6230)': '"#285922"',
        's(8972,7190)': '"#42763c"',
        'r(6771,3309)': '"#356c2d"',
        'i(3190,1687)': '"#234f20"',
        'i(-129,1687)': '"#234f20"',
        'a(10815,4968)': '"#44843b"',
        'a(6694,400)': '"#285922"',
        'i(9511,15318)': '"#356c2d"',
        'i(7597,9899)': '"#234f20"',
        'l(14256,12891)': '"#44843b"',
        'l(11299,16788)': '"#356c2d"',
        'l(14771,7654)': '"#234f20"',
        'l(2820,9353)': '"#285922"',
        'r(14060,18950)': '"#234f20"',
        'r(14060,12628)': '"#234f20"',
        'r(8721,9959)': '"#44843b"',
        'r(15532,13808)': '"#234f20"',
        'r(9099,13808)': '"#234f20"',
        'r(2900,9213)': '"#356c2d"',
        'r(8776,8380)': '"#234f20"',
        'r(4739,8380)': '"#234f20"',
        # The basket pictured on the tall entrance flag.
        'i(8675,4761)': '"#234f20"',
        'i(11128,10564),i(8942,4399)': '"#49893b","#285922"',
        'i(4963,9517)': '"rgba(12,54,10,0.75)"',
        'i(8371,1493)': '"#4a903e"',
        'i(8086,1699)': '"#234f20"',
        'i(7126,4825)': '"#234f20"',
        'i(6230,3643),136,236': '"Havas",136,236',
        'aw=X(1274,6950)': 'aw="#356c2d"',
        'edge:`#b5161c`': 'edge:"#285922"',
        'm(11441,4628)': '"#234f20"',
        'let c=m(-1016,3478)': 'let c="#356c2d"',
        'f=m(489,6955)': 'f="#193c16"',
        'm(13035,7656)': '"#234f20"',
        '[.5,.04,.04]': '[.05,.22,.035]',
        's(7095,837),s(4344,7324)': '"#46843b","#356c2d"',
        'r(19765,12925),r(-3156,1920)': '"#46843b","#356c2d"',
        's(6026,10779),s(9771,7140)': '"#356c2d","#234f20"',
        's(9838,4621)': '"#285922"',
        's(-1791,2541)': '"#234f20"',
        'r(8741,7658)': '"#356c2d"',
        'r(6332,7658)': '"#356c2d"',
        'let o=n6[a]||': 'let o=n6[a==="red"?"green":a]||',
    }.items():
        script = replace_once(script, old, new)
    script = replace_block(script, 'Y(e,`IZ`,50,638', 'Y(e,i(5591,1342)', '')
    script = replace_block(script, 'Y(e,`ИЗ`,t/2,68', 'Y(e,i(4371,2274)', '')
    script = replace_block(script, 'e[a(6422,8139)](`ИЗ`', 'e.text(a(5164,4462)', '')
    script = replace_block(script, 'e.text(`ИЗ`,t,n-r*.17', 'e[a(9166,9719)]', '')
    script = replace_once(script, ',e[a(3820,6586)](t-r*.42,n-r*.175,r*.26,r*.014,i).rect(t+r*.16,n-r*.175,r*.26,r*.014,i)', '')
    # Navigation marker and produce sign frame.
    script = replace_once(script, 'vec3f( 0.72, 0.018, 0.025 )', 'vec3f( 0.06, 0.38, 0.025 )')
    script = replace_once(script, 'p(9672,7168)', '"#356c2d"')
    script = dress_staff(script)
    script = configure_checkouts(script)
    html, script = apply_fonts(html, script)
    for old,new in {
        'h3=X(4376,6526)':'h3="#356c2d"', 'Sb=X(1908,6526)':'Sb="#356c2d"',
        'l8=X(2254,6526)':'l8="#356c2d"', 'Mr=X(2716,6526)':'Mr="#356c2d"',
        'g3=X(2392,1133)':'g3="#fadf00"', 'c(3996,3746),c(8540,14085)':'"#458938","#295c23"',
        'c(3133,-1965)]=c(9976,15146)':'c(3133,-1965)]="#9dcc82"',
        'rgba(255,90,90,0.3)':'rgba(130,210,100,0.3)', 'rgba(120,0,0,0.12)':'rgba(18,60,0,0.12)',
        '#d42a23':'#356c2d', '#d92329':'#356c2d', '#d3161b':'#295c23',
        '#cb1c24':'#265820', '#c81d1b':'#265820', '#cf1f27':'#356c2d',
        '#cf3f22':'#285922',
    }.items():
        script = script.replace(old, new)
    for key, color in {6526:"#356c2d",9491:"#356c2d",3868:"#285922",6979:"#285922"}.items():
        start = script.index('h3="#356c2d"')
        script = script[:start] + re.sub(r'\bX\(-?\d+,'+str(key)+r'\)', '"'+color+'"', script[start:])
    html = replace_once(html, '</head>', '<link rel="stylesheet" href="assistant.css">\n'
                        '<script type="module" src="assistant.mjs"></script>\n</head>')
    script = self_service(fit_store(script))
    page = html + '<script type="module" id="store">' + script
    if re.search(r"korzink|ansor_ai|Ansor AI|корзинк", page, re.I):
        raise ValueError("Original branding still present")
    output = ROOT / 'index.html'
    output.with_suffix('.tmp').write_text(page, encoding='utf-8')
    output.with_suffix('.tmp').replace(output)


if __name__ == "__main__":
    build()
