// SUNUCU ADRESİ
const API_BASE_URL = "https://dunya-nabzi-server.onrender.com";
// ======================================
// DÜNYA NABZI - ANA SİSTEM
// ======================================

// 1. CESIUM ERİŞİM ANAHTARI
Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6IlpHTkk1VXRGX3BtRTFNMTMiLCJqdGkiOiJkYWYyMDM0OS02NzJiLTRmODEtOWIyZi1iODQ3MzQwZDgwMzAiLCJpZCI6NTU4MzA0LCJzdWIiOiJUYWxoYW4iLCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoiRHVueWEgTmFiemkgWWVuaSIsImlhdCI6MTc5NzAwNTYyM30.Pbvc02KVC5BGbzllod9cmzGiF5YwmujEtyGWMpJETxE";

// 2. 3D DÜNYA
const viewer = new Cesium.Viewer("dunya-kuresi", {
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(
        Cesium.IonImageryProvider.fromAssetId(3830183)
    ),

    terrain: Cesium.Terrain.fromWorldTerrain(),

    animation: false,
    timeline: false,
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    vrButton: false,
    infoBox: false,
    selectionIndicator: false,

    scene3DOnly: true,
    shouldAnimate: true
});
viewer.scene.screenSpaceCameraController.enableZoom = false;

// 3. GÜNEŞ IŞIĞI
viewer.clock.currentTime = Cesium.JulianDate.now();
viewer.clock.shouldAnimate = true;

viewer.scene.globe.enableLighting = true;
viewer.scene.globe.showGroundAtmosphere = true;
viewer.scene.skyAtmosphere.show = true;

// 4. GÖRÜNÜM AYARLARI
viewer.scene.backgroundColor =
    Cesium.Color.fromCssColorString("#030711");

viewer.scene.screenSpaceCameraController.enableRotate = true;
viewer.scene.screenSpaceCameraController.enableZoom = true;
viewer.scene.screenSpaceCameraController.enableTilt = true;
viewer.scene.screenSpaceCameraController.enableLook = true;

viewer.scene.screenSpaceCameraController.minimumZoomDistance = 100;
viewer.scene.screenSpaceCameraController.maximumZoomDistance = 50000000;

// 5. TÜRKİYE MERKEZLİ AÇILIŞ
viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(
        35.0,
        39.0,
        18000000
    )
});

// 6. HATA KONTROLÜ
viewer.scene.renderError.addEventListener(function (scene, error) {
    console.error("Dünya görüntüleme hatası:", error);
});

window.addEventListener("error", function (event) {
    console.error("Uygulama hatası:", event.message);
});

// ======================================
// 7. SAYFA GEÇİŞ SİSTEMİ
// ======================================

const sayfalar = {
    dunya: document.getElementById("sayfa-dunya"),
    deprem: document.getElementById("sayfa-deprem"),
    ulasim: document.getElementById("sayfa-ulasim"),
    haberler: document.getElementById("sayfa-haberler"),
    hava: document.getElementById("sayfa-hava"),
    ekonomi: document.getElementById("sayfa-ekonomi"),
};

const butonlar = {
    dunya: document.getElementById("dunya-buton"),
    deprem: document.getElementById("deprem-buton"),
    ulasim: document.getElementById("ulasim-buton"),
    haberler: document.getElementById("haberler-buton"),
    hava: document.getElementById("hava-buton"),
    ekonomi: document.getElementById("ekonomi-buton"),
};


function sayfaAc(sayfaAdi) {

    Object.values(sayfalar).forEach(function (sayfa) {
        sayfa.hidden = true;
    });

    Object.values(butonlar).forEach(function (buton) {
        buton.classList.remove("aktif");
    });

    sayfalar[sayfaAdi].hidden = false;
    butonlar[sayfaAdi].classList.add("aktif");

    if (sayfaAdi === "dunya") {
        setTimeout(function () {
            viewer.resize();
            viewer.scene.requestRender();
        }, 100);
    }

    if (sayfaAdi === "deprem") {
        depremVerileriniGetir();
    }

    if (sayfaAdi === "ulasim") {
        ucusHaritasiniHazirla();
    
        ucusVerileriniGetir();
    
        if (!ucusYenilemeZamanlayicisi) {
            ucusYenilemeZamanlayicisi = setInterval(
                ucusVerileriniGetir,
                60000
            );
        }
    }

    if (sayfaAdi === "haberler") {
        haberleriGetir();
    }

    if (sayfaAdi === "hava") {
        havaDurumunuGetir("Bursa");
    }
}


    butonlar.dunya.addEventListener("click", function () {
        sayfaAc("dunya");
    });

    butonlar.deprem.addEventListener("click", function () {
        sayfaAc("deprem");
    });

    butonlar.ulasim.addEventListener("click", function () {
        sayfaAc("ulasim");
    });

    butonlar.haberler.addEventListener("click", function () {
        sayfaAc("haberler");
    });

    butonlar.hava.addEventListener("click", function () {
        sayfaAc("hava");
    });

    butonlar.ekonomi.addEventListener("click", function () {
        sayfaAc("ekonomi");
    });



 
 // ======================================
 // DEPREM HARİTASI SİSTEMİ
 // ======================================

let depremHaritasi = null;
let depremIsaretleri = null;
let depremMarkerlari = new Map();

function depremHaritasiniHazirla() {

    if (depremHaritasi) {
        setTimeout(function () {
            depremHaritasi.invalidateSize();
        }, 200);
        return;
    }

    depremHaritasi = L.map("deprem-haritasi").setView([20, 0], 2);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap katkıcıları',
        maxZoom: 18
    }).addTo(depremHaritasi);

    depremIsaretleri = L.layerGroup().addTo(depremHaritasi);
}

// DEPREM NOKTALARINI HARİTAYA EKLE
function depremHaritayaEkle(depremler) {

    if (!depremHaritasi) {
        depremHaritasiniHazirla();
    }

    depremIsaretleri.clearLayers();
    depremMarkerlari.clear();

    depremler.forEach(function (deprem) {

        const ozellik = deprem.properties;
        const koordinat = deprem.geometry.coordinates;

        const enlem = koordinat[1];
        const boylam = koordinat[0];
        const buyukluk = ozellik.mag;
        const yer = ozellik.place || "Konum bilgisi yok";
        const derinlik = koordinat[2];

        if (buyukluk === null ||
            !Number.isFinite(enlem) ||
            !Number.isFinite(boylam)) {
            return;
        }

        let renk = "#35c982";

        if (buyukluk >= 5) {
            renk = "#ff4545";
        } else if (buyukluk >= 4) {
            renk = "#ffad32";
        }

        const boyut = Math.max(10, Math.min(30, buyukluk * 5));

        const simge = L.divIcon({
            className: "",
            html: `<div class="deprem-isaret"
                style="width:${boyut}px;height:${boyut}px;
                background:${renk};font-size:10px;">
                ${buyukluk.toFixed(1)}
            </div>`,
            iconSize: [boyut, boyut],
            iconAnchor: [boyut / 2, boyut / 2]
        });

        const tarih = new Date(ozellik.time);

        const tarihMetni = new Intl.DateTimeFormat("tr-TR", {
            dateStyle: "short",
            timeStyle: "short"
        }).format(tarih);

        const popup = `
            <div class="deprem-popup">
                <strong>${buyukluk.toFixed(1)} büyüklüğünde deprem</strong>
                <p>📍 ${yer}</p>
                <p>⬇️ Derinlik: ${Number(derinlik).toFixed(1)} km</p>
                <p>🕒 ${tarihMetni}</p>
                <a href="${ozellik.url}" target="_blank"
                   rel="noopener noreferrer">USGS detayını gör ↗</a>
            </div>
        `;

        const marker = L.marker([enlem, boylam], {
            icon: simge
        })
        .bindPopup(popup)
        .addTo(depremIsaretleri);

        // DEPREMİN İŞARETÇİSİNİ KAYDET
        depremMarkerlari.set(deprem.id, marker);

    });
}

// LİSTEDEKİ DEPREME TIKLANINCA HARİTADA GÖSTER
function haritadaDepremiGoster(depremId) {

    const marker = depremMarkerlari.get(depremId);

    if (!marker || !depremHaritasi) {
        return;
    }

    depremHaritasi.setView(marker.getLatLng(), 6, {
        animate: true
    });

    marker.openPopup();
}


// ======================================
// CANLI UÇUŞ HARİTASI SİSTEMİ
// ======================================

let ucusHaritasi = null;
let ucakIsaretleri = null;
let ucakMarkerlari = new Map();

function ucusHaritasiniHazirla() {

    if (ucusHaritasi) {
        setTimeout(function () {
            ucusHaritasi.invalidateSize();
        }, 200);
        return;
    }

    ucusHaritasi = L.map("ucus-haritasi").setView([30, 20], 2);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap katkıcıları',
        maxZoom: 18
    }).addTo(ucusHaritasi);

    ucakIsaretleri = L.layerGroup().addTo(ucusHaritasi);
}

// ======================================
// UÇAKLARI HARİTADA GÖSTER
// ======================================

let ucusYenilemeZamanlayicisi = null;

async function ucusVerileriniGetir() {

    const yukleniyor = document.getElementById("ucus-yukleniyor");
    const sayac = document.getElementById("ucak-sayisi");
    const durum = document.getElementById("ucus-durumu");
    const guncelleme = document.getElementById("ucus-guncelleme");

    try {
        durum.textContent = "Veri alınıyor";

        const cevap = await fetch(`${API_BASE_URL}/api/ucaklar`);

        if (!cevap.ok) {
            throw new Error("Sunucu hatası: " + cevap.status);
        }

        const veri = await cevap.json();
        const ucaklar = veri.states || [];

        ucakIsaretleri.clearLayers();
        ucakMarkerlari.clear();

        let eklenenUcak = 0;
        const haritaSiniri = ucusHaritasi.getBounds();

        ucaklar.forEach(function (ucak) {

            const boylam = ucak[5];
            const enlem = ucak[6];

            if (boylam === null || enlem === null) return;

            if (!haritaSiniri.contains([enlem, boylam])) return;

            if (eklenenUcak >= 1500) return;

            const cagriKodu = (ucak[1] || "Bilinmeyen uçak").trim();
            const ulke = ucak[2] || "Bilinmiyor";
            const irtifa = ucak[7];
            const hiz = ucak[9];

            const isaret = L.marker([enlem, boylam], {
                icon: L.divIcon({
                    className: "ucak-isaret",
                    html: "✈️",
                    iconSize: [28, 28],
                    iconAnchor: [14, 14]
                })
            });

            isaret.bindPopup(`
                <div class="ucus-popup">
                    <strong>✈️ ${cagriKodu}</strong>
                    <p>Ülke: ${ulke}</p>
                    <p>İrtifa: ${irtifa === null ? "Bilinmiyor" : Math.round(irtifa) + " metre"}</p>
                    <p>Hız: ${hiz === null ? "Bilinmiyor" : Math.round(hiz * 3.6) + " km/sa"}</p>
                </div>
            `);

            ucakIsaretleri.addLayer(isaret);
            ucakMarkerlari.set(ucak[0], isaret);

            eklenenUcak++;
        });

        sayac.textContent = eklenenUcak;
        durum.textContent = "Bağlandı";
        yukleniyor.style.display = "none";

        guncelleme.textContent =
            "Son güncelleme: " + new Date().toLocaleTimeString("tr-TR");

    } catch (hata) {
        console.error("Uçuş verisi hatası:", hata);
        durum.textContent = "Bağlantı hatası";
        yukleniyor.textContent = "Uçuş verileri alınamadı.";
    }
}


// ======================================
// 8. GERÇEK ZAMANLI DEPREM VERİLERİ
// ======================================

async function depremVerileriniGetir() {

    const liste = document.getElementById("deprem-listesi");
    const yukleniyor = document.getElementById("deprem-yukleniyor");
    const sayac = document.getElementById("deprem-sayisi");
    const enBuyuk = document.getElementById("deprem-en-buyuk");
    const sonKonum = document.getElementById("deprem-son-konum");
    const guncelleme = document.getElementById("deprem-guncelleme");

    yukleniyor.textContent = "🌍 Deprem verileri alınıyor...";
    yukleniyor.style.display = "block";

    try {

        const adres =
            "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

        const cevap = await fetch(adres);

        if (!cevap.ok) {
            throw new Error("Deprem servisine ulaşılamadı.");
        }

        const veri = await cevap.json();

        liste.replaceChildren();

        const depremler = veri.features || [];

        // DEPREMLERİ HARİTADA GÖSTER
        if (!document.getElementById("sayfa-deprem").hidden) {

            depremHaritayaEkle(depremler);
        };

        // TOPLAM DEPREM SAYISI
        sayac.textContent = depremler.length + " deprem";

        // EN BÜYÜK DEPREM
        const buyuklukSirali = [...depremler].sort(function (a, b) {
            return (b.properties.mag ?? -Infinity) -
                   (a.properties.mag ?? -Infinity);
        });

        if (buyuklukSirali.length > 0 &&
            buyuklukSirali[0].properties.mag !== null) {

            enBuyuk.textContent =
                buyuklukSirali[0].properties.mag.toFixed(1) + " ML";

        } else {
            enBuyuk.textContent = "Veri yok";
        }

        // SON DEPREMİN KONUMU
        if (depremler.length > 0) {

            const sonDeprem = depremler.reduce(function (son, mevcut) {
                return mevcut.properties.time > son.properties.time
                    ? mevcut
                    : son;
            });

            sonKonum.textContent =
                sonDeprem.properties.place || "Konum yok";

        } else {
            sonKonum.textContent = "Deprem yok";
        }

        if (depremler.length === 0) {
            liste.textContent =
                "Şu anda listelenecek deprem bulunamadı.";
        }

        // DEPREM KARTLARI
        depremler
            .slice()
            .sort(function (a, b) {
                return b.properties.time - a.properties.time;
            })
            .slice(0, 30)
            .forEach(function (deprem) {

                const ozellik = deprem.properties;
                const koordinat = deprem.geometry.coordinates;

                const buyukluk = ozellik.mag;
                const yer = ozellik.place || "Konum bilgisi yok";
                const derinlik = koordinat[2];

                const tarih = new Date(ozellik.time);

                const tarihMetni = new Intl.DateTimeFormat("tr-TR", {
                    dateStyle: "short",
                    timeStyle: "short"
                }).format(tarih);

                const kart = document.createElement("article");
                kart.className = "deprem-kart";

                kart.style.cursor = "pointer";

                kart.addEventListener("click", function () {
                haritadaDepremiGoster(deprem.id);

                document.getElementById("deprem-haritasi").scrollIntoView({
                behavior: "smooth",
                block: "center"
                });
                });                

                const buyuklukAlani = document.createElement("div");
                buyuklukAlani.className = "deprem-buyukluk";

                buyuklukAlani.textContent =
                    buyukluk === null ? "?" : buyukluk.toFixed(1);

                // BÜYÜKLÜĞE GÖRE RENK
                if (buyukluk >= 5) {
                    buyuklukAlani.style.background =
                        "linear-gradient(145deg, #762d2d, #351414)";
                    buyuklukAlani.style.borderColor = "#ff6868";
                    buyuklukAlani.style.color = "#ffaaaa";

                } else if (buyukluk >= 4) {
                    buyuklukAlani.style.background =
                        "linear-gradient(145deg, #72501f, #35240e)";
                    buyuklukAlani.style.borderColor = "#e5a83e";
                    buyuklukAlani.style.color = "#ffdc91";

                } else {
                    buyuklukAlani.style.background =
                        "linear-gradient(145deg, #24533f, #102b20)";
                    buyuklukAlani.style.borderColor = "#48bd83";
                    buyuklukAlani.style.color = "#9af0c2";
                }

                const detay = document.createElement("div");
                detay.className = "deprem-detay";

                const konum = document.createElement("strong");
                konum.textContent = yer;

                const bilgi = document.createElement("p");
                bilgi.textContent =
                    tarihMetni + " • Derinlik: " +
                    Number(derinlik).toFixed(1) + " km";

                const kaynak = document.createElement("a");
                kaynak.href = ozellik.url;
                kaynak.target = "_blank";
                kaynak.rel = "noopener noreferrer";
                kaynak.textContent = "USGS detayını gör ↗";

                detay.appendChild(konum);
                detay.appendChild(bilgi);
                detay.appendChild(kaynak);

                kart.appendChild(buyuklukAlani);
                kart.appendChild(detay);

                liste.appendChild(kart);
            });

        yukleniyor.style.display = "none";

        // SON GÜNCELLEME SAATİ
        guncelleme.textContent =
            "Son kontrol: " +
            new Intl.DateTimeFormat("tr-TR", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            }).format(new Date());

    } catch (hata) {

        console.error("Deprem verisi hatası:", hata);

        yukleniyor.textContent =
            "Deprem verileri alınamadı. İnternet bağlantını kontrol et.";

        yukleniyor.style.display = "block";
    }
}


// Her 60 saniyede bir verileri yenile
setInterval(depremVerileriniGetir, 60000);

// ======================================
// 9. MOBİL EKRAN DESTEĞİ
// ======================================

window.addEventListener("resize", function () {
    viewer.resize();
});

// ======================================
// HABER DETAYINI GÖSTER
// ======================================

document.getElementById("haber-geri").addEventListener("click", function () {

    document.getElementById("haber-detay").hidden = true;

    document.getElementById("haber-listesi").hidden = false;

});

function haberDetayiniAc(haber) {

    document.getElementById("haber-listesi").hidden = true;

    const detay = document.getElementById("haber-detay");
    detay.hidden = false;

    document.getElementById("haber-detay-baslik").textContent =
        haber.baslik;

    document.getElementById("haber-detay-kaynak").textContent =
        typeof haber.kaynak === "string" ? haber.kaynak : "Haber kaynağı";

    document.getElementById("haber-detay-tarih").textContent =
        haber.tarih || "Tarih bilgisi bulunamadı";

    document.getElementById("haber-detay-aciklama").textContent =
        haber.aciklama || "Bu haber için kısa açıklama bulunamadı.";

    document.getElementById("haber-orijinal-link").href =
        haber.link || "#";
}

// ======================================
// HABERLERİ EKRANA GETİR
// ======================================

async function haberleriGetir() {

    const liste = document.getElementById("haber-listesi");

    liste.innerHTML = "📰 Haberler yükleniyor...";

    try {

        const cevap = await fetch(`${API_BASE_URL}/api/haberler`);

        if (!cevap.ok) {
            throw new Error("Haberler alınamadı");
        }

        const veriler = await cevap.json();

        const kategoriler = [
            { anahtar: "turkiye", baslik: "🇹🇷 Türkiye" },
            { anahtar: "dunya", baslik: "🌍 Dünya" },
            { anahtar: "teknoloji", baslik: "💻 Teknoloji" },
            { anahtar: "ekonomi", baslik: "📊 Ekonomi" }
        ];

        liste.innerHTML = "";

        kategoriler.forEach(function (kategori) {

            const bolum = document.createElement("section");
            bolum.className = "haber-kategori";

            const baslik = document.createElement("h3");
            baslik.textContent = kategori.baslik;

            bolum.appendChild(baslik);

            (veriler[kategori.anahtar] || []).forEach(function (haber) {

                const kart = document.createElement("button");
                kart.className = "haber-kart";
                kart.type = "button";
                kart.textContent = haber.baslik;
                
                kart.addEventListener("click", function () {
                    haberDetayiniAc(haber);
                });

                bolum.appendChild(kart);
            });

            liste.appendChild(bolum);
        });

    } catch (hata) {

        console.error(hata);

        liste.textContent = "Haberler yüklenemedi. Lütfen tekrar deneyin.";
    }
}

// ======================================
// HAVA DURUMU SİSTEMİ
// ======================================


// HAVA DURUMU SİMGELERİ

function havaIkonuBul(kod) {

    if (kod === 0) return { ikon: "☀️", aciklama: "Açık" };

    if (kod === 1) return { ikon: "🌤️", aciklama: "Az bulutlu" };

    if (kod === 2) return { ikon: "⛅", aciklama: "Parçalı bulutlu" };

    if (kod === 3) return { ikon: "☁️", aciklama: "Kapalı" };

    if ([45, 48].includes(kod)) return { ikon: "🌫️", aciklama: "Sisli" };

    if ([51, 53, 55, 56, 57].includes(kod))
        return { ikon: "🌦️", aciklama: "Çiseleme" };

    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(kod))
        return { ikon: "🌧️", aciklama: "Yağmurlu" };

    if ([71, 73, 75, 77, 85, 86].includes(kod))
        return { ikon: "❄️", aciklama: "Karlı" };

    if ([95, 96, 99].includes(kod))
        return { ikon: "⛈️", aciklama: "Fırtınalı" };

    return { ikon: "🌍", aciklama: "Hava durumu" };
}

// RÜZGÂR PUSULASI

function ruzgarYonunuBul(derece) {

    const yonler = [
        "Kuzey",
        "Kuzeydoğu",
        "Doğu",
        "Güneydoğu",
        "Güney",
        "Güneybatı",
        "Batı",
        "Kuzeybatı"
    ];

    const index = Math.round((((derece % 360) + 360) % 360) / 45) % 8;

    return yonler[index];
}

async function havaDurumunuGetir(sehirParametresi = "") {

    const sehirKutusu = document.getElementById("sehir-arama");
    const sonuc = document.getElementById("hava-sonuc");

    let konum = null;
    let sehir = "";

    if (typeof sehirParametresi === "object" && sehirParametresi !== null) {
        konum = sehirParametresi;
    } else {
        sehir = sehirParametresi || sehirKutusu.value.trim();
        sehirKutusu.value = sehir;
    }

    if (!konum && !sehir) {
        sonuc.textContent = "Lütfen bir şehir adı yazın.";
        return;
    }

    sonuc.textContent = "🌍 Hava durumu verileri alınıyor...";

    try {

    // Şehir veya GPS koordinatlarını belirle

        let enlem;
        let boylam;
        let sehirAdi;
        let ulkeAdi;

        if (konum) {

            enlem = konum.enlem;
            boylam = konum.boylam;
        
            let adresVerisi = {};

            try {
                const adresCevap = await fetch(
                    "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
                    enlem +
                    "&lon=" +
                    boylam +
                    "&zoom=14&addressdetails=1&accept-language=tr"
                );

                if (adresCevap.ok) {
                    adresVerisi = await adresCevap.json();
                }
            } catch (hata) {
                console.log("Adres bilgisi alınamadı:", hata);
            }

            const adres = adresVerisi.address || {};

            const yerel = adres.neighbourhood ||
                        adres.suburb ||
                        adres.village ||
                        adres.town ||
                        adres.city_district ||
                        adres.county ||
                        "";

            const sehir = adres.city ||
                        adres.province ||
                        adres.state ||
                        "";

            sehirAdi = yerel && yerel !== sehir
                ? yerel + ", " + sehir
                : sehir || yerel || "Bulunduğun konum";

            ulkeAdi = adres.country || "";
        
        } else {

    const konumCevap = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(sehir) +
        "&count=1&language=tr&format=json"
    );

    const konumVerisi = await konumCevap.json();

    if (!konumVerisi.results || konumVerisi.results.length === 0) {
        throw new Error("Şehir bulunamadı.");
    }

    const bulunanSehir = konumVerisi.results[0];

    enlem = bulunanSehir.latitude;
    boylam = bulunanSehir.longitude;
    sehirAdi = bulunanSehir.name;
    ulkeAdi = bulunanSehir.country || "";
}

        // Hava durumu verilerini al
        const havaCevap = await fetch(
            "https://api.open-meteo.com/v1/forecast?" +
            "latitude=" + enlem +
            "&longitude=" + boylam +
            "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m" +
            "&hourly=temperature_2m,weather_code,precipitation_probability" +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset" +
            "&timezone=auto&forecast_days=7"
        );

        const havaVerisi = await havaCevap.json();

        if (!havaCevap.ok || !havaVerisi.current) {
            throw new Error("Hava durumu alınamadı.");
        }
        havaRadariniHazirla(enlem, boylam);

        const anlik = havaVerisi.current;
        const gunluk = havaVerisi.daily;

        sonuc.innerHTML = "";

        // Şehir başlığı
        const baslik = document.createElement("h2");
        baslik.textContent = "📍 " + sehirAdi +
            (ulkeAdi ? ", " + ulkeAdi : "");
        sonuc.appendChild(baslik);

        // Anlık hava durumu
        const anlikKart = document.createElement("div");
        anlikKart.className = "hava-anlik-kart";
        
        // Hava durumu simgesi
        const durumBilgisi = havaIkonuBul(anlik.weather_code);
        
        const ikon = document.createElement("div");
        ikon.className = "hava-buyuk-ikon";
        ikon.textContent = durumBilgisi.ikon;
        
        const aciklama = document.createElement("p");
        aciklama.textContent = durumBilgisi.aciklama;
        
        const sicaklik = document.createElement("h1");
        sicaklik.textContent = Math.round(anlik.temperature_2m) + "°C";

        const hissedilen = document.createElement("p");
        hissedilen.textContent =
            "Hissedilen: " + Math.round(anlik.apparent_temperature) + "°C";

        const nem = document.createElement("p");
        nem.textContent =
            "💧 Nem: %" + anlik.relative_humidity_2m;

        const ruzgar = document.createElement("p");
        const ruzgarYon = document.createElement("p");
        ruzgarYon.className = "ruzgar-yonu";
        
        const pusulaOku = document.createElement("span");
        pusulaOku.className = "pusula-ok";
        pusulaOku.textContent = "↑";
        
        pusulaOku.style.transform =
            "rotate(" + anlik.wind_direction_10m + "deg)";
        
        const yonYazisi = document.createElement("span");
        yonYazisi.textContent =
            ruzgarYonunuBul(anlik.wind_direction_10m) +
            " (" + anlik.wind_direction_10m + "°)";
        
        ruzgarYon.append(pusulaOku, yonYazisi);

        const yagis = document.createElement("p");
        yagis.textContent =
        "🌧️ Yağış ihtimali: %" +
        (gunluk.precipitation_probability_max[0] ?? 0);
        ruzgar.textContent =
            "💨 Rüzgâr: " + anlik.wind_speed_10m + " km/sa";

            anlikKart.append(
                ikon,
                aciklama,
                sicaklik,
                hissedilen,
                nem,
                ruzgar,
                ruzgarYon,
                yagis
            );

        sonuc.appendChild(anlikKart);

        // SAATLİK HAVA TAHMİNİ

const saatlikBaslik = document.createElement("h3");
saatlikBaslik.textContent = "🕒 Saatlik Hava Tahmini";
sonuc.appendChild(saatlikBaslik);

const saatlikListe = document.createElement("div");
saatlikListe.className = "saatlik-hava-listesi";

const simdikiSaat = new Date().toISOString().slice(0, 13);

const gunlukSaatleri = havaVerisi.hourly.time;

gunlukSaatleri.forEach(function (saat, i) {

    if (saat.slice(0, 13) < simdikiSaat) return;

    if (saatlikListe.children.length >= 12) return;

    const kart = document.createElement("div");
    kart.className = "saatlik-hava-kart";

    const saatYazisi = document.createElement("strong");
    saatYazisi.textContent = saat.slice(11, 16);

    const ikon = document.createElement("div");
    ikon.textContent = havaIkonuBul(
        havaVerisi.hourly.weather_code[i]
    ).ikon;

    ikon.className = "saatlik-ikon";

    const derece = document.createElement("p");
    derece.textContent =
        Math.round(havaVerisi.hourly.temperature_2m[i]) + "°C";

    const yagis = document.createElement("small");
    yagis.textContent =
        "🌧️ %" +
        (havaVerisi.hourly.precipitation_probability[i] ?? 0);

    kart.append(saatYazisi, ikon, derece, yagis);
    saatlikListe.appendChild(kart);
});

sonuc.appendChild(saatlikListe);

        // 7 günlük tahmin başlığı
        const tahminBaslik = document.createElement("h3");
        tahminBaslik.textContent = "📅 7 Günlük Hava Tahmini";

        sonuc.appendChild(tahminBaslik);

        // Günlük tahminler
        const tahminListe = document.createElement("div");
        tahminListe.className = "hava-tahmin-listesi";


        gunluk.time.forEach(function (tarih, i) {

            const kart = document.createElement("div");
            kart.className = "hava-gun-kart";
            kart.style.cursor = "pointer";

            const havaBilgisi = havaIkonuBul(gunluk.weather_code[i]);

            const havaIkonu = document.createElement("div");
            havaIkonu.className = "hava-buyuk-ikon";
            havaIkonu.textContent = havaBilgisi.ikon;

            const havaAciklama = document.createElement("p");
            havaAciklama.textContent = havaBilgisi.aciklama;
        
            const gun = document.createElement("strong");
            gun.textContent = new Date(tarih + "T12:00:00")
                .toLocaleDateString("tr-TR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long"
                });
        
            const derece = document.createElement("p");
            derece.textContent =
                "🌡️ " +
                Math.round(gunluk.temperature_2m_max[i]) + "° / " +
                Math.round(gunluk.temperature_2m_min[i]) + "°";
        
            const yagis = document.createElement("p");
            yagis.textContent =
                "🌧️ Yağış ihtimali: %" +
                (gunluk.precipitation_probability_max[i] ?? 0);
        
            const tikla = document.createElement("small");
            tikla.textContent = "🔎 Ayrıntılı tahmin için tıkla";
        
            kart.append(gun, havaIkonu, havaAciklama, derece, yagis, tikla);
        
            kart.addEventListener("click", function () {
        
                let detay = document.getElementById("gunluk-detay");
        
                if (!detay) {
                    detay = document.createElement("div");
                    detay.id = "gunluk-detay";
                    tahminListe.insertAdjacentElement("afterend", detay);
                }
        
                detay.innerHTML = "";
        
                const baslik = document.createElement("h3");
                baslik.textContent = "📅 " + gun.textContent;
                detay.appendChild(baslik);
        
                const gunes = document.createElement("p");
                gunes.textContent =
                    "🌅 Güneş doğuşu: " + gunluk.sunrise[i].slice(11, 16) +
                    " | 🌇 Güneş batışı: " + gunluk.sunset[i].slice(11, 16);
        
                detay.appendChild(gunes);
        
                const saatler = document.createElement("div");
                saatler.className = "saatlik-hava-listesi";
        
                havaVerisi.hourly.time.forEach(function (saat, j) {
        
                    if (!saat.startsWith(tarih)) return;
        
                    const bilgi = havaIkonuBul(
                        havaVerisi.hourly.weather_code[j]
                    );
        
                    const saatKart = document.createElement("div");
                    saatKart.className = "saatlik-hava-kart";
        
                    const saatYazi = document.createElement("strong");
                    saatYazi.textContent = saat.slice(11, 16);
        
                    const ikon = document.createElement("div");
                    ikon.className = "saatlik-ikon";
                    ikon.textContent = bilgi.ikon;
        
                    const aciklama = document.createElement("small");
                    aciklama.textContent = bilgi.aciklama;
        
                    const sicaklik = document.createElement("p");
                    sicaklik.textContent =
                        Math.round(havaVerisi.hourly.temperature_2m[j]) + "°C";
        
                    const yagisOlasiligi = document.createElement("small");
                    yagisOlasiligi.textContent =
                        "🌧️ %" +
                        (havaVerisi.hourly.precipitation_probability[j] ?? 0);
        
                    saatKart.append(
                        saatYazi,
                        ikon,
                        aciklama,
                        sicaklik,
                        yagisOlasiligi
                    );
        
                    saatler.appendChild(saatKart);
                });
        
                detay.appendChild(saatler);
        
                detay.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        
            tahminListe.appendChild(kart);
        });
        
        sonuc.appendChild(tahminListe);
        

    } catch (hata) {

        console.error("Hava durumu hatası:", hata);

        sonuc.textContent =
            "Hava durumu alınamadı. Şehir adını kontrol edip tekrar deneyin.";
    }
}

// Ara butonu
document.getElementById("hava-ara-buton").addEventListener("click", function () {
    havaDurumunuGetir();
});

// Enter tuşuyla arama
document.getElementById("sehir-arama").addEventListener("keydown", function (olay) {
    if (olay.key === "Enter") {
        havaDurumunuGetir();
    }
});



// TELEFONUN KONUMUNU BUL

document.getElementById("konum-buton").addEventListener("click", function () {

    const sonuc = document.getElementById("hava-sonuc");

    if (!navigator.geolocation) {
        sonuc.textContent = "Cihazınız konum özelliğini desteklemiyor.";
        return;
    }

    sonuc.textContent = "📍 Konumunuz belirleniyor...";

    navigator.geolocation.getCurrentPosition(
        function (konum) {

            const enlem = konum.coords.latitude;
            const boylam = konum.coords.longitude;

            havaDurumunuGetir({
                enlem: enlem,
                boylam: boylam
            });

        },
        function () {
            sonuc.textContent =
                "Konum alınamadı. Tarayıcıdan konum izni vermeniz gerekiyor.";
        }
    );

});





// ======================================
// CANLI HAVA HARİTASI VE KATMANLARI
// ======================================

let havaRadarHaritasi = null;
let havaRadarKatmani = null;

let havaRadarEnlem = null;
let havaRadarBoylam = null;
let havaRadarTur = "rain";
let havaRadarButonlariBaglandi = false;

async function havaRadariniHazirla(enlem, boylam, tur = "rain") {

    try {

        havaRadarEnlem = enlem;
        havaRadarBoylam = boylam;
        havaRadarTur = tur;

        // KATMAN İSİMLERİ
        const radarModAdlari = {
            rain: "Yağış",
            snow: "Kar",
            temperature: "Sıcaklık",
            wind: "Rüzgâr",
            cloud: "Bulut",
            pressure: "Basınç"
        };

        const radarLejantBasliklari = {
            rain: "🌧️ Yağış yoğunluğu",
            snow: "❄️ Kar yağışı",
            temperature: "🌡️ Sıcaklık dağılımı",
            wind: "💨 Rüzgâr yoğunluğu",
            cloud: "☁️ Bulut yoğunluğu",
            pressure: "🌍 Atmosfer basıncı"
        };

        // ÜST BİLGİ PANELİNİ GÜNCELLE
        const radarModu = document.getElementById("radar-modu");
        const radarLejantBaslik = document.getElementById("radar-lejant-baslik");
        const radarMerkez = document.getElementById("radar-merkez");

        if (radarModu) {
            radarModu.textContent = radarModAdlari[tur] || "Bilinmiyor";
        }

        if (radarLejantBaslik) {
            radarLejantBaslik.textContent =
                radarLejantBasliklari[tur] || "Harita bilgisi";
        }

        if (radarMerkez) {
            radarMerkez.textContent =
                typeof sehirAdi !== "undefined" && sehirAdi
                    ? sehirAdi
                    : "Bursa";
        }

        // HARİTAYI OLUŞTUR
        if (!havaRadarHaritasi) {

            havaRadarHaritasi = L.map("hava-radar-haritasi")
            .setView([enlem, boylam], 6);

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: "&copy; OpenStreetMap katkıcıları",
                maxZoom: 18
            }).addTo(havaRadarHaritasi);

        } else {

            havaRadarHaritasi.setView([enlem, boylam], 6);

            setTimeout(function () {
                havaRadarHaritasi.invalidateSize();
            }, 200);
        }

        // ESKİ KATMANI KALDIR
        if (havaRadarKatmani) {
            havaRadarHaritasi.removeLayer(havaRadarKatmani);
            havaRadarKatmani = null;
        }

        // KATMAN BUTONLARINI BAĞLA
        if (!havaRadarButonlariBaglandi) {

            document.querySelectorAll(".radar-katman").forEach(function (buton) {

                buton.addEventListener("click", function () {

                    document.querySelectorAll(".radar-katman").forEach(function (b) {
                        b.classList.remove("aktif");
                    });

                    this.classList.add("aktif");

                    havaRadariniHazirla(
                        havaRadarEnlem,
                        havaRadarBoylam,
                        this.dataset.tur
                    );

                });

            });

            havaRadarButonlariBaglandi = true;
        }

        // YAĞIŞ VE KAR RADARI
        if (tur === "rain" || tur === "snow") {

            const cevap = await fetch(
                "https://api.rainviewer.com/public/weather-maps.json"
            );

            if (!cevap.ok) {
                throw new Error("Radar verisi alınamadı.");
            }

            const veri = await cevap.json();
            const kareler = veri.radar.past;

            if (!kareler || kareler.length === 0) {
                throw new Error("Radar görüntüsü bulunamadı.");
            }

            const sonKare = kareler[kareler.length - 1];

            const karModu = tur === "snow" ? "1" : "0";

            havaRadarKatmani = L.tileLayer(
                veri.host + sonKare.path +
                "/256/{z}/{x}/{y}/2/1_" + karModu + ".png",
                {
                    opacity: 0.80,
                    maxNativeZoom: 7,
                    maxZoom: 18,
                    attribution: "Weather data by RainViewer"
                }
            );

        }

        // SICAKLIK, RÜZGÂR, BULUT VE BASINÇ
        else {

            const katmanlar = {
                temperature: "temp_new",
                wind: "wind_new",
                cloud: "clouds_new",
                pressure: "pressure_new"
            };

            const secilenKatman = katmanlar[tur];

            if (!secilenKatman) {
                throw new Error("Bilinmeyen harita katmanı.");
            }

            havaRadarKatmani = L.tileLayer(
                `${API_BASE_URL}/api/hava-haritasi/` +
                secilenKatman + "/{z}/{x}/{y}.png",
                {
                    opacity: 0.70,
                    maxZoom: 18,
                    attribution: "Weather data by OpenWeatherMap"
                }
            );

        }

        // YENİ KATMANI HARİTAYA EKLE
        havaRadarKatmani.addTo(havaRadarHaritasi);

        // HARITAYA TIKLAYARAK HAVA DURUMU OGREN
    if (!havaRadarHaritasi._tiklamaBaglandi) {

    havaRadarHaritasi.on("click", async function (olay) {

        const enlem = olay.latlng.lat;
        const boylam = olay.latlng.lng;

        const popup = L.popup({
            className: "hava-popup"
        })
            .setLatLng(olay.latlng)
            .setContent("🌍 Hava durumu alınıyor...")
            .openOn(havaRadarHaritasi);

        try {

            const cevap = await fetch(
                "https://api.open-meteo.com/v1/forecast?latitude=" +
                enlem +
                "&longitude=" +
                boylam +
                "&current=temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code" +
                "&hourly=precipitation_probability" +
                "&timezone=auto"
            );

            if (!cevap.ok) {
                throw new Error("Hava verisi alınamadı.");
            }

            const veri = await cevap.json();
            // TIKLANAN NOKTANIN ADRESİNİ BUL
let konumAdi = "Konum adı bulunamadı";

try {
    const adresCevap = await fetch(
        "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
        enlem +
        "&lon=" +
        boylam +
        "&zoom=14&addressdetails=1&accept-language=tr"
    );

    if (adresCevap.ok) {
        const adresVerisi = await adresCevap.json();
        const adres = adresVerisi.address || {};

        const mahalle =
            adres.neighbourhood ||
            adres.suburb ||
            adres.quarter ||
            adres.village ||
            "";

        const ilce =
            adres.city_district ||
            adres.town ||
            adres.county ||
            "";

        const sehir =
            adres.city ||
            adres.province ||
            adres.state ||
            "";

        konumAdi = [mahalle, ilce, sehir]
            .filter((yer, i, liste) =>
                yer && liste.indexOf(yer) === i
            )
            .join(", ") || adresVerisi.display_name || konumAdi;
    }

} catch (hata) {
    console.log("Konum adı alınamadı:", hata);
}
            const anlik = veri.current;
            const havaBilgisi = havaIkonuBul(anlik.weather_code);
            const yagisIhtimali =
                veri.hourly.precipitation_probability[0] ?? 0;

            popup.setContent(`
                    <div style="font-size:45px; text-align:center; margin-bottom:10px;">
                    ${havaBilgisi.ikon}
                    </div>
                    <p style="text-align:center;">${havaBilgisi.aciklama}</p>
                <div class="ucus-popup">
                    <strong>🌍 Seçilen Konum</strong>
                    <p>📍 Yer: ${konumAdi}</p>
                    <p>📍 Enlem: ${enlem.toFixed(3)}</p>
                    <p>📍 Boylam: ${boylam.toFixed(3)}</p>
                    <p>🌡️ Sıcaklık: ${anlik.temperature_2m} °C</p>
                    <p
                        style="font-size:24px; font-weight:bold; color:#f5d778; text-align:center;">🌡️ ${anlik.temperature_2m} °C
                    </p>
                    <p>💨 Rüzgâr: ${anlik.wind_speed_10m} km/sa</p>
                    <p>🌧️ Yağış: ${anlik.precipitation} mm</p>
                    <p>☔ Yağış ihtimali: %${yagisIhtimali}</p>
                </div>
            `);

        } catch (hata) {

            console.error("Konum hava durumu hatası:", hata);
            popup.setContent("Hava durumu bilgisi alınamadı.");

        }

    });

    havaRadarHaritasi._tiklamaBaglandi = true;
}

    } catch (hata) {

        console.error("Hava haritası hatası:", hata);

    }
}







// ======================================
// DÜNYA PARA ÇEVİRİCİ
// ======================================

async function paraCeviriciyiBaslat() {

    const miktarInput = document.getElementById("para-miktari");
    const kaynakSelect = document.getElementById("kaynak-para");
    const hedefSelect = document.getElementById("hedef-para");
    const sonucAlani = document.getElementById("para-sonuc");
    const guncellemeAlani = document.getElementById("kur-guncelleme");
    const degistirButonu = document.getElementById("para-degistir");

    if (!miktarInput || !kaynakSelect || !hedefSelect ||
        !sonucAlani || !degistirButonu) return;

    if (kaynakSelect.dataset.hazir === "true") return;

    kaynakSelect.dataset.hazir = "true";

    const sonucYazisi = sonucAlani.querySelector("strong");

    if (!sonucYazisi) return;

    let kurlar = {};

    const oncelikliParaBirimleri = [
        "USD", "EUR", "GBP", "CHF", "TRY",
        "JPY", "CNY", "CAD", "AUD", "NZD",
        "SEK", "NOK", "DKK", "PLN", "CZK",
        "AED", "SAR", "INR", "BRL", "SGD"
    ];

    const turkceIsimler = {
        USD: "Amerikan Doları",
        EUR: "Euro",
        GBP: "İngiliz Sterlini",
        CHF: "İsviçre Frangı",
        TRY: "Türk Lirası",
        JPY: "Japon Yeni",
        CNY: "Çin Yuanı",
        CAD: "Kanada Doları",
        AUD: "Avustralya Doları",
        NZD: "Yeni Zelanda Doları",
        SEK: "İsveç Kronu",
        NOK: "Norveç Kronu",
        DKK: "Danimarka Kronu",
        PLN: "Polonya Zlotisi",
        CZK: "Çek Korunası",
        AED: "Birleşik Arap Emirlikleri Dirhemi",
        SAR: "Suudi Arabistan Riyali",
        INR: "Hindistan Rupisi",
        BRL: "Brezilya Reali",
        SGD: "Singapur Doları"
    };

    const bayraklar = {
        USD: "🇺🇸",
        EUR: "🇪🇺",
        GBP: "🇬🇧",
        CHF: "🇨🇭",
        TRY: "🇹🇷",
        JPY: "🇯🇵",
        CNY: "🇨🇳",
        CAD: "🇨🇦",
        AUD: "🇦🇺",
        NZD: "🇳🇿",
        SEK: "🇸🇪",
        NOK: "🇳🇴",
        DKK: "🇩🇰",
        PLN: "🇵🇱",
        CZK: "🇨🇿",
        AED: "🇦🇪",
        SAR: "🇸🇦",
        INR: "🇮🇳",
        BRL: "🇧🇷",
        SGD: "🇸🇬"
    };

    // Para biriminin Türkçe adını bulur.
    function paraAdiniBul(kod, apiAdi) {

        if (turkceIsimler[kod]) {
            return turkceIsimler[kod];
        }

        try {
            const cevirici = new Intl.DisplayNames(["tr"], {
                type: "currency"
            });

            const isim = cevirici.of(kod);

            if (isim && isim !== kod) {
                return isim;
            }

        } catch (hata) {
            // Desteklenmeyen kodlarda API ismi kullanılacak.
        }

        return apiAdi || kod;
    }

    // Seçilen para birimleri arasındaki dönüşümü hesaplar.
    function sonucuGoster() {

        const miktar = Number(miktarInput.value);
        const kaynak = kaynakSelect.value;
        const hedef = hedefSelect.value;

        if (
            !kaynak ||
            !hedef ||
            miktarInput.value.trim() === "" ||
            !Number.isFinite(miktar) ||
            miktar < 0
        ) {
            sonucYazisi.textContent = "Geçerli miktar girin";
            return;
        }

        if (
            kurlar[kaynak] === undefined ||
            kurlar[hedef] === undefined
        ) {
            sonucYazisi.textContent = "Kur bulunamadı";
            return;
        }

        const donusumKuru = kurlar[hedef] / kurlar[kaynak];
        const sonuc = miktar * donusumKuru;

        sonucYazisi.textContent =
            new Intl.NumberFormat("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 4
            }).format(sonuc) + " " + hedef;
    }

    try {

        sonucYazisi.textContent = "Kurlar yükleniyor...";

        const [paraCevap, kurCevap] = await Promise.all([

            fetch("https://api.frankfurter.dev/v2/currencies"),

            fetch("https://api.frankfurter.dev/v2/rates?base=EUR")

        ]);

        if (!paraCevap.ok || !kurCevap.ok) {
            throw new Error("Kur servisine ulaşılamadı.");
        }

        const paraBirimleri = await paraCevap.json();
        const kurVerileri = await kurCevap.json();

        // EUR temel alınarak kurlar hazırlanır.
        kurlar = { EUR: 1 };

        kurVerileri.forEach(function (kayit) {

            kurlar[kayit.quote.toUpperCase()] = kayit.rate;

        });

        // Önce kuru bulunan para birimleri filtrelenir.
        const siraliParaBirimleri = paraBirimleri

            .filter(function (para) {

                const kod = (
                    para.iso_code ||
                    para.code ||
                    ""
                ).toUpperCase();

                return kod && kurlar[kod] !== undefined;

            })

            .map(function (para) {

                const kod = (
                    para.iso_code ||
                    para.code ||
                    ""
                ).toUpperCase();

                return {
                    kod: kod,
                    isim: paraAdiniBul(kod, para.name),
                    bayrak: bayraklar[kod] || "🌍"
                };

            })

            .sort(function (a, b) {

                const aIndex = oncelikliParaBirimleri.indexOf(a.kod);
                const bIndex = oncelikliParaBirimleri.indexOf(b.kod);

                if (aIndex !== -1 && bIndex !== -1) {
                    return aIndex - bIndex;
                }

                if (aIndex !== -1) return -1;
                if (bIndex !== -1) return 1;

                return a.kod.localeCompare(b.kod);

            });

        // Para seçenekleri oluşturulur.
        kaynakSelect.innerHTML = "";
        hedefSelect.innerHTML = "";

        siraliParaBirimleri.forEach(function (para) {

            const secenek1 = document.createElement("option");

            secenek1.value = para.kod;

            secenek1.textContent =
                para.bayrak + " " +
                para.isim + " (" +
                para.kod + ")";

            const secenek2 = secenek1.cloneNode(true);

            kaynakSelect.appendChild(secenek1);
            hedefSelect.appendChild(secenek2);

        });

        // Varsayılan para birimleri.
        kaynakSelect.value = "USD";
        hedefSelect.value = "TRY";

        // Kur güncelleme tarihi.
        const tarih = kurVerileri.length
            ? kurVerileri[0].date
            : "Bilinmiyor";

        if (guncellemeAlani) {

            guncellemeAlani.textContent =
                "Kur veri tarihi: " +
                tarih +
                " · Kaynak: Frankfurter";

        }

        sonucuGoster();

    } catch (hata) {

        console.error("Para çevirici hatası:", hata);

        sonucYazisi.textContent =
            "Kur verileri alınamadı. Yeniden deneyin.";

        kaynakSelect.dataset.hazir = "false";

        return;
    }

    // Kullanıcı miktarı değiştirdiğinde hesapla.
    miktarInput.addEventListener("input", sonucuGoster);

    // Kaynak para değiştiğinde hesapla.
    kaynakSelect.addEventListener("change", sonucuGoster);

    // Hedef para değiştiğinde hesapla.
    hedefSelect.addEventListener("change", sonucuGoster);

    // Para birimlerini karşılıklı değiştir.
    degistirButonu.addEventListener("click", function () {

        const eskiKaynak = kaynakSelect.value;

        kaynakSelect.value = hedefSelect.value;
        hedefSelect.value = eskiKaynak;

        sonucuGoster();

    });

}

// Para çeviriciyi başlat.
paraCeviriciyiBaslat();




 // ======================================
 // DÖVİZ PİYASASI - 19 PARA BİRİMİ
 // ======================================

 let oncekiDovizKurlari = {};

 async function dovizPiyasasiniGetir() {
     const alan = document.getElementById("doviz-verileri");
     if (!alan) return;
 
     const paraListesi = [
         { kod: "USD", isim: "Amerikan Doları", bayrak: "🇺🇸" },
         { kod: "EUR", isim: "Euro", bayrak: "🇪🇺" },
         { kod: "GBP", isim: "İngiliz Sterlini", bayrak: "🇬🇧" },
         { kod: "CHF", isim: "İsviçre Frangı", bayrak: "🇨🇭" },
         { kod: "CAD", isim: "Kanada Doları", bayrak: "🇨🇦" },
         { kod: "AUD", isim: "Avustralya Doları", bayrak: "🇦🇺" },
         { kod: "JPY", isim: "Japon Yeni", bayrak: "🇯🇵" },
         { kod: "CNY", isim: "Çin Yuanı", bayrak: "🇨🇳" },
         { kod: "SAR", isim: "Suudi Riyali", bayrak: "🇸🇦" },
         { kod: "AED", isim: "BAE Dirhemi", bayrak: "🇦🇪" },
         { kod: "KWD", isim: "Kuveyt Dinarı", bayrak: "🇰🇼" },
         { kod: "QAR", isim: "Katar Riyali", bayrak: "🇶🇦" },
         { kod: "INR", isim: "Hindistan Rupisi", bayrak: "🇮🇳" },
         { kod: "SGD", isim: "Singapur Doları", bayrak: "🇸🇬" },
         { kod: "SEK", isim: "İsveç Kronu", bayrak: "🇸🇪" },
         { kod: "NOK", isim: "Norveç Kronu", bayrak: "🇳🇴" },
         { kod: "DKK", isim: "Danimarka Kronu", bayrak: "🇩🇰" },
         { kod: "PLN", isim: "Polonya Zlotisi", bayrak: "🇵🇱" },
         { kod: "KRW", isim: "Güney Kore Wonu", bayrak: "🇰🇷" }
     ];
 
     try {
         const cevap = await fetch(`${API_BASE_URL}/api/doviz-piyasasi`);
 
         if (!cevap.ok) {
             throw new Error("Döviz verisi alınamadı.");
         }
 
         const veri = await cevap.json();
 
         if (!veri.kurlar) {
             throw new Error("Kur bilgileri bulunamadı.");
         }
 
         alan.innerHTML = "";
 
         const baslik = document.createElement("div");
         baslik.className = "doviz-piyasa-bilgi";
         baslik.innerHTML = `
             <span>1 birim para biriminin Türk lirası karşılığı</span>
             <span>Kaynak: ${veri.kaynak}</span>
         `;
         alan.appendChild(baslik);
 
         const grid = document.createElement("div");
         grid.className = "doviz-kur-grid";
 
         paraListesi.forEach(para => {
             const kur = veri.kurlar[para.kod];
             if (kur == null) return;
 
             const onceki = oncekiDovizKurlari[para.kod];
 
             let degisim = "İlk veri";
             let sinif = "degisim-sabit";
 
             if (onceki != null) {
                 if (kur > onceki) {
                     degisim = "▲ Yükseldi";
                     sinif = "degisim-yukselis";
                 } else if (kur < onceki) {
                     degisim = "▼ Düştü";
                     sinif = "degisim-dusus";
                 } else {
                     degisim = "● Değişmedi";
                 }
             }
 
             const bayat = veri.bayat?.[para.kod] === true;
 
             const kart = document.createElement("div");
             kart.className = "doviz-kur-kart";
 
             kart.innerHTML = `
                 <div class="doviz-kur-baslik">
                     <span>${para.bayrak}</span>
                     <div>
                         <strong>${para.kod}</strong>
                         <small>${para.isim}</small>
                     </div>
                 </div>
 
                 <div class="doviz-kur-deger">
                     1 ${para.kod} = ${Number(kur).toLocaleString("tr-TR", {
                         minimumFractionDigits: 2,
                         maximumFractionDigits: 4
                     })} ₺
                 </div>
 
                 <div class="${sinif}">
                     ${bayat ? "Veri güncelliği kontrol edilmeli" : degisim}
                 </div>
             `;
 
             grid.appendChild(kart);
         });
 
         alan.appendChild(grid);
 
         const zaman = veri.guncelleme
             ? new Date(veri.guncelleme).toLocaleString("tr-TR")
             : "Bilinmiyor";
 
         const altBilgi = document.createElement("div");
         altBilgi.className = "doviz-son-guncelleme";
         altBilgi.textContent =
             `Veri zamanı: ${zaman} | Kaynak gecikmesi: yaklaşık ${veri.gecikme} dakika`;
 
         alan.appendChild(altBilgi);
 
         paraListesi.forEach(para => {
             if (veri.kurlar[para.kod] != null) {
                 oncekiDovizKurlari[para.kod] = veri.kurlar[para.kod];
             }
         });
 
     } catch (hata) {
         console.error("Döviz piyasası hatası:", hata);
         alan.innerHTML = "Döviz verileri şu anda alınamıyor.";
     }
 }
 
 dovizPiyasasiniGetir();
 setInterval(dovizPiyasasiniGetir, 15 * 60 * 1000);
 



 // ======================================
 // ALTIN PİYASASI - ÇİFT KAYNAK
 // ======================================

 async function altinPiyasasiniGetir() {
    const alan = document.getElementById("altin-verileri");
    if (!alan) return;

    try {
        const cevap = await fetch(`${API_BASE_URL}/api/altin-tum`);

        if (!cevap.ok) {
            throw new Error("Altın verisi alınamadı: " + cevap.status);
        }

        const sonuc = await cevap.json();

        const ana = sonuc.anaVeri;
        const yedek = sonuc.yedekVeri;

        const anaAktif = sonuc.durum === "ana-kaynak";
        const aktifKaynak = anaAktif ? "Gramhane" : "TurkishLiraRates";

        const anaListe = ana
            ? {
                "Gram Altın (24 Ayar)": ana.ziynet_ve_diger?.["24 Ayar"],
                "Has Altın": ana.kurlar?.ALTIN,
                "Çeyrek Altın": ana.ziynet_ve_diger?.["Çeyrek (Yeni)"],
                "Yarım Altın": ana.ziynet_ve_diger?.["Yarım (Yeni)"],
                "Tam Altın": ana.ziynet_ve_diger?.["Ziynet Lira (Yeni)"],
                "22 Ayar Bilezik": ana.ziynet_ve_diger?.["22 Ayar Bilezik"],
                "14 Ayar Bilezik": ana.ziynet_ve_diger?.["14 Ayar"]
            }
            : {};

        const yedekListe = {};
        const yedekKodlar = {
            "Gram Altın (24 Ayar)": "XAU_GRAM",
            "Has Altın": "XAU_HAS",
            "Çeyrek Altın": "GOLD_CEYREK",
            "Yarım Altın": "GOLD_YARIM",
            "Tam Altın": "GOLD_TAM",
            "22 Ayar Bilezik": "GOLD_22_BILEZIK"
        };

        const yedekUrunler = yedek?.market?.gold_silver || [];

        Object.entries(yedekKodlar).forEach(([isim, kod]) => {
            yedekListe[isim] = yedekUrunler.find(u => u.code === kod);
        });

        function fiyatYaz(fiyat, yedekMi = false) {
            if (!fiyat) return "Veri yok";

            const alis = yedekMi ? fiyat.buy : fiyat.alis;
            const satis = yedekMi ? fiyat.sell : fiyat.satis;

            if (alis == null || satis == null) return "Veri yok";

            return `
                <span>${Number(alis).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })} ₺</span>
                <span>${Number(satis).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })} ₺</span>
            `;
        }

        const isimler = [
            "Gram Altın (24 Ayar)",
            "Has Altın",
            "Çeyrek Altın",
            "Yarım Altın",
            "Tam Altın",
            "22 Ayar Bilezik",
            "14 Ayar Bilezik"
        ];

        alan.innerHTML = `
            <div class="altin-kaynak-durum">
                <strong>Aktif kaynak: ${aktifKaynak}</strong>
                <span>${anaAktif ? "Ana kaynak kullanılıyor" : "Yedek kaynak kullanılıyor"}</span>
            </div>

            <div class="altin-fiyat-tablosu">
                <div class="altin-tablo-baslik">
                    <span>Altın Türü</span>
                    <span>Alış</span>
                    <span>Satış</span>
                </div>
            </div>

            <p class="altin-guncelleme"></p>

            <small class="altin-kaynak">
                Kaynaklar:
                <a href="https://api.gramhane.com/" target="_blank" rel="noopener noreferrer">Gramhane</a>
                |
                <a href="https://turkishlirarates.com/" target="_blank" rel="noopener noreferrer">TurkishLiraRates</a>
            </small>

            <p class="altin-veri-uyari">
                Yedek kaynağın güncellik durumu ayrıca kontrol edilmelidir.
            </p>
        `;

        const tablo = alan.querySelector(".altin-fiyat-tablosu");

        isimler.forEach(isim => {
            const anaFiyat = anaListe[isim];
            const yedekFiyat = yedekListe[isim];

            const kullanilan = anaAktif && anaFiyat
                ? fiyatYaz(anaFiyat)
                : fiyatYaz(yedekFiyat, true);


                const satir = document.createElement("div");
                satir.className = "altin-fiyat-satiri";
                
                satir.innerHTML = `
                    <strong>${isim}</strong>
                    ${anaAktif && anaFiyat
                        ? kullanilan
                        : `<span>${kullanilan}</span>`}
                    <button class="piyasa-grafik-btn"
                        onclick="grafikPenceresiniAc('${isim}', 'Altın geçmiş fiyat grafiği')">
                        Grafik
                    </button>
                `;
                
                tablo.appendChild(satir);
                
        });

        const zaman = anaAktif
            ? ana.meta?.tarih
            : yedek?.market?.updated;

        alan.querySelector(".altin-guncelleme").textContent =
            "Son veri zamanı: " + (zaman || "Bilinmiyor");

        if (!anaAktif) {
            alan.querySelector(".altin-veri-uyari").textContent =
                "Gramhane verisi alınamadı. Yedek kaynak kullanılıyor.";
        }

    } catch (hata) {
        console.error("Altın piyasası hatası:", hata);
        alan.innerHTML = "Altın fiyatları şu anda alınamıyor.";
    }
}


// ======================================
// PİYASA GRAFİK PENCERESİ
// ======================================

const grafikModal = document.getElementById("grafik-modal");
const grafikKapat = document.getElementById("grafik-kapat");

// ÖZEL TARİH PANELİNİ AÇIP KAPAT
const grafikTarihToggle = document.getElementById("grafik-tarih-toggle");

grafikTarihToggle.addEventListener("click", function () {
    const panel = document.querySelector(".grafik-tarih-paneli");

    panel.classList.toggle("acik");
});

let piyasaGrafik = null;

let seciliGrafikAraligi = "1y";

let seciliBaslangicTarihi = null;
let seciliBitisTarihi = null;

// Grafik dönem butonları
document.querySelectorAll(".grafik-araliklar button").forEach(buton => {
    buton.addEventListener("click", function () {

        document.querySelectorAll(".grafik-araliklar button")
            .forEach(b => b.classList.remove("aktif"));

        this.classList.add("aktif");

        seciliGrafikAraligi = this.dataset.range;

        grafikPenceresiniAc(
            document.getElementById("grafik-baslik").textContent,
            "Seçilen döneme ait altın fiyat geçmişi"
        );
    });
});


// ======================================
// ÖZEL TAKVİM SİSTEMİ
// ======================================

const takvimAySec = document.getElementById("takvim-ay-sec");
const takvimYilSec = document.getElementById("takvim-yil-sec");
const takvimTarihler = document.getElementById("takvim-tarihler");

const takvimBaslangicInput = document.getElementById("grafik-baslangic");
const takvimBitisInput = document.getElementById("grafik-bitis");

const takvimBaslangicYazi = document.getElementById("takvim-baslangic-yazi");
const takvimBitisYazi = document.getElementById("takvim-bitis-yazi");

let takvimTarihi = new Date();
takvimTarihi.setDate(1);

let takvimBaslangic = null;
let takvimBitis = null;

function tarihiYaz(tarih) {
    const yil = tarih.getFullYear();
    const ay = String(tarih.getMonth() + 1).padStart(2, "0");
    const gun = String(tarih.getDate()).padStart(2, "0");

    return `${yil}-${ay}-${gun}`;
}

function takvimYenile() {
    const yil = takvimTarihi.getFullYear();
    const ay = takvimTarihi.getMonth();

    takvimAySec.value = String(ay);
    takvimYilSec.value = String(yil);

    takvimTarihler.innerHTML = "";

    const ilkGun = new Date(yil, ay, 1);
    const sonGun = new Date(yil, ay + 1, 0);

    // Haftayı pazartesi gününden başlat
    const bosluk = (ilkGun.getDay() + 6) % 7;

    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);

    for (let i = 0; i < bosluk; i++) {
        const bos = document.createElement("span");
        takvimTarihler.appendChild(bos);
    }

    for (let gun = 1; gun <= sonGun.getDate(); gun++) {
        const tarih = new Date(yil, ay, gun);
        const tarihMetni = tarihiYaz(tarih);

        const buton = document.createElement("button");
        buton.type = "button";
        buton.textContent = gun;

        if (tarih > bugun) {
            buton.disabled = true;
        }

        if (tarihMetni === tarihiYaz(bugun)) {
            buton.classList.add("bugun");
        }

        if (
            tarihMetni === takvimBaslangic ||
            tarihMetni === takvimBitis
        ) {
            buton.classList.add("secili");
        } else if (
            takvimBaslangic &&
            takvimBitis &&
            tarihMetni > takvimBaslangic &&
            tarihMetni < takvimBitis
        ) {
            buton.classList.add("aralikta");
        }

        buton.addEventListener("click", function () {
            if (!takvimBaslangic || takvimBitis) {
                takvimBaslangic = tarihMetni;
                takvimBitis = null;
            } else if (tarihMetni < takvimBaslangic) {
                takvimBaslangic = tarihMetni;
                takvimBitis = null;
            } else {
                takvimBitis = tarihMetni;
            }

            takvimBaslangicInput.value = takvimBaslangic || "";
            takvimBitisInput.value = takvimBitis || "";

            takvimBaslangicYazi.textContent = takvimBaslangic
                ? new Date(takvimBaslangic + "T12:00:00").toLocaleDateString("tr-TR")
                : "Seçilmedi";

            takvimBitisYazi.textContent = takvimBitis
                ? new Date(takvimBitis + "T12:00:00").toLocaleDateString("tr-TR")
                : "Seçilmedi";

            takvimYenile();
        });

        takvimTarihler.appendChild(buton);
    }
}

// AY SEÇENEKLERİNİ OLUŞTUR
const ayIsimleri = [
    "Ocak", "Şubat", "Mart", "Nisan",
    "Mayıs", "Haziran", "Temmuz", "Ağustos",
    "Eylül", "Ekim", "Kasım", "Aralık"
];

ayIsimleri.forEach((ay, index) => {
    const secenek = document.createElement("option");
    secenek.value = index;
    secenek.textContent = ay;
    takvimAySec.appendChild(secenek);
});

// YIL SEÇENEKLERİNİ OLUŞTUR
const mevcutYil = new Date().getFullYear();

for (let yil = mevcutYil; yil >= 2000; yil--) {
    const secenek = document.createElement("option");
    secenek.value = yil;
    secenek.textContent = yil;
    takvimYilSec.appendChild(secenek);
}

// AY DEĞİŞTİRİLDİĞİNDE
takvimAySec.addEventListener("change", function () {
    takvimTarihi.setMonth(Number(this.value));
    takvimYenile();
});

// YIL DEĞİŞTİRİLDİĞİNDE
takvimYilSec.addEventListener("change", function () {
    takvimTarihi.setFullYear(Number(this.value));
    takvimYenile();
});

// Önceki ay
document.getElementById("takvim-onceki")
    .addEventListener("click", function () {
        takvimTarihi.setMonth(takvimTarihi.getMonth() - 1);
        takvimYenile();
    });

// Sonraki ay
document.getElementById("takvim-sonraki")
    .addEventListener("click", function () {
        takvimTarihi.setMonth(takvimTarihi.getMonth() + 1);
        takvimYenile();
    });

// Takvimi ilk kez çiz
takvimYenile();


// ÖZEL TARİH ARALIĞI
document.getElementById("grafik-tarih-uygula")
    .addEventListener("click", function () {

        const baslangic = document.getElementById("grafik-baslangic").value;
        const bitis = document.getElementById("grafik-bitis").value;

        if (!baslangic || !bitis) {
            alert("Lütfen başlangıç ve bitiş tarihlerini seç.");
            return;
        }

        if (baslangic > bitis) {
            alert("Başlangıç tarihi bitiş tarihinden sonra olamaz.");
            return;
        }

        seciliBaslangicTarihi = baslangic;
        seciliBitisTarihi = bitis;
        
        seciliGrafikAraligi = "max";
        
        document.querySelectorAll(".grafik-araliklar button")
            .forEach(b => b.classList.remove("aktif"));
        
        grafikPenceresiniAc(
            document.getElementById("grafik-baslik").textContent,
            "Seçtiğin tarih aralığına ait altın fiyatları"
        );
    });

async function grafikPenceresiniAc(baslik, aciklama) {
    document.getElementById("grafik-baslik").textContent = baslik;
    document.getElementById("grafik-aciklama").textContent = aciklama;

    grafikModal.classList.add("aktif");

    // Önceki grafiği temizle
    const grafikCanvas = document.getElementById("piyasa-grafik");

    // Canvas üzerinde kalmış eski grafiği de temizle
    const mevcutGrafik = Chart.getChart(grafikCanvas);
    
    if (mevcutGrafik) {
        mevcutGrafik.destroy();
    }
    
    piyasaGrafik = null;
    document.getElementById("grafik-aciklama").textContent =
    "Grafik verileri yükleniyor...";

    // Şimdilik altın geçmiş verisini getir
    try {
        const cevap = await fetch(
            `${API_BASE_URL}/api/altin-gecmis?range=${seciliGrafikAraligi}`,
            { cache: "force-cache" }
        );

        if (!cevap.ok) {
            throw new Error("Grafik verisi alınamadı.");
        }

        const veri = await cevap.json();

        // Özel tarih aralığına göre verileri filtrele
if (seciliBaslangicTarihi && seciliBitisTarihi) {

    veri.noktalar = veri.noktalar.filter(nokta =>
        nokta.tarih >= seciliBaslangicTarihi &&
        nokta.tarih <= seciliBitisTarihi
    );

    if (veri.noktalar.length === 0) {
        throw new Error("Seçilen tarihler arasında veri bulunamadı.");
    }
}

        // Grafik istatistiklerini hesapla
const fiyatlar = veri.noktalar.map(nokta => nokta.fiyat);

const ilkFiyat = fiyatlar[0];
const sonFiyat = fiyatlar[fiyatlar.length - 1];

const enDusuk = Math.min(...fiyatlar);
const enYuksek = Math.max(...fiyatlar);

const degisim = sonFiyat - ilkFiyat;
const yuzdeDegisim = (degisim / ilkFiyat) * 100;

const paraFormatla = fiyat =>
    Number(fiyat).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

document.getElementById("grafik-istatistikleri").innerHTML = `
    <div class="grafik-istatistik-kart">
        <span>Başlangıç Fiyatı</span>
        <strong>${paraFormatla(ilkFiyat)} TL</strong>
    </div>

    <div class="grafik-istatistik-kart">
        <span>Son Fiyat</span>
        <strong>${paraFormatla(sonFiyat)} TL</strong>
    </div>

    <div class="grafik-istatistik-kart">
        <span>En Düşük</span>
        <strong>${paraFormatla(enDusuk)} TL</strong>
    </div>

    <div class="grafik-istatistik-kart">
        <span>En Yüksek</span>
        <strong>${paraFormatla(enYuksek)} TL</strong>
    </div>

    <div class="grafik-istatistik-kart">
        <span>Toplam Değişim</span>
        <strong style="color:${degisim >= 0 ? '#35d07f' : '#ff5b5b'}">
            ${degisim >= 0 ? "+" : ""}${paraFormatla(degisim)} TL
        </strong>
    </div>

    <div class="grafik-istatistik-kart">
        <span>Yüzde Değişim</span>
        <strong style="color:${yuzdeDegisim >= 0 ? '#35d07f' : '#ff5b5b'}">
            ${yuzdeDegisim >= 0 ? "+" : ""}${yuzdeDegisim.toFixed(2)}%
        </strong>
    </div>
`;

        const ctx = document.getElementById("piyasa-grafik").getContext("2d");

        // Yeni grafik oluşturmadan önce canvas'ı kontrol et
            const canvasUzerindekiGrafik = Chart.getChart(ctx);

            if (canvasUzerindekiGrafik) {
                canvasUzerindekiGrafik.destroy();
            }

        piyasaGrafik = new Chart(ctx, {
            type: "line",
            data: {
                labels: veri.noktalar.map(nokta => nokta.tarih),
                datasets: [{
                    label: "Gram Altın (TL)",
                    data: veri.noktalar.map(nokta => nokta.fiyat),
                    borderColor: "#d4af37",
                    backgroundColor: "rgba(212,175,55,0.12)",
                    borderWidth: 2,
                    fill: true,
                    tension: 0.25,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHitRadius: 20,
                    pointHoverBackgroundColor: "#ffffff",
                    pointHoverBorderColor: "#d4af37",
                    pointHoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
            
                interaction: {
                    mode: "index",
                    intersect: false,
                    axis: "x"
                },
            
                animation: false,
            
                plugins: {
                    legend: {
                        labels: {
                            color: "#f1d477"
                        }
                    },
            
                    tooltip: {
                        enabled: true,
                        backgroundColor: "#14243b",
                        titleColor: "#f1d477",
                        bodyColor: "#ffffff",
                        borderColor: "#d4af37",
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false,
            
                        callbacks: {
                            title: function (items) {
                                if (!items.length) return "";
            
                                return new Date(
                                    items[0].label + "T12:00:00"
                                ).toLocaleDateString("tr-TR", {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric"
                                });
                            },
            
                            label: function (context) {
                                return "Gram Altın: " +
                                    Number(context.parsed.y).toLocaleString(
                                        "tr-TR",
                                        {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2
                                        }
                                    ) + " TL";
                            }
                        }
                    }
                },
            
                scales: {
                    x: {
                        ticks: {
                            color: "#91a3bb",
                            maxTicksLimit: 8
                        },
                        grid: {
                            color: "rgba(255,255,255,0.05)"
                        }
                    },
            
                    y: {
                        ticks: {
                            color: "#91a3bb"
                        },
                        grid: {
                            color: "rgba(255,255,255,0.08)"
                        }
                    }
                }
            }
        });

    } catch (hata) {
        console.error("Grafik hatası:", hata);
        document.getElementById("grafik-aciklama").textContent =
            "Grafik verileri şu anda yüklenemedi.";
    }
}

function grafikPenceresiniKapat() {
    grafikModal.classList.remove("aktif");
}

grafikKapat.addEventListener("click", grafikPenceresiniKapat);

grafikModal.addEventListener("click", function (olay) {
    if (olay.target === grafikModal) {
        grafikPenceresiniKapat();
    }
});

document.addEventListener("keydown", function (olay) {
    if (olay.key === "Escape") {
        grafikPenceresiniKapat();
    }
});


altinPiyasasiniGetir();

setInterval(altinPiyasasiniGetir, 30000);

bitcoinVerileriniGetir();

setInterval(bitcoinVerileriniGetir, 60000);





console.log("Dünya Nabzı başlatıldı.");




// ======================================
// BITCOIN PİYASASI
// ======================================

async function bitcoinVerileriniGetir() {
    const alan = document.getElementById("bitcoin-verileri");
    if (!alan) return;

    try {
        const cevap = await fetch(`${API_BASE_URL}/api/bitcoin`);

        if (!cevap.ok) {
            throw new Error("Bitcoin verisi alınamadı.");
        }

        const veri = await cevap.json();

        const btcTry = veri.try;
        const btcUsd = veri.usd;

        if (!btcTry || !btcUsd) {
            throw new Error("Bitcoin fiyat bilgisi eksik.");
        }

        const tlFormat = fiyat => Number(fiyat).toLocaleString("tr-TR", {
            style: "currency",
            currency: "TRY",
            maximumFractionDigits: 0
        });

        const usdFormat = fiyat => Number(fiyat).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 2
        });

        const degisim = Number(btcTry.price_change_percentage_24h) || 0;
        const renk = degisim >= 0 ? "#35d07f" : "#ff5b5b";

        alan.innerHTML = `
            <div>
                <small>Bitcoin / TL</small>
                <h2>${tlFormat(btcTry.current_price)}</h2>
            </div>

            <div>
                <small>Bitcoin / USD</small>
                <h3>${usdFormat(btcUsd.current_price)}</h3>
            </div>

            <p style="color:${renk}">
                24 saatlik değişim:
                ${degisim >= 0 ? "+" : ""}${degisim.toFixed(2)}%
            </p>

            <small>
                Son güncelleme:
                ${veri.guncelleme
                    ? new Date(veri.guncelleme).toLocaleTimeString("tr-TR")
                    : new Date().toLocaleTimeString("tr-TR")}
            </small>
        `;

    } catch (hata) {
        console.error("Bitcoin verisi hatası:", hata);
        alan.textContent = "Bitcoin verileri şu anda alınamıyor.";
    }
}




// ======================================
// DÜNYA NABZI - PWA SERVİS ÇALIŞANI
// ======================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(registration => {
                console.log("PWA servisi aktif:", registration.scope);
            })
            .catch(error => {
                console.error("PWA servis hatası:", error);
            });
    });
}
