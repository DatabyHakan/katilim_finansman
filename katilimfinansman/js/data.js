/* ============================================================
   KATILIMFINANSMAN - VERİ DOSYASI
   ------------------------------------------------------------
   BU DOSYA ELLE GÜNCELLENİR. Kod bilgisi gerekmez.
   Sadece aşağıdaki sayıları değiştir, kaydet, siteyi yenile.

   rates: Vadeye göre AYLIK kâr payı oranı (%).
          Örn: 12: 3.45  ->  12 ay vadede aylık %3,45
   Bir bankayı geçici kapatmak için: aktif: false yap.
   ============================================================ */

const banksData = [
    {
        id: "kuveytturk",
        name: "Kuveyt Türk Katılım Bankası",
        aktif: true,
        rates: { 6: 3.35, 12: 3.45, 24: 3.55, 36: 3.62 }
    },
    {
        id: "vakifkatilim",
        name: "Vakıf Katılım Bankası",
        aktif: true,
        rates: { 6: 3.45, 12: 3.55, 24: 3.62, 36: 3.70 }
    },
    {
        id: "ziraatkatilim",
        name: "Ziraat Katılım Bankası",
        aktif: true,
        rates: { 6: 3.50, 12: 3.60, 24: 3.68, 36: 3.75 }
    },
    {
        id: "albaraka",
        name: "Albaraka Türk Katılım Bankası",
        aktif: true,
        rates: { 6: 3.39, 12: 3.49, 24: 3.58, 36: 3.66 }
    },
    {
        id: "turkiyefinans",
        name: "Türkiye Finans Katılım Bankası",
        aktif: true,
        rates: { 6: 3.55, 12: 3.65, 24: 3.72, 36: 3.80 }
    },
    {
        id: "emlakkatilim",
        name: "Emlak Katılım Bankası",
        aktif: true,
        rates: { 6: 3.42, 12: 3.52, 24: 3.60, 36: 3.68 }
    }
];

/* ------------------------------------------------------------
   GENEL AYARLAR
   kkdf / bsmv        : Kâr payı üzerinden alınan vergi oranları
                        (ihtiyaç finansmanında yasal oran %15 + %15)
   tahsisUcretiOrani  : Finansman tutarı üzerinden alınan
                        tahsis ücreti (binde 5 = 0.005)
   minTutar/maxTutar  : Kullanıcının girebileceği tutar sınırları
   ------------------------------------------------------------ */
const config = {
    kkdf: 0.15,
    bsmv: 0.15,
    tahsisUcretiOrani: 0.005,
    minTutar: 10000,
    maxTutar: 5000000
};
