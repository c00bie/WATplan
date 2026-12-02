# Plany nauczycieli i sal — projekt

## Po co

WATplan pokazuje dziś tylko plany grup. Chcemy móc podejrzeć plan konkretnego prowadzącego (gdzie i kiedy ma zajęcia) oraz plan sali (kiedy jest zajęta), w tym samym interfejsie co plan grupy.

## Etapy

1. **Nauczyciele** — realizowane teraz.
2. **Sale** — odłożone; opis poniżej zostaje jako szkic na później. Przełącznik kategorii projektujemy tak, żeby dało się dołożyć trzecią pozycję bez przebudowy.

## Cele (etap 1)

- Nowe kategorie w menu wyboru: **Grupy / Nauczyciele** (później Sale), pod nimi wyszukiwarka i lista.
- Pełne dane z e-dziekanatu (także zajęcia z grupami spoza WCY i rezerwacje sal).
- Widoki dzień / tydzień / miesiąc i wyszukiwanie przedmiotu działają dla nauczyciela i sali tak jak dla grupy.
- Przypinanie działa w każdej kategorii.

## Poza zakresem

- Kalendarze ICS dla nauczycieli i sal.
- Notatki i „Dodaj do swojego planu” w widoku nauczyciela/sali (przyciski ukryte).
- Dane wstecz dla zakończonych semestrów (scraper zbiera tylko bieżące, jak dziś).

## Czego unikamy

- Rozbicia działania planu grup (domyślna grupa, przeniesione zajęcia, notatki, „Znajdź w innych grupach” muszą działać bez zmian).
- Pobierania wszystkich danych na starcie — pliki nauczycieli i sal ładują się dopiero po wejściu w daną kategorię.

## Podejścia

1. **Scraper z e-dziekanatu** — wybrane. Pełne dane, ten sam format tabeli co plan grupy.
2. Odwrócenie planów grup w aplikacji — odrzucone: w danych grup brakuje części prowadzących i sal, nie ma zajęć z innymi wydziałami ani rezerwacji, więc sala wyglądałaby na wolną, gdy nie jest.

## Źródło danych (ustalone w e-dziekanacie)

- **Nauczyciele**: `mid=327&iid=<semestr>`, lista w `select[name=Data1]` (wartość = id, tekst np. `dr hab. inż. Antkiewicz Ryszard (WCY/ISI)`; w 2026Z — 269 osób). Plan: `mid=327&iid=<semestr>&exv=<id>&pos=0&rdo=1`.
  Komórka: `title="<przedmiot> - <grupy oddzielone '; '> (<typ>)"`, w środku skrót, `(typ)`, sala, linki do grup.
- **Sale**: `mid=294&iid=<semestr>`, globalna tablica `tabRooms` = `[id, nazwa, idBudynku]` (521 sal), budynki w `select[name=Data1]`. Plan: `mid=294&iid=<semestr>&exv=<idSali>&pos=0&rdo=1`.
  Komórka: `title="<przedmiot> - <prowadzący> (<grupy>)  (<typ>)"`, w środku skrót, `(typ)`, grupy, skrót prowadzącego. Rezerwacje mają „Rezerwacja” w tytule.
- Tabela planu ma tę samą klasę `tableFormList2SheTeaGrpHTM` co plan grupy — siatka dat/godzin parsuje się istniejącym kodem.

## Scraper (`watscraper`)

- Po planach grup: pobranie listy nauczycieli i ich planów (etap 2: potem planów sal).
- (etap 2) Sale: tylko te, które występują w planach grup lub nauczycieli danego semestru (ok. 120 zamiast 521), dopasowane do `tabRooms` po `"<sala> <budynek>"` — tak jak sale są zapisane w danych grup (np. `308 S`). Lista dodatkowych sal opcjonalnie w `config.json`.
- (etap 2) Rezerwacje sal są zachowane (typ `Rezerwacja`), w planach grup i nauczycieli nadal pomijane.
- Wyjście na semestr:
  - `teachers-<id>.json` — `{ entries: { [nazwa]: Entry[] }, subjects: { [nazwa]: Subject[] } }`
  - (etap 2) `rooms-<id>.json` — to samo, kluczem jest sala, np. `308 S`.
- Nazwa nauczyciela jako klucz: tekst z listy bez jednostki, np. `dr hab. inż. Antkiewicz Ryszard`.
- Nowe pole wpisu `groups?: string[]` (lista grup). Istniejące pole `group` zostaje tylko dla przeniesionych zajęć.
- Nauczyciele/sale bez zajęć w semestrze nie trafiają do pliku.
- Ponawianie, wygasanie sesji i „zachowaj poprzednie dane przy błędzie” — jak przy grupach.

## Aplikacja (`WATplan`)

- Store: nowy stan `kind: 'group' | 'teacher'` (etap 2: `'room'`) i `target` (wybrana nazwa), zapisywane w localStorage. `entries`/`subjects`/`groups` pozostają mapami grup (używa ich „Znajdź w innych grupach”).
- Nowe gettery `viewEntries`/`viewSubjects` zwracają dane dla wybranej kategorii; widoki dzień/tydzień/miesiąc, pasek wyszukiwania i `Subject.vue` przechodzą na nie.
- Ładowanie `teachers-` (etap 2: `rooms-`) leniwe, przez istniejący cache (LRU + rewalidacja ETag); limit plików w cache podniesiony, żeby nie wypychały plików grup.
- Menu: w popselect nad wyszukiwarką przełącznik Grupy / Nauczyciele; przycisk pokazuje `Grupa: …` / `Nauczyciel: …`. Prawy klik przypina w bieżącej kategorii (lista `pinned` wspólna — nazwy się nie pokrywają).
- Nauczyciele sortowani po nazwisku (bez tytułów), wyszukiwanie po fragmencie nazwiska.
- Karta zajęć i szczegóły: w widoku nauczyciela pokazują grupy i salę, w widoku sali (etap 2) — grupy i prowadzącego.
- W widoku nauczyciela/sali ukryte: notatki, „Dodaj do swojego planu”, „Znajdź w innych grupach”.
- Brak pliku dla semestru → kategoria pokazuje „Brak danych dla tego semestru”.

## Zostawione wykonawcy

- Dokładne nazwy pól i komponentów, wygląd przełącznika kategorii.
- Czy nauczycieli i sale pobierać codziennie razem z grupami, czy w osobnym zadaniu — domyślnie razem; jeśli scraping za bardzo się wydłuży, osobny workflow.
