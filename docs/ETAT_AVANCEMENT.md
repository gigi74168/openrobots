# État d'avancement — Aérobot ESP

Dernière mise à jour : 03/12/2026.

## En une phrase

Le robot (« Dimitri », Roomba 696) est démonté, le port série est repéré sur le dessus et son brochage est déduit de la spec ; le boîtier 3D est dessiné et tout le logiciel est écrit, mais **rien n'a encore tourné sur du matériel**.

## Fait

| Élément | Détail | Vérifié sur matériel ? |
|---|---|---|
| Analyse du robot | Roomba 696 (r696040), app 3.5.62-95 | non (version série du firmware inconnue) |
| Démontage | batterie, brosse, pare-chocs et capot retirés, port série accessible | oui (photos) |
| Port série repéré | mini-DIN 7 broches sur le dessus, sous la bague décorative, avant gauche (~40° à gauche de la tourelle IR) | oui (photos) |
| Brochage du port | déduit du schéma de la spec iRobot, p. 3, voir [le repère de la prise](../hardware/WIRING.md) | **non** : à confirmer au multimètre |
| Firmware ESPHome + composant `roomba_oi` | flux de capteurs, pose odométrie + gyro, pilotage, watchdog, réveil | compilé avec ESPHome 2025.8.4, aucun essai matériel |
| Config Home Assistant | aspirateur, planning, automations, carte, joystick | Home Assistant 2026.11.0 avec entités simulées, installation réelle à valider |
| Mapper | grille 5 cm, rendu PNG, simulateur | oui, en simulation seulement |
| Tutoriel | sections 0 à 19, sources S1-S40 | relu sur le papier, pas suivi de bout en bout |
| Boîtier 3D | `enclosure.scad` : boîtier posé sur le dessus, centré sur le port, fiche coudée par le fond, perfboard 50×40, 56×88×22 mm, cales séparées ; STL dans `hardware/stl/` | compilé sans avertissement (OpenSCAD 2021.01), pièces étanches ; **non imprimé**, position du port et hauteurs du dessus à mesurer |

## Brochage du port (état actuel)

La spécification donne la vue de dessus de la prise femelle. Confirmer l’orientation sur Dimitri, les contacts de masse et de Vpwr, puis identifier TXD, RXD et BRC avant de les raccorder. L’inversion de TX et RX peut mettre ensemble deux sorties, dont celle du Roomba à 5 V. Voir [le protocole de mesure](../TUTORIEL.md#6-mesures-de-sécurité-au-multimètre).

## À faire, dans l'ordre

1. Acheter un multimètre et le reste du matériel ([`hardware/WIRING.md`](../hardware/WIRING.md), liste de courses). *(Un multimètre est attendu d'ici environ une semaine ; le reste n'est pas commandé à notre connaissance.)*
2. Confirmer le brochage au multimètre : continuité avec les contacts de la batterie (batterie retirée), puis tension de Vpwr.
3. Compiler le firmware avec ses propres secrets, puis flasher sur table, ESP débranché du robot.
4. Banc d'essai : ESP en USB, UART et masse identifiées. Vérifier la télémétrie avant toute commande de déplacement.
5. Lire la vraie version du firmware du robot (bouton « Lire version firmware ») pour savoir si le réveil par BRC est possible.
6. Mesurer le courant sur Vpwr (doit rester sous 200 mA), puis alimenter l'ESP depuis le robot.
7. Calibrer l'odométrie et le cap, puis tester la carte dans Home Assistant.
8. Imprimer le gabarit (`part = "mock"`), le poser sur le dessus pour caler la position du port, mesurer les hauteurs, puis imprimer le boîtier.

## Risques connus

| Risque | Conséquence | Piste |
|---|---|---|
| Firmware du robot trop ancien (< 3.8.2) | pas de réveil par BRC depuis la base | appui sur CLEAN, impulsions BRC régulières, transistor sur le bouton CLEAN |
| Brochage RXD/TXD inversé | deux sorties reliées, risque pour le port et l’ESP | identifier les fils et vérifier le niveau de TXD avant raccordement |
| Court-circuit sur Vpwr (broches 1 et 2) | fusible du robot, carte abîmée | ne brancher Vpwr qu'à la fin, avec un câble fiable |
| Courant de l'ESP > 200 mA | fusible du port qui coupe | alimenter l'ESP par USB pendant les tests |
| Dérive d'odométrie | carte déformée | calibration, recalage sur les murs |
| Perte de communication en mode manuel | arrêt à confirmer sur le robot | tester le relâchement et les coupures réseau et série au sol sous surveillance |

## Pas encore décidé

- Câble final : fiche mini-DIN mâle à 7 broches, dimensions et continuité à vérifier avant montage.
- Licence du dépôt.
