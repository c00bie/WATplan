# Plany nauczycieli — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kategoria „Nauczyciele” w menu WATplan, zasilana planami nauczycieli pobieranymi przez watscraper z e-dziekanatu.

**Architecture:** watscraper po planach grup pobiera listę nauczycieli (`mid=327`) i ich plany, parsuje je istniejącym parserem siatki i zapisuje `out/teachers-<semestr>.json` (`{ entries, subjects }` kluczowane nazwą nauczyciela). WATplan ładuje ten plik leniwie, a widoki czytają z nowych getterów `viewEntries`/`viewSubjects`, które zależą od wybranej kategorii.

**Tech Stack:** watscraper — TypeScript, puppeteer, node-html-parser, `node --test`. WATplan — Vue 3, Pinia, naive-ui 2.33.

**Spec:** `docs/superpowers/specs/2026-12-02-plany-nauczycieli-sal-design.md` (etap 1)

## Global Constraints

- Repozytoria: `C:\Users\jakub\Desktop\watscraper` i `C:\Users\jakub\Desktop\WATplan`.
- Bez komentarzy w kodzie. Commity bez atrybucji (bez Co-Authored-By).
- Teksty UI po polsku: „Grupy”, „Nauczyciele”, „Grupa: …”, „Nauczyciel: …”, „Brak danych dla tego semestru”.
- Plany grup, przeniesione zajęcia, notatki i „Znajdź w innych grupach” działają bez zmian.
- Plik nauczycieli ładowany dopiero po wybraniu kategorii Nauczyciele.

## Review Focus

- Brak `teachers-<id>.json` (404, stary semestr) — kategoria pokazuje „Brak danych dla tego semestru”, aplikacja nie zgłasza błędu „Nie udało się pobrać planu”.
- Przejście do grupy z „Znajdź w innych grupach” albo z Ustawień, gdy wybrany jest nauczyciel — widok przełącza się na grupę.
- Przeniesione zajęcia (`transferredEntries`) nie pojawiają się w planie nauczyciela.
- Nauczyciel prowadzący zajęcia dla kilku grup naraz — jedna karta z listą grup, nie duplikaty.
- Zmiana semestru przy wybranym nauczycielu — dane dla nowego semestru dociągają się, wybrany nauczyciel zostaje.

---

### Task 1: Parser planu nauczyciela (watscraper)

**Files:**
- Modify: `src/common.ts` — `Entry.groups?: string[]`
- Modify: `src/edParse.ts` — `parseLessons` z opcją trybu nauczyciela
- Create: `src/edTeachers.ts`
- Create: `src/edTeachers.test.ts`
- Modify: `package.json` — skrypt `"test": "tsc && node --test dist/"`

**Interfaces:**
- Produces:
  - `parseLessons(html: HTMLElement, s: {start: string, end: string}, titles?: string[], teacher?: boolean): Lesson[]` — przy `teacher === true`: `entry.groups` = teksty `a.GlubN` w komórce (bez duplikatów), tytuł = tytuł komórki bez sufiksu `" - " + groups.join('; ')`, `prof` nieustawiony.
  - `parseTeacherList(html: HTMLElement): { id: string, name: string }[]` — opcje `select[name=Data1]`; `name` = tekst z przyciętymi spacjami i bez końcowego `(WCY/ISI)`.
  - `parseTeacherSubjects(html: HTMLElement): Subject[]` — tabela `.tableGrayWhite`; wiersze 5- i 3-komórkowe jak w planie grupy, ale 4. kolumna to grupy, więc `prof` nieustawiony; jeden wpis na `title+type`, `numH` = maksimum z wierszy; białe znaki w tytule znormalizowane do pojedynczych spacji.

- [ ] **Step 1: Napisz testy na ręcznie złożonym HTML** (bez danych z prawdziwej strony — zawiera nagłówek z nazwiskiem zalogowanego studenta)

```ts
test('parseTeacherList', () => {
  // <select name="Data1"><option value="241">   dr hab. inż. Antkiewicz Ryszard (WCY/ISI)</option></select>
  assert.deepEqual(parseTeacherList(html), [{ id: '241', name: 'dr hab. inż. Antkiewicz Ryszard' }]);
});
test('parseLessons teacher cell', () => {
  // wiersz dat "28IX|05X|12X", wiersz godzin 08:00 09:35, komórka:
  // title="Metody ilościowe analizy ryzyka - WCY23KB1S0; WCY23KB2S0 (Wykład)", Miar/(w)/308 S, dwa a.GlubN, [2]
  const [l] = parseLessons(html, { start: '2026-09-28', end: '2027-02-28' }, [], true);
  assert.equal(l.entry.title, 'Metody ilościowe analizy ryzyka');
  assert.equal(l.entry.type, 'Wykład');
  assert.deepEqual(l.entry.room, ['308 S']);
  assert.deepEqual(l.entry.groups, ['WCY23KB1S0', 'WCY23KB2S0']);
  assert.equal(l.entry.num, 2);
  assert.equal(l.short, 'Miar');
});
test('parseTeacherSubjects', () => {
  // wiersze: "Esi | Efektywność systemów  informatycznych | Wykład | WCY25IB1S4 | 10", "Ćwiczenia | WCY25IB1S4 | 12"
  assert.deepEqual(parseTeacherSubjects(html).map(s => [s.title, s.type, s.numH]),
    [['Efektywność systemów informatycznych', 'Wykład', 5], ['Efektywność systemów informatycznych', 'Ćwiczenia', 6]]);
});
```

- [ ] **Step 2:** `yarn test` → FAIL (brak eksportów).
- [ ] **Step 3:** Zaimplementuj powyższe funkcje. W `parseLessons` tryb nauczyciela nie może zmienić wyniku dla grup — linki `a.GlubN` wyłączone z `parts` (sala to `parts.slice(2)` z pierwszego wewnętrznego `td`, jak dziś).
- [ ] **Step 4:** `yarn test` → PASS; `yarn build` bez błędów.
- [ ] **Step 5:** Commit `Parser planu nauczyciela`.

### Task 2: Pobieranie i zapis planów nauczycieli (watscraper)

**Files:**
- Modify: `src/edTeachers.ts` — `downloadTeachers`, `buildTeachers`
- Modify: `src/edParse.ts` — wywołania po planach grup (pobieranie przed `browser.close()`, parsowanie po grupach)
- Modify: `src/index.ts` — pobranie bieżącego `teachers-<id>.json` z produkcji do `out/`, jak entries/subjects
- Modify: `config.json` — `"teacherUrl": "&mid=327&iid={{SEMESTER}}&exv={{TEACHER}}&pos=0&rdo=1"`, `"teacherListUrl": "&mid=327&iid={{SEMESTER}}&pos=0&rdo=1"`

**Interfaces:**
- Consumes: Task 1.
- Produces: `out/teachers-<id>.json` = `{ entries: { [name]: Entry[] }, subjects: { [name]: Subject[] } }`. Wpis ma `prof` = nazwa nauczyciela, `groups`, `hash` = `T:<semestr>:<sha256(id|title|type|date|timeStart)>`. Kolor/skrót przedmiotu z komórki, gdy brak go w `parseTeacherSubjects`.

- [ ] **Step 1:** `downloadTeachers(page, rawurl, semester, config, retries): Promise<{ id: string, name: string }[]>` — lista z `teacherListUrl`, potem plany do `data/t-<id>-<semestr>.html` z tą samą logiką co grupy (pomijanie już pobranych, ponowienia, ponowne logowanie przy wygasłej sesji). Funkcje `fetchPage`, `login`, `isSchedule`, `sleep` eksportowane z `edParse.ts` zamiast duplikowane. Zmienne środowiskowe: `SKIP_TEACHERS=true` pomija całość, `ED_TEACHERS=241,1765` ogranicza listę (do testów lokalnych).
- [ ] **Step 2:** `buildTeachers(semester, teachers, previous)` — parsuje pobrane pliki; nauczyciel bez lekcji pominięty; jeśli plik nie został pobrany, zostają dane z `previous` (poprzedni `out/teachers-<id>.json`); powtarzające się nazwy dostają sufiks jednostki. Zapis `out/teachers-<id>.json`.
- [ ] **Step 3:** Uruchom lokalnie: `ED_TEACHERS=241,1765,604303 SKIP_ICS=true yarn start` (z `.env`). Oczekiwane: `out/teachers-20261.json` z 3 kluczami, dla `dr hab. inż. Antkiewicz Ryszard` wpis „Metody ilościowe analizy ryzyka” z grupami `WCY23KB1S0, WCY23KB2S0`, salą `308 S`; `out/entries-20261.json` bez zmian w liczbie grup.
- [ ] **Step 4:** Pełny przebieg bez `ED_TEACHERS` (w tle, notuj czas) — plik ma ~250+ nauczycieli, czas pobierania zanotowany w raporcie.
- [ ] **Step 5:** Commit `Pobieranie planów nauczycieli`.

### Task 3: Store — kategoria i dane nauczycieli (WATplan)

**Files:**
- Modify: `src/store.ts`

**Interfaces:**
- Produces:
  - `export type Kind = 'group' | 'teacher'`; stan `kind: Kind`, `teacher: string`, `teacherData: { [id: string]: SemesterData | null }` (`null` = brak pliku), `teacherLoading: boolean`.
  - Gettery: `teacherEntries(): EntryMap`, `teacherSubjects(): SubjectMap` (scalanie semestrów jak `entries`/`subjects` — wspólny helper `mergeMaps`), `teachers(): string[]` (posortowane po części nazwy od pierwszego słowa z wielkiej litery, `localeCompare` z `'pl'`), `teacherMissing(): boolean` (wszystkie aktywne semestry `null`), `target(): string`, `viewEntries(): Entry[]`, `viewSubjects(): Subject[]`.
  - Akcje: `selectTarget(kind: Kind, value: string)` (ustawia, zapisuje, przy `teacher` woła `ensureTeachers`), `ensureTeachers(): Promise<void>`.
  - `transferredEntries` zwraca `[]`, gdy `kind !== 'group'`.
  - `loadState`/`saveState`: klucze localStorage `kind` i `teacher`.
  - `checkUpdates` rewaliduje też załadowane `teachers-<id>.json`; `prune` czyści `teacherData` tymi samymi zasadami; `MAX_CACHED_FILES = 12`.
  - 404 z `teachers-<id>.json` → `teacherData[id] = null`, bez komunikatu błędu.

- [ ] **Step 1:** Zaimplementuj powyższe.
- [ ] **Step 2:** `yarn build` (vue-tsc) bez błędów.
- [ ] **Step 3:** Commit `Store: dane nauczycieli`.

### Task 4: Menu i widoki (WATplan)

**Files:**
- Modify: `src/App.vue`, `src/views/DayView.vue`, `src/views/WeekView.vue`, `src/views/MonthView.vue`, `src/components/SearchBar.vue`, `src/components/Subject.vue`, `src/modals/DetailsModal.vue`, `src/modals/SubSearch.vue`, `src/modals/Settings.vue`, `README.md`

**Interfaces:**
- Consumes: Task 3.

- [ ] **Step 1: Menu.** W slocie `#action` popselecta nad polem „Szukaj” przełącznik `n-radio-group` Grupy / Nauczyciele (lokalny `menuKind`, ustawiany na `store.kind` przy otwarciu). Opcje listy zależą od `menuKind`; wybór woła `store.selectTarget(menuKind, val)`. Przycisk: `Grupa: …` / `Nauczyciel: …` (dla pustego nauczyciela „Nauczyciel: wybierz”), długie nazwy ucinane z wielokropkiem. Przypinanie i pogrubienie przypiętych działa dla `store.target`. Przy `teacherMissing` lista pokazuje „Brak danych dla tego semestru”.
- [ ] **Step 2: Widoki.** DayView i WeekView biorą `store.viewEntries` zamiast `store.entries[store.group]`; MonthView, SearchBar i przycisk lupy w App.vue — `viewEntries`/`viewSubjects` zamiast `gEntries`/`gSubjects`. `Subject.vue`: przedmiot z `store.subjects[subject.group]`, gdy `subject.group` ustawione, inaczej z `store.viewSubjects`; linia „Grupy: …” gdy `subject.groups`.
- [ ] **Step 3: Szczegóły.** DetailsModal pokazuje „Grupy: …” gdy `entry.groups`; w kategorii nauczyciela ukryte: notatki, „Dodaj do swojego planu”, „Znajdź w innych grupach”. SubSearch `showEntry` i zapis grupy w Settings wołają `store.selectTarget('group', …)`.
- [ ] **Step 4: Weryfikacja w przeglądarce.** Skopiuj `watscraper/out/teachers-20261.json` do `public/data/`, `yarn dev`. Sprawdź: przełączenie na Nauczyciele i wybór Antkiewicza pokazuje zajęcia 308 S z grupami w widokach dzień/tydzień/miesiąc; wyszukiwanie przedmiotu w miesiącu; powrót do grupy bez zmian (notatki, przeniesione zajęcia); semestr bez pliku (np. data w 2025) → „Brak danych dla tego semestru”, brak komunikatu błędu; zmiana daty na inny semestr przy wybranym nauczycielu zachowuje wybór; odświeżenie strony zachowuje wybór; widok mobilny 375 px.
- [ ] **Step 5:** Dopisz do README punkt o planach nauczycieli. Commit `Plany nauczycieli w menu`.
