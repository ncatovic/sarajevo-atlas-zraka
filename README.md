# Atlas zraka · Sarajevo

Kako se mijenja koncentracija čestica kada se s Otoke popnemo 100 metara? Koliko je zraka ostalo zarobljeno u kotlini kada se na Trebeviću već razvedrilo? Atlas povezuje satna mjerenja sa sarajevskih stanica, reljef i podatke s trase žičare kako bi se te razlike mogle istražiti u pregledniku.

![3D karta Sarajevske kotline s očitanjima PM₂.₅ na Ilidži, Otoci i Bjelavama te klizačem visine](docs/atlas-zraka.jpg)

*Sarajevo, 17. decembar 2026. u 13 sati. Oznake uz stanice prikazuju satna očitanja. Boja izmaglice između njih prikazuje procjenu.*

[Pokretanje](#lokalno-pokretanje) · [Primjeri](#tri-primjera-za-istraživanje) · [Model i ograničenja](#kako-čitati-kartu) · [Izvori](#izvori-i-prava-korištenja)

## Lokalno pokretanje

Potreban je **Node.js 24.x**. Biblioteke, fontovi, teren i arhiva već su u repozitoriju. Za lokalni rad nisu potrebni dodatni paketi ni API ključ.

```bash
git clone https://github.com/ncatovic/sarajevo-atlas-zraka.git
cd sarajevo-atlas-zraka
npm start
```

Otvori [http://127.0.0.1:4173](http://127.0.0.1:4173). Za drugi port postavi varijablu okruženja `PORT`. Za najnovija očitanja potrebna je internetska veza. Ugrađena arhiva i karta rade i kada FHMZ nije dostupan.

## Na telefonu

Karta i klizač visine ostaju na ekranu. Dodirni oznaku stanice za detalje, a vrijeme u zaglavlju za prikaz ili skrivanje vremenske trake. Dugme za reprodukciju pokreće i zaustavlja animaciju. Izbornik s tri crte otvara datum, slojeve karte, profil zraka i arhivu.

Oznaka **≈** uz broj označava procjenu između dva satna očitanja ili na odabranoj visini iznad tla.

## Tri primjera za istraživanje

| Datum i mjesto | Šta uraditi | Šta posmatrati |
| --- | --- | --- |
| 18. 12. 2024. · Otoka | Izaberi PM₂.₅ i pomjeri vrijeme na 21 h. | Na Otoci je izmjereno 476,5 µg/m³, a na Ilidži 342,8 µg/m³. Uporedi profile na +100 i +300 m. |
| 17. 1. 2024. · Otoka | Pokreni animaciju od 10 do 15 h. U odjeljku **Šta pomaže?** odaberi **Prirodni vjetar**. | PM₂.₅ je pao sa 123,2 na 3,1 µg/m³. Vjetar je ojačao, ali sama mjerenja ne izdvajaju njegov doprinos od ostalih utjecaja. |
| 7. i 9. 1. 2020. · Bistrik – Vidikovac | Otvori **Žičara 2020.** i izaberi svaki datum zasebno. | Uporedi koncentracije na istoj nadmorskoj visini. Zagađeni sloj se u ova dva termina protezao do različitih visina. |

Za rotaciju i nagib povuci kartu. Za pomjeranje drži **Shift** dok povlačiš ili koristi dva prsta. Zumiraj točkićem ili približavanjem i razmicanjem prstiju. **Šira karta** obuhvata približno 39 × 35 km. **Fokus na Sarajevo** vraća pogled na grad.

## Kako čitati kartu

- **Mjerenja pri tlu** dolaze s Otoke, Ilidže, Saraj Polja, Bjelava i Vijećnice. Ivan Sedlo služi za regionalno poređenje. Dostupnost zavisi od stanice, materije i datuma. Crtica znači da nedostaje podatak.
- **Procjene između stanica** koriste težine obrnuto proporcionalne kvadratu udaljenosti. Izmaglica prema rubovima karte postepeno nestaje zbog ograničenog obuhvata mjerenja. Iz toga se ne može zaključiti da je zrak tamo čist.
- **Visinski profil PM₂.₅** zavisi od izabranog scenarija. Plitka i duboka inverzija koriste oblike profila iz januara 2020. Izmiješan zrak pretpostavlja jednaku koncentraciju po visini. Arhiva prizemnih stanica ne otkriva koji je profil vrijedio u pojedinom satu.
- **Žičara 2020.** prikazuje šest zasebnih termina s osam mjernih visina između približno 585 i 1.165 m n. v. Vrijednosti su približno očitane s objavljenog grafikona. Animirani prijelazi između termina su ilustrativni.
- **Reljef 2,5×** naglašava nagibe. Odaberi **1×** za prirodne proporcije. Prikazane visine i koncentracije ostaju iste.
- **Šta pomaže?** povezuje odabrani datum i sat s mjerenjima vjetra i proračunima za grijanje i ventilatore. Proračuni zavise od pretpostavki. Njihov rezultat ne predstavlja izmjereni učinak intervencije.

Atlas prikazuje PM₂.₅, PM₁₀, NO₂, O₃, SO₂, CO, benzen i H₂S. Krupnija frakcija čestica procjenjuje se razlikom PM₁₀ i PM₂.₅. Jedinica je µg/m³, osim za CO koji je prikazan u mg/m³. Visinski klizač dostupan je za PM₂.₅.

## Arhiva i osvježavanje

Ugrađena arhiva pokriva period od 1. januara 2014. do 17. decembra 2026. u 13 h, uz praznine u mjerenjima. Vrijeme označava kraj mjernog sata po lokalnom vremenu u Sarajevu. Za ranije godine probaj PM₁₀ ako PM₂.₅ nedostaje.

Pri otvaranju i svakih 15 minuta dok je stranica vidljiva, aplikacija provjerava nove satne podatke preko `GET /api/sati`. Validirana očitanja imaju prednost nad privremenim. Osvježavanje ne mijenja datoteke u repozitoriju. Iz odjeljka **Arhiva** moguće je izvesti odabrani dan u CSV.

[Šest izdvojenih dana](dist/client/arhiva/epizode.csv) · [Podaci za poređenje vjetra i čestica](dist/client/arhiva/vjetar.csv)

## Razvoj

| Putanja | Namjena |
| --- | --- |
| [dist/client](dist/client/) | HTML, CSS, JavaScript, 3D karta, teksture, teren, objekti i arhiva |
| [atlas.js](dist/client/atlas.js) | Kamera, WebGL, prikaz zagađenja, animacija vremena i kontrole |
| [software.js](dist/client/software.js) | Pojednostavljeni prikaz bez WebGL-a |
| [archive.js](dist/client/archive.js) | Učitavanje godišnjih zapisa, satna mjerenja i prosjeci |
| [worker/live.mjs](worker/live.mjs) | Dohvat i spajanje podataka FHMZ-a |
| [local.mjs](local.mjs) | Lokalni HTTP server za kartu i API |

`npm test` provjerava lokalni server, učitavanje svih godišnjih arhiva, poznata očitanja i spajanje privremenih podataka s validiranim. Test radi bez pristupa FHMZ-u.

`npm run build` ponovo generiše [dist/server/index.js](dist/server/index.js) iz HTML-a i izvornog koda Workera. Za vlastiti hosting posluži statičke datoteke iz `dist/client` i poveži `/api/sati` s Workerom na istoj domeni. Statički hosting bez API-ja podržava samo ugrađenu arhivu. Privatna konfiguracija hostinga nije uključena.

## Objava na Vercelu

Uvezi repozitorij s granom `main` i ostavi korijenski direktorij projekta na `./`. Za **Framework Preset** odaberi **Other**. [vercel.json](vercel.json) pokreće `npm run build` i objavljuje samo `dist/client`. Konfiguracija koristi Node.js 24.x. Nisu potrebne varijable okruženja.

[api/sati.js](api/sati.js) učitava podatke preko istog modula kao lokalni server. Nakon objave provjeri da se na `/` otvara karta i da `/api/sati` vraća JSON s poljima `records`, `weather` i `asOf`. Ako FHMZ nije dostupan, API vraća status 503, a karta nastavlja koristiti ugrađenu arhivu.

## Sigurnost

Atlas koristi javna mjerenja FHMZ-a bez API ključa. Sve u direktoriju `dist/client` dostupno je pregledniku. Pristupne podatke za eventualne nove izvore čuvaj u postavkama servera i koristi ih samo u Workeru.

Nakon `git add` pokreni `npm test`. U kloniranom repozitoriju test provjerava putanje i sadržaj pripremljen za commit, uključujući generisani kod. Prepoznaje česte obrasce pristupnih podataka, ali ne može otkriti svaku tajnu. Prije slanja pregledaj i `git diff --cached`.

## Licenca i doprinosi

Slobodno podijeli, izmijeni ili koristi izvorni kod Atlasa i njegovu dokumentaciju, uključujući u komercijalnim projektima. Zadrži obavijest o autorskim pravima i tekst [MIT licence](LICENSE) u kopijama i značajnim dijelovima koda.

Arhiva mjerenja, satelitski snimci, podaci o reljefu, objekti, kartografski podaci, fontovi i biblioteke drugih autora zadržavaju svoje uslove korištenja. Pri dijeljenju karte i snimaka ekrana sačuvaj oznake izvora navedene ispod.

Izmjene prihvatamo **isključivo putem pull requesta** prema grani `main`. U [uputama za doprinos](CONTRIBUTING.md) opisani su postupak, provjere i način prijave sigurnosnog problema.

## Izvori i prava korištenja

- [FHMZ FBiH](https://zrak.fhmzbih.gov.ba/rpt_data_pollutant.htm) · [satna očitanja](https://zrak.fhmzbih.gov.ba/rpt_data_at.htm) · [meteorološki podaci](https://zrak.fhmzbih.gov.ba/meteo_data.htm)
- [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/request/download.phtml) · izvještaji METAR za aerodrom Sarajevo, LQSA
- [Mašić, 2024, Atmosphere 15(7), 798](https://doi.org/10.3390/atmos15070798) · vertikalni profili, slika 15
- [Copernicus Sentinel-2](https://dataspace.copernicus.eu/) · sadrži izmijenjene podatke Copernicus Sentinel (2025). Snimak od 20. septembra 2025. koristi se za sve datume.
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · [izvori visinskih podataka](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
- © [OpenStreetMap saradnici](https://www.openstreetmap.org/copyright), putem [OpenFreeMap](https://openfreemap.org/) i [OpenMapTiles](https://openmaptiles.org/)
- [Three.js](dist/client/LICENSE) i [fflate](dist/client/fflate-license.txt) koriste licencu MIT. [Manrope](dist/client/font-license.txt) koristi SIL Open Font License.

Za dalju upotrebu podataka, snimaka i biblioteka vrijede uslovi pojedinačnih izvora.
