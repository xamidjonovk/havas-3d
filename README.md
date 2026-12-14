# Havas 3D

[Jonli demo](https://w0w.uz/).

Havas brendi bilan tayyorlangan virtual do‘kon demosi. Yuklanishi bilan do‘kon avtomatik ochiladi. Tepadagi kichik `codify.uz` havolasi yangi oynada ochiladi. Tilni «Yordam va sozlamalar» bo‘limida yoki `L` tugmasi bilan almashtiring.

## Ishga tushirish

1. [ZIP faylni yuklab olib](https://github.com/xamidjonovk/havas-3d/archive/refs/heads/main.zip), arxivni oching yoki `git clone https://github.com/xamidjonovk/havas-3d.git` buyrug‘ini ishlating.
2. Python 3.10 yoki yangirog‘ini o‘rnating. Windows’da loyiha papkasidagi `start.cmd` faylini ishga tushiring yoki terminalda `py -3 tools/serve.py` yozing. macOS va Linux’da loyiha papkasidan `python3 tools/serve.py` buyrug‘ini bajaring.
3. Chrome yoki Edge’da [mahalliy do‘konni](http://127.0.0.1:8765/) oching. 3D sahna uchun WebGPU va apparat tezlashuvi kerak. Mikrofon orqali xarid qilmoqchi bo‘lsangiz, brauzerda mikrofonga ruxsat bering.

Repozitoriyda 3D sahna, nutqni tanish modeli va tayyor MP3 javoblar bor. Mahalliy foydalanish uchun Node.js, API kaliti yoki alohida model yuklash talab qilinmaydi. Server terminalda `Ctrl+C` bilan to‘xtatiladi. Agar 8765-port band bo‘lsa, ishga tushirish buyrug‘iga `--port 8766` qo‘shing va [8766-portdagi manzilni](http://127.0.0.1:8766/) oching. Mikrofon mahalliy manzil yoki HTTPS orqali ishlaydi.

Do‘konga kirib, W, A, S, D tugmalari bilan yuring. Atrofga qarash uchun sahnani sichqoncha yoki barmoq bilan suring. Mahsulotni katalogdan topib, savatga qo‘shing. Havas savati va til sozlamalari shu brauzerda avvalgi brenddan alohida saqlanadi. Katalogdagi mahsulotlar va narxlar namuna uchun berilgan.

## Ovozli xarid

1. Sariq mikrofon tugmasini yoki `V` ni bosing. Brauzer so‘rasa, mikrofonga ruxsat bering. Birinchi marta mahalliy nutqni tanish modeli yuklanishi uchun vaqt kerak bo‘ladi.
2. «Tinglayapman» yozuvi chiqqach, «Menga ikkita non, bir kilo olma va bir litr sut olib kel» kabi ro‘yxatni ayting. Yashil indikator mikrofon darajasini ko‘rsatadi. Gap tugagach bir oz kuting yoki «Tugatish»ni bosing. Uzoq pauzalar uchun «O‘zim tugataman»ni belgilang. Bu tanlov saqlanadi. Har ikki rejimda yozuv 45 soniyada tugaydi.
3. Yordamchi tanlangan mahsulotlarni va miqdorlarni ko‘rsatadi. Ovozli buyruq tushunarli bo‘lsa, uch soniyadan keyin xarid boshlanadi. Matn maydoniga bosish avtomatik boshlashni to‘xtatadi. Tahrirdan keyin «Yig‘ishni boshlash»ni bosing. Mikrofon ostidagi klaviatura bilan ro‘yxatni to‘g‘ridan-to‘g‘ri yozish ham mumkin.
4. Aravacha javonlarga boradi, mahsulotlarni oladi va kassada to‘xtaydi. «Pauza» va «Davom etish» bilan boshqaring. «Bekor qilish» yoki `Esc` bosilganda avval olingan mahsulotlar savatda qoladi. Oxirida savatni tekshiring. Yordamchi to‘lovni amalga oshirmaydi.

O‘zbekcha nutq brauzer ichida taniladi. Yordamchi nutqni tashqi xizmatga yubormaydi. Mikrofon ishlaganda do‘kon tovushlari vaqtincha o‘chadi. Tanish davomida yozuv maydonida taxminiy matn ko‘rinadi. Yordamchi xarid uchun TinyASR tasdiqlagan matnni ishlatadi. Avtomatik rejimda Silero pauzani aniqlagach, keyingi mahsulotni aytishingiz uchun yana ikki soniya kutadi. «Ovoz» tugmasi Gapiring bilan oldindan tayyorlangan quvnoq ayol ovozidagi javoblarni boshqaradi. Klaviaturadan boshlangan xarid ovozsiz ishlaydi.

Mahsulot tanlash katalog va so‘zlar lug‘atiga asoslanadi. Masalan, «non» uchun tandir non, «olma» uchun Fudji tanlanadi. Vaznli mahsulotlar do‘kon porsiyalari bilan olinadi. 1 kg Fudji olma ikkita 0,5 kg porsiya hisoblanadi. Tuxumni «o‘nta tuxum» yoki «ikki quti tuxum» deb so‘rang. Noma’lum so‘zlar va mos kelmagan miqdorlar chiqsa, ro‘yxatni tuzating yoki faqat topilganlarini tasdiqlang.

[Nutq sinovi](http://127.0.0.1:8765/speech-check.html) sahifasida mikrofon ishlatilmaydi. «Ovozli sinov» tugmasi «Ikkita non va bir kilo olma» jumlasining tayyor audioyozuvini tinglaydi va tanilgan matnni chiqaradi. «Pauzali sinov» shu mahsulotlarni 1,5 soniyali tanaffus bilan alohida aytadi. «Yordamchini eshitish» ovoz namunasini ijro etadi.

## Kassa va savdo yo‘laklari

Bo‘limni to‘g‘ridan-to‘g‘ri ochish uchun tegishli havolani tanlang. [Kassa](http://127.0.0.1:8765/?joy=kassa), [ichimliklar yo‘lagi](http://127.0.0.1:8765/?joy=yolak), [sut bo‘limi](http://127.0.0.1:8765/?joy=sut) va [mevalar](http://127.0.0.1:8765/?joy=meva) uchun alohida ko‘rinishlar mavjud. Odatiy havola kirish joyidan boshlanadi.

Go‘sht, baliq, tayyor taom, salat va pishloqlar ochiq sovitgichlarda turadi. Non va pishiriqlarni xaridor javondan o‘zi oladi. [Ikkala kassani ko‘rish](http://127.0.0.1:8765/?joy=kassalar) uchun havolani oching. 1-kassada ayol, 2-kassada erkak xodim ishlaydi. 21 ta yashil osma paneldagi narxlar sahna yuklanganda demo katalogidan olinadi. Sariq kartochkalar odatiy narxni, to‘q sariqlari chegirmani bildiradi. Fon musiqasi odatda o‘chiq. Uni «Yordam va sozlamalar» bo‘limida qayta yoqsangiz, pastroq ovozda ijro etiladi.

`self-service.js` faylida javonlar rejasi va demo assortiment sozlangan. `rebrand.py` uni `index.html` ichiga joylaydi. Katalogdagi Havas nomli shakar, un, buxanka va qiyma qadoqlari demo uchun tayyorlangan. Haqiqiy filialdagi assortiment va narxlar farq qilishi mumkin.

## Xodimlar formasi

[Formalarni ko‘rish](http://127.0.0.1:8765/?formalar=1) uchun havolani oching. Yetti xil forma kiraverishda yonma-yon ko‘rinadi. Tor ekranda yon tomonlarga qarang yoki telefonni gorizontal tuting. [Oddiy do‘konda](http://127.0.0.1:8765/) xodimlar o‘z ish joyida turadi.

## Fayllar

Do‘konning asl renderi, modellari, katalogi va interfeysi `index.html` ichida. `brand/`, `speech/`, `assistant.css`, `assistant.mjs`, `order.mjs`, `autopilot.mjs` va `speech.mjs` shu fayl yonida turishi kerak. Logotiplar [Havas](https://havasfood.uz/en/) va [Codify](https://codify.uz/) saytlaridan olingan.

Nutqni tanish uchun TinyASR brauzerda ishlaydi. Litsenziya `speech/LICENSE-tinyasr.txt` faylida. Javoblar `speech/clips/` ichidagi to‘rtta MP3 fayldan ijro etiladi. Uchta `test-*.mp3` faqat mahalliy sinovga kerak. Gapiring Edge v2 modeli alohida `../havas-voice-tools/tts/` papkasida qoladi. Brauzer TTS modelini yuklamaydi.

## Sayt uchun paket

Cloudflare Pages uchun [tayyor paketni GitHub Releases’dan](https://github.com/xamidjonovk/havas-3d/releases/latest) olib, o‘z Pages loyihangizga Direct Upload orqali yuklang. Paket nutq modelini 25 MiB dan kichik qismlarga bo‘ladi va brauzerda ularni qayta yig‘adi.

Paketni o‘zingiz yig‘ish uchun Python 3.10+ va Node.js 22+ bilan loyiha ildizida quyidagilarni bajaring. macOS va Linux’da `python` o‘rniga `python3`, Windows’da kerak bo‘lsa `py -3` yozing.

```sh
npm --prefix tools ci
python tools/package_site.py --pages
```

Tayyor fayl `dist/Havas-3D-pages.zip` manzilida bo‘ladi. `--pages` parametrini olib tashlasangiz, model bitta faylda qoladi va `dist/Havas-3D-local-STT.zip` arxivi yaratiladi. Yangi audio tayyorlash uchun alohida mahalliy `havas-voice-tools` papkasi, Gapiring modeli, FFmpeg va Chromium kerak.

Netlify uchun faqat yangi ZIP ichidagi fayllarni sayt ildiziga joylang. `_headers` boshqa domenlarda sahifani iframe orqali ochishni va resurslarni bevosita ulashni cheklaydi. Mahalliy Python HTTP server bu sarlavhalarni qo‘llamaydi. Avvalgi `Havas-3D.zip`, butun loyiha va `havas-voice-tools` katalogini hostingga yubormang.

**Muhim.** Bu paketda brauzerga beriladigan TinyASR modeli va 3D sahna ochiq. STT modelini maxfiy saqlash zarur bo‘lsa, ushbu paketni ochiq saytga joylamang. Nutqni tanishni serverga ko‘chirish va foydalanuvchiga audio yuborilishini tushuntirish kerak bo‘ladi.

Gapiring by Gapi (https://gapi.uz), an adaptation of Kyutai Pocket TTS (https://huggingface.co/kyutai/pocket-tts), CC BY 4.0.

Asosiy matnlar uchun [Havas saytidagi Circe](https://havasfood.uz/wp-content/themes/havas/assets/css/fonts.css), narxlar va peshlavhalar uchun [Montserrat](https://fonts.google.com/specimen/Montserrat) ishlatiladi. Montserrat litsenziyasi `brand/fonts/Montserrat-LICENSE.txt` faylida. 3D sahna ichidagi yozuvlar yuklanish paytida chiziladi. Brend ranglari logotipdan olingan yashil `#356C2D` va sariq `#FADF00`. Mahsulotlar, boshqa ishlab chiqaruvchilar qadoqlari va xavfsizlik belgilarining o‘z ranglari saqlangan.

## Qayta yig‘ish

Brend o‘zgarishlari `rebrand.py` va `havas-signs.js` ichida. Tayyor `index.html` demoni ishga tushirish va paket yig‘ish uchun yetarli. Brend fayllaridan sahnani qayta yaratish uchun repozitoriydan tashqarida saqlangan `korzinka-original-snapshot.html` faylini yuqori papkaga qo‘ying va quyidagi buyruqni bajaring.

```powershell
python rebrand.py
```
