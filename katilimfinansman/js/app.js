/* ============================================================
   KATILIMFINANSMAN - UYGULAMA MOTORU (app.js)
   Bu dosyaya normalde dokunman gerekmez.
   Oran güncellemeleri için: js/data.js
   ============================================================ */

/* ---------- YARDIMCI FONKSİYONLAR ---------- */

// TL formatlama: 131980 -> "131.980 TL"
function tl(sayi) {
    return Math.round(sayi).toLocaleString("tr-TR") + " TL";
}

// Yüzde formatlama: 3.45 -> "%3,45"
function yuzde(sayi, basamak = 2) {
    return "%" + sayi.toLocaleString("tr-TR", {
        minimumFractionDigits: basamak,
        maximumFractionDigits: basamak
    });
}

/* ---------- MENÜ KONTROLLERİ ---------- */

function toggleMenu() {
    document.getElementById("sidebar").classList.toggle("active");
    document.getElementById("overlay").classList.toggle("active");
}

function toggleCategory(id) {
    document.getElementById(id).classList.toggle("hidden");
}

/* ---------- HESAPLAMA MOTORU ----------
   Mantık:
   1) Bankanın ilan ettiği kâr payı oranı SAF orandır, ekranda o görünür.
   2) Taksit hesaplanırken oranın üzerine KKDF (%15) + BSMV (%15)
      eklenir -> brüt oran = saf oran x 1,30 (bankaların fiili yöntemi).
   3) Taksit, brüt aylık oranla anüite formülüyle bulunur.
   4) Toplam finansman maliyeti (taksitler - anapara) geriye doğru
      net kâr payı + KKDF + BSMV olarak ayrıştırılır.
   5) Tahsis ücreti (tutar x binde 5) toplam geri ödemeye eklenir.
------------------------------------------------ */

function hesaplaBanka(bank, tutar, vade) {
    const safOran = bank.rates[vade];            // ilan edilen aylık oran (%)
    if (safOran === undefined) return null;      // bu vadede oran girilmemiş

    const vergiCarpani = 1 + config.kkdf + config.bsmv;   // 1,30
    const brutAylik = (safOran / 100) * vergiCarpani;     // taksite giren oran

    // Anüite (eşit taksit) formülü
    const buyume = Math.pow(1 + brutAylik, vade);
    const taksit = tutar * (brutAylik * buyume) / (buyume - 1);

    const toplamTaksit = taksit * vade;
    const maliyet = toplamTaksit - tutar;        // toplam finansman maliyeti

    // Maliyeti bileşenlerine ayır: maliyet = netKar x (1 + kkdf + bsmv)
    const netKarPayi = maliyet / vergiCarpani;
    const kkdfTutari = netKarPayi * config.kkdf;
    const bsmvTutari = netKarPayi * config.bsmv;

    const tahsisUcreti = tutar * config.tahsisUcretiOrani;
    const toplamGeriOdeme = toplamTaksit + tahsisUcreti;  // HER ŞEY DAHİL

    return {
        id: bank.id,
        name: bank.name,
        safOran: safOran,
        taksit: taksit,
        anapara: tutar,
        netKarPayi: netKarPayi,
        kkdfTutari: kkdfTutari,
        bsmvTutari: bsmvTutari,
        tahsisUcreti: tahsisUcreti,
        toplamGeriOdeme: toplamGeriOdeme
    };
}

/* ---------- DONUT GRAFİK ----------
   Kütüphanesiz, CSS conic-gradient ile çizilir.
   Dilimler toplam geri ödeme içindeki paylardır.
------------------------------------------------ */

const dilimRenkleri = {
    anapara: "#002f6c",
    karPayi: "#2e7d32",
    kkdf: "#f9a825",
    bsmv: "#e53935",
    tahsis: "#78909c"
};

function donutOlustur(sonuc) {
    const toplam = sonuc.toplamGeriOdeme;
    const dilimler = [
        { ad: "Anapara",       tutar: sonuc.anapara,      renk: dilimRenkleri.anapara },
        { ad: "Kâr Payı (Net)", tutar: sonuc.netKarPayi,  renk: dilimRenkleri.karPayi },
        { ad: "KKDF",          tutar: sonuc.kkdfTutari,   renk: dilimRenkleri.kkdf },
        { ad: "BSMV",          tutar: sonuc.bsmvTutari,   renk: dilimRenkleri.bsmv },
        { ad: "Tahsis Ücreti", tutar: sonuc.tahsisUcreti, renk: dilimRenkleri.tahsis }
    ];

    // conic-gradient dilimlerini kümülatif yüzdeyle kur
    let birikim = 0;
    const parcalar = dilimler.map(d => {
        const bas = birikim;
        birikim += (d.tutar / toplam) * 100;
        return `${d.renk} ${bas.toFixed(2)}% ${birikim.toFixed(2)}%`;
    });

    const grafikHTML = `
        <div class="donut-chart" style="background: conic-gradient(${parcalar.join(", ")});">
            <div class="donut-hole">
                <span class="donut-hole-label">Toplam</span>
                <span class="donut-hole-value">${tl(toplam)}</span>
            </div>
        </div>`;

    const legendHTML = dilimler.map(d => {
        const pay = (d.tutar / toplam) * 100;
        return `
        <div class="legend-row">
            <span class="legend-dot" style="background:${d.renk}"></span>
            <span class="legend-name">${d.ad}</span>
            <span class="legend-value">${tl(d.tutar)} <small>(${yuzde(pay, 1)})</small></span>
        </div>`;
    }).join("");

    return `
        <div class="detail-flex">
            ${grafikHTML}
            <div class="detail-legend">${legendHTML}</div>
        </div>`;
}

/* ---------- DETAY PANELİ AÇ/KAPA ---------- */

function toggleDetail(bankId) {
    const panel = document.getElementById("detail-" + bankId);
    const btn = document.getElementById("detail-btn-" + bankId);
    const acik = panel.classList.toggle("open");
    btn.innerHTML = acik ? "Detayı Gizle &#9650;" : "Detaylandır &#9660;";
}

/* ---------- ANA RENDER FONKSİYONU ---------- */

function calculateRates() {
    const amountInput = document.getElementById("amountInput");
    const uyari = document.getElementById("amount-warning");
    let tutar = parseFloat(amountInput.value);
    const vade = parseInt(document.getElementById("expirySelect").value);
    const container = document.getElementById("bank-list-container");

    // --- Doğrulama ---
    if (isNaN(tutar) || tutar < config.minTutar || tutar > config.maxTutar) {
        uyari.style.display = "block";
        uyari.textContent = "Lütfen " + tl(config.minTutar) + " ile " +
                          tl(config.maxTutar) + " arasında bir tutar girin.";
        container.innerHTML = "";
        document.getElementById("hero-title").textContent =
            "İhtiyaç Finansmanı Kâr Payı Oranları";
        document.getElementById("list-title").textContent =
            "Karşılaştırma için geçerli bir tutar girin";
        return;
    }
    uyari.style.display = "none";

    // --- Başlıkları güncelle ---
    const tutarYazi = tutar.toLocaleString("tr-TR") + " TL";
    document.getElementById("hero-title").textContent =
        `${tutarYazi} ${vade} Ay Vadeli İhtiyaç Finansmanı Kâr Payı Oranları`;
    document.getElementById("list-title").textContent =
        `${tutarYazi} ${vade} Ay Vadeli İhtiyaç Finansmanları`;

    // --- Hesapla ve toplam geri ödemeye göre ucuzdan pahalıya sırala ---
    const sonuclar = banksData
        .filter(b => b.aktif)
        .map(b => hesaplaBanka(b, tutar, vade))
        .filter(s => s !== null)
        .sort((a, b) => a.toplamGeriOdeme - b.toplamGeriOdeme);

    // --- Kartları bas ---
    container.innerHTML = sonuclar.map((s, i) => `
        <div class="bank-card-wrapper">
            <div class="bank-card">
                <div class="bank-name">
                    ${i === 0 ? '<span class="best-badge">EN UYGUN</span>' : ""}
                    ${s.name}
                </div>
                <div>
                    <div class="bank-info-title">Kâr Payı Oranı</div>
                    <div class="bank-info-value bank-profit">${yuzde(s.safOran)}</div>
                </div>
                <div>
                    <div class="bank-info-title">Aylık Taksit</div>
                    <div class="bank-info-value">${tl(s.taksit)}</div>
                </div>
                <div>
                    <div class="bank-info-title">Toplam Geri Ödeme</div>
                    <div class="bank-info-value">${tl(s.toplamGeriOdeme)}</div>
                    <div class="all-inclusive-note">vergi ve masraflar dahil</div>
                </div>
                <div style="text-align: right;">
                    <button class="apply-btn">Başvur</button>
                </div>
            </div>
            <button class="detail-toggle" id="detail-btn-${s.id}"
                    onclick="toggleDetail('${s.id}')">Detaylandır &#9660;</button>
            <div class="detail-panel" id="detail-${s.id}">
                ${donutOlustur(s)}
            </div>
        </div>
    `).join("");
}

/* ---------- SAYFA AÇILIŞI ---------- */

function baslat() {
    // Güncellenme tarihi
    const d = new Date();
    document.getElementById("current-date").textContent =
        "Güncellenme Tarihi: " + d.getDate() + "." + (d.getMonth() + 1) + "." + d.getFullYear();

    // İlk hesaplama
    calculateRates();
}

// Script ne zaman yüklenirse yüklensin güvenli açılış
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", baslat);
} else {
    baslat();
}
