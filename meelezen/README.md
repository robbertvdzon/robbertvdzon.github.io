# Meelezen

[Open Meelezen](https://robbertvdzon.github.io/meelezen/) in Safari of Chrome. De browser streamt microfoonaudio en context rechtstreeks naar Soniox voor live Nederlandse ondertiteling. Vraag vooraf toestemming aan de deelnemers. Het verbruik komt voor rekening van de eigenaar van de sleutel.

## Gebruik

- Kies **Instellingen → Soniox-sleutel** en gebruik een eigen sleutel uit de [Soniox Console](https://console.soniox.com/). Na bevestiging wordt de sleutel altijd in localStorage opgeslagen. Gebruik een eigen apparaat en normale browsermodus. Andere scripts op hetzelfde domein en mensen met toegang tot dit browserprofiel kunnen hem lezen. **Test sleutel** stuurt 0,2 seconde kunstmatige stilte naar Soniox.
- Via **QR-code tonen** kun je de sleutel naar een eigen apparaat overzetten. Gebruik daar **QR-code scannen** of **QR-code via foto lezen** en bevestig met **Opslaan**. De QR-code bevat de volledige sleutel. Het scherm sluit na een minuut, maar een foto blijft bruikbaar tot de sleutel is ingetrokken. Verwijder eventuele foto's. **Sleutel verwijderen** wist alleen de lokale kopie.
- **Start** hervat het geselecteerde gesprek. **Opnieuw** begint een nieuw gesprek en bewaart het vorige. Onder **Instellingen → Oude gesprekken** staan de starttijd, duur en het aantal verschillende sprekerlabels. Na hervatten kunnen de labels wisselen. Er worden geen stemprofielen of audio opgeslagen.
- **Kosten** toont een schatting voor de gesprekken in deze browser bij $ 0,12 per uur. De werkelijke [Soniox-kosten](https://soniox.com/pricing) hangen af van het tokengebruik. Wissen verwijdert ook de bijbehorende schatting. Voor oudere gesprekken zonder afzonderlijke opnametijden wordt de starttijd gebruikt. Nieuwe opnames worden verdeeld over de lokale kalenderdagen en maanden.
- **Context** voegt een woord of zin toe voor de volgende start. Tik op een verkeerd verstaan woord om de weergave direct te corrigeren. Onder **Instellingen → Context en sprekers** kun je de lijst aanpassen.

Tijdens het opnemen pauzeert het meescrollen zodra je omhoog scrolt. Tik bovenaan op **↓ Volgen** (op een telefoon alleen de pijl) of scrol naar beneden tot de laatste regel om weer mee te scrollen.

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

De bedieningsbalk met Start en Stop blijft boven het gesprek zichtbaar tijdens het meescrollen.
