# Meelezen

[Open Meelezen](https://robbertvdzon.github.io/meelezen/) in Safari of Chrome. De browser streamt microfoonaudio en context rechtstreeks naar Soniox voor live Nederlandse ondertiteling. Vraag vooraf toestemming aan de deelnemers. Het verbruik komt voor rekening van de eigenaar van de sleutel.

## Gebruik

- Kies **Menu → Soniox-sleutel instellen** en gebruik een eigen sleutel uit de [Soniox Console](https://console.soniox.com/). Zonder vinkje blijft de sleutel in het geheugen van de pagina. **Bewaar in deze browser** zet hem in localStorage. Andere scripts op hetzelfde domein en mensen met toegang tot dit browserprofiel kunnen hem lezen.
- Via **Soniox-sleutel wijzigen → QR-code tonen** kun je de sleutel naar een eigen apparaat overzetten. Gebruik daar **QR-code scannen** of **QR-code via foto lezen**. De QR-code bevat de volledige sleutel. Het scherm sluit na een minuut, maar een foto blijft bruikbaar tot de sleutel is ingetrokken. Verwijder eventuele foto's. **Sleutel verwijderen** wist alleen de lokale kopie.
- Start en stop met de microfoonknop. Met **Verder gaan** vul je het gesprek aan en met **+** begin je opnieuw. Gesprekken blijven in deze browser staan. Onder **Menu** kun je ze teruglezen of afzonderlijk wissen. De app bewaart geen audio. De sprekerlabels volgen de volgorde van spreken en kunnen na een hervatting wisselen.
- Tik op een verkeerd verstaan woord om de weergave direct te corrigeren. Bij een volgende start krijgt Soniox de gewenste termen en context mee. A− en A+ regelen de lettergrootte.

## Ontwikkeling

De broncode staat in `meelezen/src`. GitHub Pages publiceert de statische bestanden in `docs/meelezen` vanaf de branch `main`. Er is geen eigen backend. Node.js 22+ en npm zijn alleen nodig voor de build en tests.

Voer vanuit deze map uit met Google Chrome geïnstalleerd.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run test:browser
```

De browsertests gebruiken gesimuleerde media, een testsleutel en een lokale imitatie van Soniox. De tweede test schakelt moderne browserfuncties uit om de oudere Safari-code te testen. Test ook op de fysieke iPad bij wijzigingen aan camera of audio.

Bekijk de site lokaal met `python3 -m http.server 8080 --bind 127.0.0.1 --directory ../docs` op http://127.0.0.1:8080/meelezen/. Commit bij wijzigingen de broncode en de bijbehorende build samen. Controleer de diff en publiceer nooit een API-sleutel.

Op een iPad vraagt Meelezen bij Start, Verder gaan en Nieuw gesprek om volledig scherm als de browser dat ondersteunt. Via **Menu → Volledig scherm** kun je ook handmatig wisselen. Safari kan dit weigeren of zelf volledig scherm verlaten. De transcriptie werkt dan in een gewone tab. Volledig scherm is geen blokkade van de browserbediening.
