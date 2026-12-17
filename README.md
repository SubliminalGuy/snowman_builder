# Schneearm-Schneemann

Eine kleine Website, auf der man den „Do it Yourself Schneearm-Schneemann“ aus dem Bastelbogen (`DIY_Schneemann_Bastelset.pdf`) mit der Maus zusammenbaut.

Zieh die Teile (Schneekugel, Kopf, zwei Arme, Karotte, zwei Augen) aus der Kiste in den Schnee. Ein Teil verschiebst du, indem du es ziehst. Drehen geht mit dem runden Griff oder dem Mausrad (mit gedrückter Umschalttaste fein bzw. in 15°-Schritten). Zieh ein Teil zurück in die Kiste, um es zu entfernen. Tastatur: Pfeiltasten verschieben, `R` dreht, `Entf` entfernt das ausgewählte Teil.

Knöpfe: Beispiel zeigen, automatisch bauen lassen, den Schneemann als PNG speichern oder neu anfangen. Der aktuelle Schneemann bleibt im Browser gespeichert.

## Starten

Eine statische Website ohne Build-Schritt. Öffne `index.html` oder starte einen kleinen Server im Ordner:

```sh
python3 -m http.server 8000
```

und rufe http://localhost:8000 auf. Funktioniert auch direkt mit GitHub Pages.

## Grafiken

Alles in `assets/` stammt aus dem PDF: Schneekugel und Beispielbild sind die Rasterbilder des PDFs, die Arme sind die PDF-Bilder mit ihren Transparenzmasken, und Kopf, Karotte, Augen sowie das Kopfarbyte-Logo sind als SVG aus den Vektorformen des PDFs übernommen, in den Größen des Bogens. Das Logo verlinkt auf https://kopfarbyte.com/, der Claim steht in der Markenfarbe `#8b1538`.
