# Ogłoszenia — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Przycisk z megafonem w nagłówku otwierający modal z ogłoszeniami z `/data/announcements.json`, z kropką przy nieprzeczytanych i stanem przeczytania w localStorage.

**Architecture:** Store (pinia) pobiera plik raz przy starcie i trzyma listę oraz id przeczytanych. Nowy komponent `src/modals/Announcements.vue` ma dwa widoki (lista z podglądem / pełna treść) przełączane lokalnym stanem. `App.vue` dokłada przycisk w `n-badge dot` i `n-modal`.

**Tech Stack:** Vue 3, Pinia, naive-ui 2.33, `@vicons/material`.

**Spec:** `docs/superpowers/specs/2026-12-02-ogloszenia-design.md`

## Global Constraints

- Bez komentarzy w kodzie. Commity bez atrybucji (bez Co-Authored-By).
- Bez nowych zależności.
- Teksty UI po polsku: „Ogłoszenia”, „Oznacz wszystkie jako przeczytane”, „Wróć”.
- Klucz localStorage: `readAnnouncements` (tablica id).
- Projekt nie ma frameworka testów; weryfikacja to `yarn build` (vue-tsc) + podgląd w przeglądarce z lokalnym `public/data/announcements.json`.

## Review Focus

- Brak pliku (404) lub niepoprawny JSON — brak błędu w konsoli poza logiem, przycisk ukryty, reszta aplikacji działa.
- Uszkodzona wartość `readAnnouncements` w localStorage — traktowana jak pusta tablica.
- Długi tytuł / długa treść bez spacji (URL) — nie rozpycha modala na telefonie (`max-w-4xl w-[90vw]` jak w Ustawieniach, `break-words`).
- Ciemny motyw — linki i tekst w treści HTML czytelne (kolory z `useThemeVars`).
- Ponowne otwarcie modala po wejściu w ogłoszenie — startuje od listy.

---

### Task 1: Stan ogłoszeń w store

**Files:**
- Modify: `src/store.ts`

**Interfaces:**
- Produces:
  - `export interface Announcement { id: string; date: string; title: string; content: string; }`
  - state: `announcements: Announcement[]`, `readAnnouncements: string[]`
  - getter `sortedAnnouncements(): Announcement[]` — malejąco po `date`
  - getter `unreadAnnouncements(): number`
  - action `loadAnnouncements(): Promise<void>` — `fetch('/data/announcements.json', { cache: 'no-cache' })`; przy błędzie/!ok/nie-tablicy zostawia `[]`; po sukcesie filtruje wpisy bez `id`/`title`, przycina `readAnnouncements` do id obecnych w pliku i zapisuje
  - action `markAnnouncementRead(id: string): void`
  - action `markAllAnnouncementsRead(): void`
  - `readAnnouncements` wczytywane w `loadState()` (try/catch → `[]`), zapisywane przez prywatną funkcję `saveRead()` przy każdej zmianie

- [ ] **Step 1:** Dodaj interfejs, pola stanu, gettery i akcje jak wyżej.
- [ ] **Step 2:** Run `yarn vue-tsc --noEmit` — Expected: brak błędów.
- [ ] **Step 3:** Commit `Store: ogłoszenia`.

### Task 2: Modal i przycisk

**Files:**
- Create: `src/modals/Announcements.vue`
- Modify: `src/App.vue`

**Interfaces:**
- Consumes: wszystko z Task 1.

- [ ] **Step 1:** `Announcements.vue`: `n-card` z tytułem „Ogłoszenia”, lokalny `selected = ref<Announcement | null>(null)`.
  - Lista: dla każdego z `sortedAnnouncements` klikalny wiersz z tytułem (pogrubiony + mała kropka gdy nieprzeczytany), datą (`dd.MM.yyyy` przez `date-fns/format`) i podglądem (`new DOMParser().parseFromString(content, 'text/html').body.textContent`, `line-clamp-2`). Klik → `selected = a`, `markAnnouncementRead(a.id)`. Na dole przycisk „Oznacz wszystkie jako przeczytane”, `disabled` gdy `unreadAnnouncements === 0`.
  - Szczegóły: przycisk „Wróć” (ikona `ArrowBackRound`), tytuł, data, `<div class="announcement-content" v-html="selected.content">`. Style `:deep(p, ul, ol, a)` z kolorami z `useThemeVars()` (`primaryColor` dla linków).
  - `onMounted`/`onUnmounted` niepotrzebne — komponent jest montowany przy każdym otwarciu `n-modal`, więc `selected` startuje od `null`.
- [ ] **Step 2:** `App.vue`: `showAnnouncements = ref(false)`, `store.loadAnnouncements()` po `store.loadState()`. Przed przyciskiem ustawień: `n-badge dot :show="store.unreadAnnouncements > 0"` z `n-button quaternary circle size="small"` i ikoną `CampaignRound`, renderowany `v-if="store.announcements.length > 0"`. `n-modal v-model:show="showAnnouncements"` z `<Announcements>` obok pozostałych modali.
- [ ] **Step 3:** Run `yarn build` — Expected: sukces.
- [ ] **Step 4:** Utwórz lokalnie `public/data/announcements.json` z 2 wpisami (jeden z linkiem i listą); w podglądzie sprawdź: kropka widoczna → wejście w jedno ogłoszenie → kropka przy nim znika, na przycisku zostaje → „Oznacz wszystkie” → kropka na przycisku znika → przeładowanie strony utrzymuje stan. Usunięcie pliku → brak przycisku. Ciemny motyw i szerokość telefonu.
- [ ] **Step 5:** Commit `Ogłoszenia w nagłówku` (plik testowy w `public/data` jest w `.gitignore`).
