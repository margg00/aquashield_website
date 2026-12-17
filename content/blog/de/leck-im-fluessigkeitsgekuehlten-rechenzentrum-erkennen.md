---
id: liquid-cooling
slug: leck-im-fluessigkeitsgekuehlten-rechenzentrum-erkennen
title: Wie erkennen Sie ein Leck im flüssigkeitsgekühlten Rechenzentrum vor dem Ausfall?
description: Leckagekabel am Boden schlagen erst an, wenn das Wasser schon auf dem Boden ist. Clamp-on-Durchflussmessung pro Rack sieht die Abweichung im Kreislauf selbst.
metaTitle: Leck im flüssigkeitsgekühlten Rechenzentrum erkennen
metaDescription: Leckagekabel schlagen erst an, wenn das Wasser auf dem Boden ist. Clamp-on-Durchflussmessung pro Rack sieht die Abweichung im Kühlkreislauf selbst.
date: 2026-12-04
updated: 2026-12-10
order: 3
author: Paul Beckers
authorId: paul-beckers
segment: data-centers
segmentLabel: Rechenzentren
coverAlt: Eine Reihe von Server-Racks in Perspektive, eine leuchtende Kühlmittelleitung versorgt jedes Rack.
answer: Indem Sie den Kühlkreislauf selbst überwachen und nicht den Boden darunter. Clamp-on-Durchflusssensoren überwachen den Abzweig zu jedem Rack, und das System meldet eine Abweichung im Kreislauf selbst, bevor genug Flüssigkeit ausgetreten ist, um ein Leckagekabel zu erreichen.
statValue: 25+ Gebäude
statLabel: überwacht AquaShield in Europa und den USA.
statSource: AquaShield-Standorte
statDate: 2026
definition: Ein Leckagekabel ist ein Sensorkabel am Boden, das einen Stromkreis schliesst, sobald Flüssigkeit es berührt. Es erkennt Flüssigkeit, die den Kreislauf bereits verlassen und den Boden erreicht hat.
faq1q: Berühren die Sensoren das Kühlmittel?
faq1a: Nein. Sie werden aussen an die Rohre des Kreislaufs geklemmt. Der Kühlkreislauf wird nirgends aufgetrennt.
faq2q: Funktioniert das zusammen mit der eigenen Überwachung des Kreislaufs?
faq2a: Ja. Die Steuerung des Kreislaufs überwacht Temperaturen und Pumpenzustand. AquaShield überwacht den Durchfluss pro Abzweig. Das ist ein anderes Signal.
faq3q: Wo läuft das heute?
faq3a: Die Sensoren und das Modell überwachen heute Steigleitungen in Wohngebäuden, in Europa und den USA. Erste Rechenzentrumsstandorte in der Schweiz.
---
## Das Problem mit dem Boden

Flüssigkeitskühlung führt Wasser oder Kühlmittel in einem Kreislauf zu jedem Rack. Das übliche Mittel, um ein Leck zu erkennen, ist [ein Kabel am Boden, das auf Feuchtigkeit reagiert](/de/blog/leckageerkennung-fuer-gebaeude-methoden-im-vergleich/). Es funktioniert insofern, als es anschlägt. Es schlägt aber erst an, nachdem die Flüssigkeit den Kreislauf verlassen hat, am Rack heruntergelaufen ist und den Boden erreicht hat. Dann hat ein Rack seine Kühlung bereits verloren, und die Zeit bis zum Ausfall läuft.

Für Facility-Verantwortliche wiegt der Ausfall schwerer als das Wasser.

## Den Kreislauf überwachen, nicht den Boden

Dieselbe Physik, mit der sich eine undichte Verbindung an einer Steigleitung im Wohnhaus finden lässt, findet auch eine undichte Verbindung an einem Kühlabzweig. Clamp-on-Sensoren überwachen den Durchfluss an jedem Abzweig sowie an Vorlauf und Rücklauf. Jeder Sensor sendet rund um die Uhr Messwerte. Der Kreislauf wird nirgends aufgetrennt, und nichts berührt das Kühlmittel.

Unsere hydraulischen Modelle erkennen Lecks und andere Anomalien in den Live-Durchflussdaten. Das System passt sich daran an, wie der Kreislauf unter Last läuft.

## Pro Rack, nicht pro Raum

Ein Leckagekabel sagt Ihnen, dass es im Raum ein Leck gibt. Die Messung pro Abzweig sagt Ihnen, an welchem Rack. [Ein digitaler Zwilling des Kreislaufs](/de/blog/was-ist-ein-digitaler-zwilling-der-rohrinstallation/) ortet die Abweichung bis zum Abzweig. Leckt Abzweig 3, nennt der Alarm Rack 3.

## Von der Steigleitung zur Flüssigkeitskühlung

Die Sensoren und das Modell sind dieselben, die heute Steigleitungen in Wohngebäuden überwachen, in über 25 Gebäuden in Europa und den USA. Die Topologie in einem Rechenzentrum ist eine andere, die Methode ist dieselbe. Erste Standorte in der Schweiz.

## So sieht ein erster Standort aus

Ein erster Standort ist bewusst klein.

1. **Ein Kreislauf, eine Rack-Reihe.** Genug Abzweige, um die Ortung pro Rack zu zeigen, und klein genug für die Installation an einem Tag.
2. **Anklemmen.** Durchflusssensoren an jedem Abzweig sowie an Vorlauf und Rücklauf. Kein Rohrschnitt, kein Kontakt mit dem Kühlmittel, keine Änderung an der Steuerung des Kreislaufs.
3. **Lernen.** Das System passt sich an den Kreislauf an, und zwar unter den Lasten, die in der Reihe tatsächlich anfallen. Das dauert die ersten Wochen.
4. **Erkennen.** Das Facility-Team sieht die ersten Alarme an den eigenen Racks, jeweils mit dem betroffenen Abzweig, und entscheidet auf dieser Grundlage.

Die Physik funktioniert heute an Steigleitungen in Wohngebäuden. Ein erster Standort beantwortet die Frage, was die Alarme für diese Anlage wert sind, und die Antwort liefern die eigenen Racks.

Beide Methoden im direkten Vergleich finden Sie in [Leckagekabel oder Durchflussmessung](/de/blog/leckagekabel-oder-durchflussmessung-im-rechenzentrum/).

Mehr erfahren Sie auf der [Seite für Rechenzentren](/de/rechenzentren/), oder [buchen Sie ein 30-minütiges Gespräch](/de/gespraech-buchen/?for=data-centers).
