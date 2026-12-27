CREATE TABLE vorrat (id INTEGER PRIMARY KEY, artikel TEXT, menge REAL, einheit TEXT, kategorie TEXT, lagerort TEXT, ablaufdatum TEXT);
CREATE TABLE rezepte (id INTEGER PRIMARY KEY, name TEXT, mahlzeit TEXT, dauer_min INTEGER);
CREATE TABLE rezept_zutaten (rezept_id INTEGER, artikel TEXT, menge REAL, einheit TEXT);
CREATE TABLE wartung (id INTEGER PRIMARY KEY, geraet TEXT, aufgabe TEXT, intervall_tage INTEGER, zuletzt_erledigt TEXT);
CREATE TABLE training (id INTEGER PRIMARY KEY, datum TEXT, sportart TEXT, dauer_min INTEGER, distanz_km REAL, puls INTEGER);
INSERT INTO vorrat VALUES
(1,'Nudeln',1500,'g','Trockenware','Keller','2027-08-01'),
(2,'Hackfleisch',500,'g','Fleisch','Gefrierschrank','2027-03-15'),
(3,'Milch',2,'l','Milchprodukte','Kühlschrank','2027-01-05'),
(4,'Passierte Tomaten',4,'Stück','Konserven','Keller','2028-02-01'),
(5,'Lachs',400,'g','Fisch','Gefrierschrank','2027-02-10'),
(6,'Käse',200,'g','Milchprodukte','Kühlschrank','2027-01-12'),
(7,'Reis',1000,'g','Trockenware','Keller','2028-05-01'),
(8,'Joghurt',4,'Stück','Milchprodukte','Kühlschrank','2027-01-03'),
(9,'Erbsen',750,'g','Gemüse','Gefrierschrank','2027-11-20'),
(10,'Kartoffeln',2500,'g','Gemüse','Keller','2027-01-25');
INSERT INTO rezepte VALUES
(1,'Nudeln Bolognese','Abend',40),(2,'Lachs mit Reis','Mittag',30),(3,'Kartoffelsuppe','Mittag',45),(4,'Joghurt mit Obst','Frühstück',5),(5,'Pfannkuchen','Frühstück',25);
INSERT INTO rezept_zutaten VALUES
(1,'Nudeln',500,'g'),(1,'Hackfleisch',750,'g'),(1,'Passierte Tomaten',2,'Stück'),
(2,'Lachs',400,'g'),(2,'Reis',250,'g'),(3,'Kartoffeln',1000,'g'),(3,'Möhren',300,'g'),
(4,'Joghurt',2,'Stück'),(4,'Äpfel',2,'Stück'),(5,'Mehl',250,'g'),(5,'Milch',0.5,'l');
INSERT INTO wartung VALUES
(1,'Spülmaschine','Filter reinigen',30,'2026-12-01'),(2,'Kaffeemaschine','Entkalken',60,'2026-10-20'),
(3,'Kaffeemaschine','Dichtung prüfen',180,'2026-08-15'),(4,'Waschmaschine','Flusensieb reinigen',90,'2026-11-10');
INSERT INTO training VALUES
(1,'2026-12-01','Laufen',45,7.5,142),(2,'2026-12-03','Rad',60,28,131),(3,'2026-12-05','Laufen',80,13.2,138),
(4,'2026-12-08','Kraft',35,NULL,112),(5,'2026-12-10','Laufen',50,9,151),(6,'2026-12-12','Rad',95,45.5,134),
(7,'2026-12-15','Laufen',30,5,136),(8,'2026-12-18','Kraft',40,NULL,115),(9,'2026-12-20','Laufen',95,16,140);
