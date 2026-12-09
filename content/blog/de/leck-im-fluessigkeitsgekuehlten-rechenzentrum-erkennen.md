---
id: liquid-cooling
slug: leck-im-fluessigkeitsgekuehlten-rechenzentrum-erkennen
title: Wie erkennen Sie ein Leck im flüssigkeitsgekühlten Rechenzentrum vor dem Ausfall?
description: Leckagekabel am Boden schlagen erst an, wenn das Wasser schon auf dem Boden ist. Clamp-on-Durchflussmessung pro Rack sieht die Abweichung im Kreislauf selbst.
metaTitle: Leck im flüssigkeitsgekühlten Rechenzentrum erkennen
metaDescription: Leckagekabel schlagen erst an, wenn das Wasser auf dem Boden ist. Clamp-on-Durchflussmessung pro Rack sieht die Abweichung im Kühlkreislauf selbst.
date: 2026-11-06
updated: 2026-12-09
order: 3
author: Paul Beckers
authorId: paul-beckers
segment: data-centers
segmentLabel: Rechenzentren
coverAlt: Eine Reihe von Server-Racks in Perspektive, eine leuchtende Kühlmittelleitung versorgt jedes Rack.
answer: Indem Sie den Kühlkreislauf selbst überwachen statt des Bodens darunter. Clamp-on-Durchflusssensoren überwachen den Abzweig zu jedem Rack, und das System meldet eine Abweichung im Kreislauf selbst, bevor genug Flüssigkeit ausgetreten ist, um ein Leckagekabel zu erreichen.
statValue: 25+ Gebäude
statLabel: live mit AquaShield in Europa und den USA.
statSource: AquaShield-Standorte
statDate: 2026
definition: Ein Leckagekabel ist ein Sensorkabel am Boden, das einen Stromkreis schliesst, sobald Flüssigkeit es berührt. Es erkennt Flüssigkeit, die den Kreislauf bereits verlassen und den Boden erreicht hat.
faq1q: Berühren die Sensoren das Kühlmittel?
faq1a: Nein. Sie werden aussen an die Rohre des Kreislaufs geklemmt. Nichts wird in den Kühlkreislauf geschnitten.
faq2q: Funktioniert das zusammen mit der Überwachung des Kreislaufs selbst?
faq2a: Ja. Die Steuerung des Kreislaufs überwacht Temperaturen und Pumpenzustand. AquaShield überwacht den Durchfluss pro Abzweig. Das ist ein anderes Signal.
faq3q: Wo läuft das heute?
faq3a: Die Sensoren und das Modell überwachen heute Steigleitungen in Wohngebäuden, in Europa und den USA. Erste Rechenzentrumsstandorte in der Schweiz.
---
## Das Problem mit dem Boden

Flüssigkeitskühlung führt Wasser oder Kühlmittel in einem Kreislauf zu jedem Rack. Der übliche Weg, ein Leck zu erkennen, ist [ein Kabel am Boden, das auf Feuchtigkeit reagiert](/de/blog/leckageerkennung-fuer-gebaeude-methoden-im-vergleich/). Es funktioniert, in dem Sinne, dass es anschlägt. Aber es schlägt an, nachdem die Flüssigkeit den Kreislauf verlassen hat, am Rack heruntergelaufen ist und den Boden erreicht hat. Bis dahin hat ein Rack seine Kühlung verloren, und die Uhr bis zum Ausfall läuft.

Für Facility-Verantwortliche wiegt der Ausfall schwerer als das Wasser.

## Den Kreislauf überwachen statt des Bodens

Dieselbe Physik, die eine undichte Verbindung an einer Steigleitung im Wohnhaus findet, findet eine undichte Verbindung an einem Kühlabzweig. Clamp-on-Sensoren überwachen den Durchfluss an jedem Abzweig sowie an Vorlauf und Rücklauf. Jeder meldet rund um die Uhr. Nichts wird in den Kreislauf geschnitten, und nichts berührt das Kühlmittel.

Unsere hydraulischen Modelle erkennen Lecks und andere Anomalien in den Live-Durchflussdaten. Das System passt sich daran an, wie der Kreislauf unter Last läuft.

## Pro Rack, nicht pro Raum

Ein Leckagekabel sagt Ihnen, dass der Raum ein Leck hat. Die Messung pro Abzweig sagt Ihnen, welches Rack. [Ein digitaler Zwilling des Kreislaufs](/de/blog/was-ist-ein-digitaler-zwilling-der-rohrinstallation/) ortet die Abweichung bis zum Abzweig. Leckt Abzweig 3, nennt der Alarm Rack 3.

## Von der Steigleitung zur Flüssigkeitskühlung

Die Sensoren und das Modell sind dieselben, die heute Steigleitungen in Wohngebäuden überwachen, in über 25 Gebäuden in Europa und den USA. Die Topologie in einem Rechenzentrum ist eine andere, die Methode ist dieselbe. Erste Standorte in der Schweiz.

## So sieht ein erster Standort aus

Ein erster Standort ist bewusst klein.

1. **Ein Kreislauf, eine Rack-Reihe.** Genug Abzweige, um die Ortung pro Rack zu zeigen, klein genug, um an einem Tag installiert zu werden.
2. **Anklemmen.** Durchflusssensoren an jedem Abzweig sowie an Vorlauf und Rücklauf. Kein Schneiden, kein Kontakt mit dem Kühlmittel, keine Änderung an der Steuerung des Kreislaufs.
3. **Lernen.** Das System passt sich an den Kreislauf unter den Lasten an, die die Reihe tatsächlich sieht. Das dauert die ersten Wochen.
4. **Erkennen.** Das Facility-Team sieht die ersten Alarme an seinen eigenen Racks, mit dem benannten Abzweig, und entscheidet von dort aus.

Die Physik funktioniert heute an Steigleitungen in Wohngebäuden. Ein erster Standort beantwortet die Frage, was die Alarme dieser Anlage wert sind, und die Antwort kommt von den eigenen Racks.

Beide Methoden im direkten Vergleich finden Sie in [Leckagekabel oder Durchflussmessung](/de/blog/leckagekabel-oder-durchflussmessung-im-rechenzentrum/).

Mehr auf der [Seite für Rechenzentren](/de/rechenzentren/), oder [buchen Sie ein 30-minütiges Gespräch](/de/gespraech-buchen/?for=data-centers).
