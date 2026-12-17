# Kako doprinijeti Atlasu zraka

Sve izmjene, uključujući ispravke dokumentacije, idu kroz **pull request (PR)** prema grani `main`. Nemoj slati izmjene direktno na `main`.

1. Napravi vlastitu kopiju repozitorija na GitHubu (*fork*) i kloniraj je. Ako već imaš pravo pisanja, možeš napraviti granu u ovom repozitoriju.
2. Iz najnovije verzije grane `main` napravi novu granu, npr. `git switch -c ispravka/oznake-stanica`.
3. Za lokalni pregled koristi Node.js 24.x i `npm start`. Za izmjene API-ja uredi `worker/live.mjs`. Pokreni `npm run build` i uključi ažurirani `dist/server/index.js` ako se promijenio.
4. Pripremi samo potrebne datoteke pomoću `git add`. Pregledaj `git diff --cached` i pokreni `npm test` prije commita.
5. Pošalji svoju granu na GitHub i otvori PR prema `ncatovic/sarajevo-atlas-zraka:main`. Opiši promjenu i način provjere. Za vizuelne izmjene priloži snimke prikaza na telefonu i računaru.

## Mjerenja i izvori

Za nove podatke navedi izvor, period, jedinice i uslove korištenja. Jasno razdvoji izmjerene vrijednosti od procjena modela. Zadrži postojeće oznake izvora.

## Sigurnost i licenca

Ne objavljuj tokene, ključeve, privatne postavke hostinga ili lične podatke u kodu, snimcima ekrana, prijavama problema ili PR-ovima. Sigurnosne propuste prijavi privatno održavaocu. Ako je u kartici **Security** dostupna opcija **Report a vulnerability**, koristi je.

Za svoj doprinos moraš imati pravo da ga podijeliš pod [MIT licencom](LICENSE). Za materijale drugih autora posebno navedi uslove i porijeklo.
