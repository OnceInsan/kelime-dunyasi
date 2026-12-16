// Oyun mantığı: bir basamağın durumu, yazma, ipucu, kontrol, puan, kayıt. DOM'suz; tarayıcıda window.Bulmaca,
// Node'da module.exports. Kurallar: docs/PROGRESS.md kararları ve docs/mockups/capraz-telefon-v3.html.
(function (exports) {
  "use strict";
  const PUAN = n => n <= 4 ? 0 : n === 5 ? 10 : n === 6 ? 15 : n === 7 ? 20 : n === 8 ? 25 : n === 9 ? 40 : 50;
  const IPUCU = 50, BITIRME = 50, BASLANGIC = 250;
  const K = (r, c) => r + "," + c;

  function kelimeHucreleri(w) {
    return [...w.cevap].map((_, i) => K(w.satir + (w.yon === "d" ? i : 0), w.sutun + (w.yon === "a" ? i : 0)));
  }

  // Basamak verisinden ızgara: kare -> { harf, kelimeler: [sıra no] }, numaralar, soru sırası
  function hazirla(b) {
    const hucre = {}, numara = {};
    b.kelimeler.forEach((w, i) => {
      kelimeHucreleri(w).forEach((k, j) => {
        if (!hucre[k]) hucre[k] = { harf: w.cevap[j], kelimeler: [] };
        hucre[k].kelimeler.push(i);
      });
      numara[K(w.satir, w.sutun)] = w.numara;
    });
    const sira = b.kelimeler.map((w, i) => i)
      .sort((x, y) => { const a = b.kelimeler[x], c = b.kelimeler[y]; return a.yon === c.yon ? a.numara - c.numara : a.yon === "a" ? -1 : 1; });
    const kelimePuani = b.kelimeler.filter(w => !w.kisa).reduce((s, w) => s + PUAN(w.cevap.length), 0);
    return { ...b, hucre, numara, sira, kelimePuani };
  }

  function yeniDurum() { return { yazilan: {}, ipucu: [], yanlis: [], bitti: false }; }

  // Klavyeden gelen harfi ızgara harfine çevirir: Türkçe büyük harf, düzeltme işareti yok (Î → İ)
  function harf(ch) {
    if (!ch || ch.length !== 1) return null;
    const u = ch.toLocaleUpperCase("tr-TR").replace("Â", "A").replace("Î", "İ").replace("Û", "U");
    return /^[A-ZÇĞIİÖŞÜ]$/.test(u) ? u : null;
  }

  const dolu = (B, d) => Object.keys(B.hucre).every(k => d.yazilan[k]);
  const dogru = (B, d) => Object.keys(B.hucre).every(k => d.yazilan[k] === B.hucre[k].harf);
  const kelimeDolu = (B, d, i) => kelimeHucreleri(B.kelimeler[i]).every(k => d.yazilan[k]);

  // Bir kareye harf yaz (ipucuyla açılmış kare değişmez); yanlış işaretini kaldır
  function yaz(B, d, k, h) {
    if (d.bitti || !B.hucre[k] || d.ipucu.includes(k)) return d;
    const yazilan = { ...d.yazilan, [k]: h };
    return { ...d, yazilan, yanlis: d.yanlis.filter(x => x !== k) };
  }
  function sil(B, d, k) {
    if (d.bitti || d.ipucu.includes(k) || !d.yazilan[k]) return d;
    const yazilan = { ...d.yazilan }; delete yazilan[k];
    return { ...d, yazilan, yanlis: d.yanlis.filter(x => x !== k) };
  }

  // İpucu: etkin kelimenin boş karelerinden rastgele biri; önce kesişmeyenler. Puan 50'den azsa ya da boş kare yoksa olmaz.
  function ipucu(B, d, kelime, puan, rand) {
    if (d.bitti) return { hata: "bitti" };
    if (puan < IPUCU) return { hata: "puan" };
    const bos = kelimeHucreleri(B.kelimeler[kelime]).filter(k => !d.yazilan[k]);
    if (!bos.length) return { hata: "bos-yok" };
    const tek = bos.filter(k => B.hucre[k].kelimeler.length === 1), havuz = tek.length ? tek : bos;
    const k = havuz[Math.floor(rand() * havuz.length)];
    return { durum: { ...d, yazilan: { ...d.yazilan, [k]: B.hucre[k].harf }, ipucu: [...d.ipucu, k] }, puan: puan - IPUCU, kare: k };
  }

  // Kontrol et: yalnızca ızgara doluyken; yanlış kareleri işaretler
  function kontrol(B, d) {
    if (!dolu(B, d)) return { hata: "dolu-degil" };
    return { durum: { ...d, yanlis: Object.keys(B.hucre).filter(k => d.yazilan[k] !== B.hucre[k].harf) } };
  }

  // Izgara doğru dolunca basamak biter; kazanılan = kelime puanları + bitirme
  function bitir(B, d) {
    if (d.bitti || !dogru(B, d)) return null;
    return { durum: { ...d, bitti: true, yanlis: [] }, kazanc: B.kelimePuani + BITIRME };
  }

  // Kayıttan okunan durumu doğrular; bozuksa yeni durum
  function kayittan(B, x) {
    if (!x || typeof x !== "object" || typeof x.yazilan !== "object") return yeniDurum();
    const yazilan = {};
    for (const [k, h] of Object.entries(x.yazilan)) if (B.hucre[k] && harf(h) === h) yazilan[k] = h;
    const ipucu = (x.ipucu || []).filter(k => B.hucre[k] && yazilan[k] === B.hucre[k].harf);
    const yanlis = (x.yanlis || []).filter(k => B.hucre[k] && yazilan[k] && yazilan[k] !== B.hucre[k].harf);
    return { yazilan, ipucu, yanlis, bitti: !!x.bitti && dogru(B, { yazilan }) };
  }

  Object.assign(exports, { PUAN, IPUCU, BITIRME, BASLANGIC, K, kelimeHucreleri, hazirla, yeniDurum, harf, dolu, dogru,
    kelimeDolu, yaz, sil, ipucu, kontrol, bitir, kayittan });
})(typeof module !== "undefined" ? module.exports : (window.Bulmaca = {}));
