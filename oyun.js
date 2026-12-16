// Sayfa: basamağı çizer, dokunuş ve klavyeyi hamleye çevirir, ilerlemeyi saklar.
// Düzen ve davranış: docs/mockups/capraz-telefon-v6.html (onay 2026-12-16; mesaj soru bandında). Kurallar: web/bulmaca.js.
(function () {
  "use strict";
  const Z = window.Bulmaca, SET = window.Bulmacalar.SET;
  const KAYIT = "kelimeDunyasi.v1";
  const $ = id => document.getElementById(id);
  const app = $("app"), izgara = $("izgara"), alan = $("alan"), giris = $("giris"), serit = $("serit");
  const panel = $("panel"), karart = $("karart"), liste = $("liste");

  let no, B, d, puan, aktif, imlec, mesaj = null, kutlama = false, zamanlar = [], kareBoyu = 36, soruKare = null;
  const BOSLUK = 2;                                                                  // kareler arası (px), style.css --gap
  const YAZI = [[17, 1.25], [16, 1.25], [15, 1.25], [14, 1.25], [14, 1.1]];   // soru yazısı: bant sığana kadar küçülür

  // ---- Kayıt ----
  function kaydet() {
    try { localStorage.setItem(KAYIT, JSON.stringify({ basamak: no, puan, durum: d })); } catch (e) { /* özel gezinti: kayıt yok */ }
  }
  function yukle() {
    let x = null;
    try { x = JSON.parse(localStorage.getItem(KAYIT)); } catch (e) { x = null; }
    const n = x && Number.isInteger(x.basamak) && x.basamak >= 0 && x.basamak < SET.basamaklar.length ? x.basamak : 0;
    basamakAc(n, x && Number.isFinite(x.puan) && x.puan >= 0 ? x.puan : Z.BASLANGIC, x && x.basamak === n ? x.durum : null);
  }
  function basamakAc(n, p, kayitli) {
    no = n; puan = p; B = Z.hazirla(SET.basamaklar[n]); d = Z.kayittan(B, kayitli);
    aktif = B.sira[0]; imlec = ilkBos(aktif); mesaj = null; kutlama = false;
    zamanlar.forEach(clearTimeout); zamanlar = [];
    document.querySelectorAll(".done, .flycoin").forEach(e => e.remove());
    izgara.style.opacity = "";
    kur(); ciz(); kaydet();
    if (d.bitti) kartGoster(false);
  }

  // ---- Izgara ----
  const hucreler = {};
  function kur() {
    izgara.innerHTML = ""; for (const k in hucreler) delete hucreler[k];
    izgara.style.gridTemplateColumns = `repeat(${B.genislik}, var(--cell))`;
    const sk = B.soruKaresi ? Z.K(B.soruKaresi[0], B.soruKaresi[1]) : null;
    soruKare = null;
    for (let r = 0; r < B.yukseklik; r++) for (let c = 0; c < B.genislik; c++) {
      const k = Z.K(r, c), el = document.createElement("div");
      if (B.hucre[k]) {
        el.className = "cell l"; el.dataset.k = k;
        el.addEventListener("click", () => dokun(k));
        hucreler[k] = el;
      } else if (k === sk) {
        el.className = "cell qc"; el.id = "soruKaresi"; el.textContent = "?"; el.title = "Sorular";
        el.setAttribute("role", "button"); el.setAttribute("aria-label", "Sorular");
        el.addEventListener("click", () => { if (!d.bitti && !kutlama) panelAc(); });
        soruKare = el;
      } else el.className = "cell e";
      izgara.appendChild(el);
    }
    sigdir();
  }
  // Kare boyu: bütün satırlar görünür alana sığsın (24–38 px, mockup v6). Klavye açıkken küçültme yok, alan kayar.
  // Soru bandı sabit yükseklikte, mesaj da bandda çıkar: kare boyu oyun boyunca değişmez.
  function sigdir() {
    if (klavyeAcik()) return;
    const h = alan.clientHeight - 6, w = alan.clientWidth;
    kareBoyu = Math.max(24, Math.min(38, Math.floor((h - (B.yukseklik - 1) * BOSLUK) / B.yukseklik), Math.floor((w - 16 - (B.genislik - 1) * BOSLUK) / B.genislik)));
    app.style.setProperty("--cell", kareBoyu + "px");
  }

  const kelimeKareleri = i => Z.kelimeHucreleri(B.kelimeler[i]);
  const ilkBos = i => kelimeKareleri(i).find(k => !d.yazilan[k]) || kelimeKareleri(i)[0];

  function ciz() {
    const w = B.kelimeler[aktif], ak = new Set(kelimeKareleri(aktif));
    for (const k in hucreler) {
      const el = hucreler[k], h = d.yazilan[k] || "";
      el.innerHTML = (B.numara[k] ? `<span class="n">${B.numara[k]}</span>` : "") + h;
      el.classList.toggle("filled", !!h);
      el.classList.toggle("cur", !d.bitti && k === imlec);
      el.classList.toggle("blink", !d.bitti && k === imlec && !h);
      el.classList.toggle("word", !d.bitti && k !== imlec && ak.has(k));
      el.classList.toggle("hinted", d.ipucu.includes(k));
      el.classList.toggle("wrong", d.yanlis.includes(k));
    }
    $("baslik").textContent = "Basamak " + B.basamak;
    $("puan").querySelector(".num").textContent = puan;
    $("ipucu").classList.toggle("off", d.bitti || puan < Z.IPUCU);
    $("kontrol").classList.toggle("off", d.bitti || !Z.dolu(B, d));
    $("yon").textContent = `${w.numara} · ${w.yon === "a" ? "Soldan sağa" : "Yukarıdan aşağıya"} · ${w.cevap.length} harf`;
    $("soru").textContent = w.soru;
    serit.classList.toggle("mesaj", !!mesaj); serit.classList.toggle("bad", !!mesaj && mesaj.tur === "bad");
    $("mesajMetin").textContent = mesaj ? mesaj.metin : ""; $("mesajIsaret").textContent = mesaj && mesaj.tur === "bad" ? "!" : "i";
    if (!mesaj) soruSigdir();
    if (soruKare) soruKare.classList.toggle("gizli", d.bitti || kutlama);
    if (!panel.hidden) listeCiz();
    gorunurYap();
  }
  function gorunurYap() {
    const el = hucreler[imlec];
    if (el && klavyeAcik()) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function soyle(metin, tur) { mesaj = metin ? { metin, tur } : null; ciz(); }
  // Soru yazısı: bandın iki satırına sığana kadar küçülür (17 → 14 px)
  function soruSigdir() {
    const kutu = $("soruKutu"), q = $("soru");
    for (const [fs, lh] of YAZI) { q.style.fontSize = fs + "px"; q.style.lineHeight = lh; if (q.scrollHeight <= kutu.clientHeight) break; }
  }
  // Mesaj bandına dokununca soru geri gelir
  serit.addEventListener("click", () => { if (mesaj) { mesaj = null; ciz(); } });

  // ---- Dokunuş ve gezinti ----
  function klavyeAc() { try { giris.focus({ preventScroll: true }); } catch (e) { giris.focus(); } sifirla(); }
  function dokun(k) {
    if (d.bitti) return;
    klavyeAc();
    const ws = B.hucre[k].kelimeler;
    if (k === imlec && ws.length > 1) aktif = ws.find(i => i !== aktif);
    else if (!ws.includes(aktif)) aktif = ws.find(i => B.kelimeler[i].yon === "a") ?? ws[0];
    imlec = k; ciz();
  }
  function sec(i) { aktif = i; imlec = ilkBos(i); }
  function adim(n) {
    const j = B.sira.indexOf(aktif);
    sec(B.sira[(j + n + B.sira.length) % B.sira.length]); ciz();
  }
  $("onceki").addEventListener("click", e => { e.stopPropagation(); adim(-1); });
  $("sonraki").addEventListener("click", e => { e.stopPropagation(); adim(1); });

  // ---- Yazma ----
  function ilerle() {
    const cs = kelimeKareleri(aktif), i = cs.indexOf(imlec), sonraki = cs.slice(i + 1).find(k => !d.yazilan[k]);
    if (sonraki) imlec = sonraki; else if (i < cs.length - 1) imlec = cs[i + 1];
  }
  function harfYaz(ch) {
    const h = Z.harf(ch);
    if (!h || d.bitti || kutlama || !imlec) return;
    d = Z.yaz(B, d, imlec, h);
    if (!d.yanlis.length) mesaj = null;
    ilerle(); kaydet(); ciz(); sonra();
  }
  function geriSil() {
    if (d.bitti || kutlama || !imlec) return;
    if (d.yazilan[imlec] && !d.ipucu.includes(imlec)) d = Z.sil(B, d, imlec);
    else {
      const cs = kelimeKareleri(aktif), i = cs.indexOf(imlec);
      if (i > 0) { imlec = cs[i - 1]; d = Z.sil(B, d, imlec); }
    }
    mesaj = null; kaydet(); ciz();
  }
  // Telefon klavyesi: görünmez alana gelen her girişi yakala. Alan hep iki boşlukla dolu tutulur ki
  // boş karede silme tuşu da bir olay üretsin.
  const DOLGU = "  ";
  function sifirla() { giris.value = DOLGU; try { giris.setSelectionRange(2, 2); } catch (e) { /* bazı tarayıcılar */ } }
  giris.addEventListener("beforeinput", e => {
    if (e.inputType === "deleteContentBackward") { e.preventDefault(); geriSil(); }
    else if (e.inputType === "insertText" && e.data) { e.preventDefault(); [...e.data].forEach(harfYaz); }
  });
  giris.addEventListener("input", () => {     // iptal edilemeyen girişler (ör. Android sözcük tamamlama)
    const v = giris.value;
    if (v.length < DOLGU.length) geriSil();
    else [...v.slice(DOLGU.length)].forEach(harfYaz);
    sifirla();
  });
  document.addEventListener("keydown", e => {
    if (document.activeElement === giris || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Backspace") { e.preventDefault(); geriSil(); }
    else if (e.key.length === 1 && Z.harf(e.key)) { e.preventDefault(); harfYaz(e.key); }
  });

  // ---- Ipucu ve kontrol ----
  $("ipucu").addEventListener("click", () => {
    if (d.bitti || kutlama) return;
    const r = Z.ipucu(B, d, aktif, puan, Math.random);
    if (r.hata === "puan") return soyle("İpucu için 50 puan gerekir.");
    if (r.hata === "bos-yok") return soyle("Bu kelimede boş kare yok.");
    if (r.hata) return;
    d = r.durum; puan = r.puan; mesaj = null;
    if (imlec === r.kare) ilerle();
    kaydet(); ciz(); eksiGoster(); sonra();
  });
  $("kontrol").addEventListener("click", () => {
    if (d.bitti || kutlama) return;
    const r = Z.kontrol(B, d);
    if (r.hata) return soyle("Kontrol et, ızgara dolunca çalışır.");
    d = r.durum; kaydet(); soyle(`${d.yanlis.length} harf yanlış`, "bad");
  });
  function sonra() {
    if (!Z.dolu(B, d)) return;
    const s = Z.bitir(B, d);
    if (s) return kutla(s);
    if (!d.yanlis.length) soyle("Izgara doldu ama yanlış harfler var. Görmek için Kontrol et'e basın.");
  }
  function eksiGoster() {
    const r = $("puan").getBoundingClientRect(), f = document.createElement("div");
    f.className = "float"; f.textContent = "−" + Z.IPUCU;
    f.style.left = (r.left + r.width / 2 - 14) + "px"; f.style.top = (r.bottom + 2) + "px";
    document.body.appendChild(f);
    requestAnimationFrame(() => { f.style.transform = "translateY(26px)"; f.style.opacity = "0"; });
    setTimeout(() => f.remove(), 1000);
  }

  // ---- Sorular paneli ----
  function listeCiz() {
    const bolum = (baslik, yon) => `<h4>${baslik}</h4>` + B.sira.filter(i => B.kelimeler[i].yon === yon).map(i => {
      const w = B.kelimeler[i];
      return `<div class="it${i === aktif ? " on" : ""}${Z.kelimeDolu(B, d, i) ? " bitti" : ""}" data-i="${i}"><b>${w.numara}</b><span>${w.soru} <span class="len">(${w.cevap.length})</span></span></div>`;
    }).join("");
    liste.innerHTML = bolum("Soldan sağa", "a") + bolum("Yukarıdan aşağıya", "d");
  }
  function panelAc() { giris.blur(); listeCiz(); panel.hidden = false; karart.hidden = false; panel.scrollTop = 0; }
  function panelKapat() { panel.hidden = true; karart.hidden = true; }
  $("kapat").addEventListener("click", panelKapat);
  karart.addEventListener("click", panelKapat);
  liste.addEventListener("click", e => {
    const it = e.target.closest(".it"); if (!it) return;
    panelKapat(); sec(+it.dataset.i); klavyeAc(); ciz();
  });

  // ---- Kutlama ve bitiş kartı (mockup v4'teki gibi) ----
  function kutla(s) {
    const once = puan, kazanc = s.kazanc;
    d = s.durum; puan = once + kazanc; mesaj = null; kutlama = true; kaydet();
    giris.blur(); panelKapat(); ciz();
    $("puan").querySelector(".num").textContent = once;
    const els = Object.values(hucreler), sonra = (ms, f) => zamanlar.push(setTimeout(f, ms));
    els.forEach((el, i) => sonra(i * 12, () => el.classList.add("gold")));
    const t0 = els.length * 12 + 450, sc = $("puan").getBoundingClientRect(), tx = sc.left + 8, ty = sc.top + 2;
    els.forEach((el, i) => sonra(t0 + i * 14, () => {
      const r = el.getBoundingClientRect(), f = document.createElement("div");
      f.className = "flycoin"; f.textContent = B.hucre[el.dataset.k].harf;
      f.style.left = r.left + "px"; f.style.top = r.top + "px"; document.body.appendChild(f);
      el.classList.remove("gold"); el.classList.add("spent");
      requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${tx - r.left}px, ${ty - r.top}px) scale(.55)`; f.style.opacity = ".2"; }));
      sonra(660, () => { f.remove(); artir(once + Math.round(kazanc * (i + 1) / els.length)); });
    }));
    sonra(t0 + els.length * 14 + 800, () => kartGoster(true));
    document.addEventListener("click", atla, { capture: true });
  }
  function atla(e) { if (!kutlama) return; e.stopPropagation(); e.preventDefault(); kartGoster(true); }
  function artir(v) {
    const s = $("puan"); s.querySelector(".num").textContent = v;
    s.classList.remove("pulse"); void s.offsetWidth; s.classList.add("pulse");
  }
  function yigin(h, yan) {
    return `<div class="pile">${h.map((n, j) => `<div class="stack${j === 1 ? " mid" : ""}">${Array.from({ length: n }, (_, m) =>
      `<i class="${m === n - 1 ? "face" : ""}" style="--d:${(0.35 + yan * 0.12 + m * 0.07 + j * 0.05).toFixed(2)}s"></i>`).join("")}</div>`).join("")}</div>`;
  }
  function kartGoster(canli) {
    document.removeEventListener("click", atla, { capture: true });
    zamanlar.forEach(clearTimeout); zamanlar = []; kutlama = false;
    document.querySelectorAll(".flycoin, .done").forEach(f => f.remove());
    Object.values(hucreler).forEach(el => { el.classList.remove("gold"); el.classList.add("spent"); });
    if (canli) artir(puan); else $("puan").querySelector(".num").textContent = puan;
    izgara.style.opacity = ".55";
    const son = no === SET.basamaklar.length - 1, ipucuSayisi = d.ipucu.length;
    const kart = document.createElement("div"); kart.className = "done";
    kart.innerHTML = `<h3>Tebrikler!</h3><div class="sub">Basamak ${B.basamak} tamamlandı</div><div class="ledger">${yigin([5, 9, 4], 0)}
      <table><tr><td>Kelimeler</td><td>${B.kelimePuani}</td></tr><tr><td>Bitirme</td><td>${Z.BITIRME}</td></tr><tr class="total"><td>Kazanılan</td><td>+${B.kelimePuani + Z.BITIRME}</td></tr></table>${yigin([4, 8, 6], 1)}</div>
      ${ipucuSayisi ? `<div class="sub" style="margin-top:-8px">Bu basamakta ${ipucuSayisi} ipucu kullandınız (−${ipucuSayisi * Z.IPUCU}, alırken düşüldü)</div>` : ""}
      ${son ? `<div class="son">Başka basamak kalmadı.<br>Siz bir bulmaca canavarısınız!</div>` : `<button class="next" id="ileri">Sonraki basamak</button>`}`;
    document.body.appendChild(kart);
    requestAnimationFrame(() => requestAnimationFrame(() => kart.classList.add("show")));
    if (!son) kart.querySelector("#ileri").addEventListener("click", () => basamakAc(no + 1, puan, null));
  }

  // ---- Telefon klavyesi açılınca: sayfa görünür alana iner, ızgara kayar (kare küçülmez) ----
  // Android Chrome: index.html'deki interactive-widget=resizes-content ile sayfanın kendisi klavyenin üstüne sığar
  // (2026-12-16: bu olmadan deneme telefonunda ızgaranın altında 56 px boşluk kalıyordu; Chrome'un alt bandı kadar).
  // Bunu desteklemeyen tarayıcılarda (Safari) yükseklik elle görünür alana indirilir.
  const vv = window.visualViewport;
  let enYuksek = vv ? vv.height : window.innerHeight;
  function klavyeAcik() { return !!vv && vv.height < enYuksek - 120; }
  function gorunurAlan() {
    if (!vv) return;
    if (vv.height > enYuksek || document.activeElement !== giris) enYuksek = vv.height;   // klavye kapalıyken ölçü tazelenir
    const elle = klavyeAcik() && window.innerHeight > vv.height + 40;    // tarayıcı sayfayı kendisi küçültmediyse
    app.style.height = elle ? vv.height + "px" : "";
    app.style.transform = elle && vv.offsetTop ? `translateY(${vv.offsetTop}px)` : "";
    sigdir(); gorunurYap();
  }
  if (vv) { vv.addEventListener("resize", gorunurAlan); vv.addEventListener("scroll", gorunurAlan); }
  window.addEventListener("resize", () => { if (!klavyeAcik()) sigdir(); });

  // Sınama araçları için (tools/ui-check.mjs)
  window.__oyun = { durum: () => ({ no, puan, d, aktif: B.kelimeler[aktif].cevap, imlec, kareBoyu, kutlama, mesaj: mesaj && mesaj.metin }),
    basamak: n => basamakAc(n, puan, null),
    coz: () => { for (const k in B.hucre) d = Z.yaz(B, d, k, B.hucre[k].harf); kaydet(); ciz(); sonra(); } };

  yukle();

  // İnternetsiz çalışma: yalnız web sunucusundan açılınca (dosyadan açılınca tarayıcı izin vermez)
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
