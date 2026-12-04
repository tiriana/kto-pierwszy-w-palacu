# 🏰 Kto Pierwszy w Pałacu

[![Zagraj w przeglądarce](https://img.shields.io/badge/Zagraj-w%20przegl%C4%85darce-7c3aed?style=for-the-badge&logo=googlechrome&logoColor=white)](https://tiriana.github.io/kto-pierwszy-w-palacu/)

Gra planszowa dla 2–7 graczy zrealizowana jako **lokalny multiplayer** w HTML/CSS/TypeScript – bez bundlera i bez backendu.

Kod to TypeScript kompilowany przez `tsc` (bez bundlera). Lokalnie: `npm run dev` – kompiluje, serwuje `http://localhost:8080` i przeładowuje stronę po zmianie pliku. `npm run build` tworzy `dist/` (to trafia na GitHub Pages). Demo działa pod adresem z odznaki.

## Jak zagrać

1. Wejdź na adres z odznaki albo uruchom `npm run dev`.
2. Wybierz liczbę graczy (2–7), wpisz imiona, wybierz zwierzęta i zaznacz 🤖 przy graczach, którzy mają grać automatycznie.
3. Kliknij **Rozpocznij grę!** – gracze kolejno rzucają kostką.
4. Wygrywa ten, kto pierwszy dotrze na **METĘ** (pole 123).

Boty domyślnie grają zachłannie, ale oceniają pole docelowe: skrót, źródło, bagno czy las, a przy rzece liczą szansę na przepłynięcie (żaba, wilk). Zdolności czyta z konfiguracji, więc nie zna nazw postaci. W panelu można przełączyć je na losowe.

Cała gra mieści się na jednym ekranie: plansza po lewej, a po prawej tytuł z przyciskiem zasad, karta akcji (konfiguracja albo tura), siedem slotów zwierząt (każdy przełącza się człowiek → bot → brak), dziennik zdarzeń / wyniki symulacji i ustawienia symulacji. Zasady i postacie otwierają się w oknie nakładki.

Ziarno (`?seed=123` lub pole w formularzu) sprawia, że kości są powtarzalne: ten sam seed i te same odpowiedzi dają identyczną partię. Ziarno obowiązuje jedną grę — po starcie znika z adresu i z pola, więc kolejna partia losuje nowe (chyba że wpiszesz je ponownie). Prędkość (`?speed=4`, `?delay=0` lub przełącznik w panelu) przyspiesza animacje — dostępne są 1×, 4×, 8×, 16× i tryb natychmiastowy.

## Symulacje w przeglądarce

W ekranie startowym **🤖 Wszyscy botami** ustawia 7 graczy i zaznacza wszystkie boty. W panelu **📊 Symulacje** wpisz liczbę gier i kliknij **Start** – partie lecą jedna po drugiej, bez okna zwycięzcy, a licznik zapamiętuje, ile razy wygrała każda postać, średnie pole, na którym kończyła partie, oraz ile razy bot nie wiedział, co zrobić. Kolejne uruchomienia dopisują do licznika; **Stop** kończy bieżącą partię, **Wyczyść** zeruje wyniki. Partie, w których bot zrezygnuje, liczone są osobno jako przerwane.

## Plansza

123 pola (1 = START, 123 = META) ułożone w wężyk (7 rzędów + 6 pól-zakrętów).

Zasady z oryginalnej ulotki i karty zwierząt: [docs/zasady](docs/zasady/README.md).

| Pole | Efekt |
|---|---|
| 💧 Rzeka | Zatrzymuje ruch: reszta oczek przepada, w następnej kolejce ruszasz dalej. Łabędź przelatuje, żaba i wilk przepływają po rzucie 4+ |
| 🌿 Bagno | Rzuć kostką i cofnij się o tyle pól |
| 🌲 Las | Tracisz kolejkę |
| ➡️ Skrót | Przenosisz się do wskazanego pola (do przodu) |
| 🦅 Orzeł | Ucieczka do wskazanego pola (do tyłu) |
| ☁️ Mgła | Następna kolejka: odejmij 3 od rzutu (min 1) |
| ✨ Źródło | Dodatkowy ruch |

## Zwierzęta

| Zwierzę | Specjalne zdolności |
|---|---|
| 🦢 Łabędź | Ignoruje rzekę i bagno; przy 6 → lot na 9 pól zamiast ruchu (raz na turę, także przy mgle) |
| 🐴 Osioł | Nie ucieka przed orłem; 6 = dodatkowy rzut i suma (maks. 12, po mgle −3); zatrzymanie 1 pole przed źródłem = wejście na źródło + dodatkowy rzut |
| 🦊 Lis | Po zakończeniu ruchu może rzucić na ucieczkę (6 = ignoruje bagno, skrót, orła lub źródło); ignoruje las i mgłę |
| 🐸 Żaba | Może odjąć 1 od rzutu; na rzece 4+ = przepływa; na bagnie dostaje dodatkowy ruch (raz w kolejce) |
| 🐺 Wilk | Dogania wybrany pionek do 3 pól do przodu; na rzece 4+ przepływa; na orle 4+ wybiera, czy zostać (bot zostaje) |
| 🐱 Kot | Skrót: przechodząc 4+ = może skorzystać, stając = od razu; las 4+ = brak kary; mgła 4+ = ignoruje |
| 🦗 Świerszcz | Każda 1 na kostce = wybierz 1-3 pola; ignoruje orła; las/bagno 4+ = ignoruje |

## Konfiguracja

Plansza, typy pól i postacie to dane w `src/data/`:

1. `src/data/board.json` – układ wężyka, instancje pól (`{ "15": { "type": "shortcut", "target": 21 } }`) oraz kafelki rzeki na tle (`river`: proste, łuki i trójniki z obrotem).
2. `src/data/field-types.json` – wygląd i domyślne reguły typu pola (rzeka, bagno, las...).
3. `src/data/animals.json` – postacie: dane oraz reguły `{ on, when, use }` wybierające zachowania.
4. `src/data/house-rules.json` – zasady domowe: nadpisania postaci względem `src/data/animals.json` (tylko zmienione pola; reszta zostaje z druku).

Zachowania (`src/game/behaviors.ts`, `src/game/behaviors-roll.ts`) to jedyny kod znający mechanikę. Postać nie zawiera kodu — wybiera nazwane zachowanie z parametrami, a pole — swoje reguły domyślne. `src/game/config-validate.ts` sprawdza przy starcie, czy nie ma literówek w nazwach zachowań, typach pól i celach skrótów.

## Zasady domowe

Przełącznik **Zasady** w panelu (albo `?rules=house`) zamienia moc postaci na wersję domową. `src/data/house-rules.json` nadpisuje tylko wybrane pola, więc każda zmiana jest widoczna w jednym miejscu:

1. **Żaba** nie odejmuje już 1 od rzutu, a rzekę przepływa na 2+ (zatrzymuje ją tylko jedynka); bagno bez zmian.
2. **Łabędź** przy piątce idzie o 1 pole dalej, a przy szóstce może przelecieć 6 pól (lot omija rzekę i nie zmniejsza go mgła).
3. **Kot** przy szóstce idzie o 1 pole dalej.
4. **Lis** przy piątce idzie o 1 pole dalej.
5. **Świerszcz** przy jedynce wybiera 1 albo 2 pola (nie 3).
6. **Wilk** na rzece i na polu orła wyrzuca 3+ (zamiast 4+), a dogania gracza do 2 pól przed sobą (zamiast 3).
7. **Osioł** bez zmian.

W 15 000 partiach z mądrym botem i losowymi ziarnami oryginalne zasady dają żabie 41% i łabędziowi 26% (kot 3%, lis 2%), a domowe mieszczą wszystkie postacie w 13–15% przy średnim polu 101–106 — czyli w granicach 1,5 punktu od ideału 14,3% na postać.

## Symulacje bez przeglądarki

Silnik nie dotyka DOM-u, więc partie można liczyć z linii poleceń. Konfiguracja siedzi w `sim.config.json` (liczba graczy, bot, ziarno), a liczbę gier podajesz w wywołaniu:

```
node src/sim.ts --games 1000
node src/sim.ts --games 500 --config moj.config.json --json
node src/sim.ts --games 500 --bot random --seed 42
node src/sim.ts --games 500 --config losowy.config.json  # "seed": "random"
node src/sim.ts --games 5000 --rules house
node src/sim.ts --games 5000 --rules print   # domyślne, oryginalne
```

Raport podaje dla każdej postaci liczbę wygranych, procent i średnie pole, na którym kończyła partie, oraz liczbę partii przerwanych. Domyślna konfiguracja to wszyscy bohaterowie z mądrym botem. Kolejność graczy jest losowana w każdej partii (osobnym generatorem, więc ten sam seed daje te same kości i tę samą kolejność).

## Struktura plików

```
index.html
src/data/
  board.json             – układ planszy i instancje pól
  field-types.json       – typy pól: wygląd i reguły domyślne
  animals.json           – postacie: dane i reguły zachowań
  schema/                – schematy JSON (podpowiedzi w edytorze, walidacja enumów)
css/
  style.css              – wygląd (bajkowy motyw, siatka planszy, pionki, modal, log)
src/
  core/                  – rdzeń gier turowych, zero wiedzy o tej grze
    types.ts             – kontrakt: gracz, decyzja, zdarzenia, stan
    runner.ts            – kolejność tur, oczekiwanie na decyzję, rezygnacje
  game/                  – reguły tej gry
    types.ts             – plansza, reguły, gracz, zdarzenia
    config.ts            – ładuje JSON-y i buduje planszę
    config-validate.ts   – walidacja konfiguracji przy starcie
    behaviors.ts         – rejestr zachowań pól i tur
    behaviors-roll.ts    – zachowania rzutów i ruchów
    rule-helpers.ts      – formatowanie tekstów i pytania
    player.ts            – klasa Player (pozycja, flagi tury)
    random.ts            – generator z ziarnem (mulberry32)
    engine.ts            – składa reguły na rdzeniu; rzut, ruch, zwycięstwo
    turn.ts              – przebieg tury i rzutu
    effects.ts           – wybór reguł pola
    bot.ts               – bot: rzut albo losowa odpowiedź (bez logiki zwierząt)
  ui/                    – warstwa przeglądarki
    board-view.ts        – rysowanie planszy i strzałek
    view.ts              – pionki, kostka, panel graczy, dziennik
    dialogs.ts           – pytania, modal i ekran zwycięzcy
    setup.ts             – formularz startowy
    legend.ts            – legenda pól i postaci z konfiguracji
    session.ts           – składa grę z formularza (gracze, ziarno)
    delays.ts            – opóźnienia animacji (prędkość, tryb natychmiastowy)
    watchdog.ts          – bot, który nie podejmie decyzji, opuszcza stół
    app.ts               – spina silnik z widokiem: kolejka zdarzeń, bot, symulacje
  sim.ts                 – partie headless (silnik + bot) i raport
sim.config.json          – domyślna konfiguracja symulacji CLI
  serve.ts               – dev server: tsc, serwowanie, live reload
```
