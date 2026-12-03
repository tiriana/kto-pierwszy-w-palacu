# 🏰 Kto Pierwszy w Pałacu

[![Zagraj w przeglądarce](https://img.shields.io/badge/Zagraj-w%20przegl%C4%85darce-7c3aed?style=for-the-badge&logo=googlechrome&logoColor=white)](https://tiriana.github.io/kto-pierwszy-w-palacu/)

Gra planszowa dla 2–5 graczy zrealizowana jako **lokalny multiplayer** w czystym HTML/CSS/JS – bez bundlera, bez serwera, działa po otwarciu `index.html` w przeglądarce.

## Jak zagrać

1. Otwórz `index.html` w przeglądarce.
2. Wybierz liczbę graczy (2–5), wpisz imiona i wybierz zwierzęta.
3. Kliknij **Rozpocznij grę!** – gracze kolejno rzucają kostką.
4. Wygrywa ten, kto pierwszy dotrze na **METĘ** (pole 123).

## Plansza

123 pola (1 = START, 123 = META) ułożone w wężyk (7 rzędów + 6 pól-zakrętów).

| Pole | Efekt |
|---|---|
| 💧 Rzeka | Tracisz kolejkę (stojesz, nie rzucasz) |
| 🌿 Bagno | Rzuć kostką i cofnij się o tyle pól |
| 🌲 Las | Tracisz kolejkę |
| ➡️ Skrót | Przenosisz się do wskazanego pola (do przodu) |
| 🦅 Orzeł | Ucieczka do wskazanego pola (do tyłu) |
| ☁️ Mgła | Następna kolejka: odejmij 3 od rzutu (min 1) |
| ✨ Źródło | Dodatkowy ruch |

## Zwierzęta

| Zwierzę | Specjalne zdolności |
|---|---|
| 🦢 Łabędź | Ignoruje rzekę i bagno; jeśli przed ruchem wyrzuci 6 → może przelecieć 9 pól |
| 🐴 Osioł | Nie ucieka przed orłem; 6 przed ruchem = auto-rzut bonusowy; 1 pole od źródła = opcjonalne wejście na źródło + bonus |
| 🦊 Lis | Po lądowaniu może rzucić na ucieczkę (6 = ignoruje pole); ignoruje las i mgłę |
| 🐸 Żaba | Może odjąć 1 od rzutu; na rzece 4+ = brak kary; na bagnie dostaje dodatkowy ruch |
| 🐺 Wilk | Dogania pionek do 3 pól do przodu; na rzece/orle 4+ = brak kary |
| 🐱 Kot | Skrót: 4+ = opcjonalne; las 4+ = brak kary; mgła 4+ = ignoruje |
| 🦗 Świerszcz | 1 na kostce = wybierz 1-3 pola; ignoruje orła; las/bagno 4+ = ignoruje |

## Struktura plików

```
index.html
css/
  style.css          – wygląd (bajkowy motyw, siatka planszy, pionki, modal, log)
js/
  board.js           – definicja planszy (123 pola, układ wężyka, pola specjalne)
  animals.js         – definicje 7 kart zwierząt
  player.js          – klasa Player (pozycja, flagi tury)
  dice.js            – rzut kostką + animacja CSS
  specialFields.js   – logika pól specjalnych z obsługą zdolności zwierząt
  ui.js              – renderowanie planszy, pionków, panelu bocznego, modali, logu
  main.js            – inicjalizacja, maszyna stanów tury, pętla gry
```
