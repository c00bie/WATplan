# Ogłoszenia — projekt

## Cel

Możliwość przekazania użytkownikom WATplanu krótkich komunikatów (zmiany w aplikacji, przerwy, ważne informacje) bez wydawania nowej wersji. Użytkownik ma widzieć, że pojawiło się coś nowego, i móc to przeczytać lub oznaczyć jako przeczytane.

## Cele / nie-cele

- Cel: ogłoszenia publikowane przez wrzucenie pliku na serwer, bez commita i builda.
- Cel: stan przeczytania pamiętany lokalnie (localStorage), per urządzenie.
- Nie-cel: automatyczne otwieranie modala przy nowym ogłoszeniu — tylko kropka na przycisku.
- Nie-cel: synchronizacja stanu przeczytania między urządzeniami.
- Nie-cel: dostęp offline do ogłoszeń.

## Podejścia

Lokalizacja pliku:
- `public/announcements.json` w repo — historia w gicie, ale każde ogłoszenie to commit + deploy.
- **`/data/announcements.json` na serwerze (wybrane)** — katalog `data` jest poza gitem i pomijany przez deploy FTP, więc plik edytuje się bezpośrednio na serwerze.

Formatowanie treści:
- Markdown + parser (`marked`) — wygodniejszy przy długich tekstach, ale ~12 KB gzip zależności.
- **HTML renderowany przez `v-html` (wybrane)** — zero zależności; jedynym autorem jest właściciel serwera, więc ryzyko XSS nie jest realne (kto podmieni plik, podmieni też aplikację).

## Format pliku

`/data/announcements.json`:

```json
[
  {
    "id": "2026-12-sesja",
    "date": "2026-12-02",
    "title": "Tytuł ogłoszenia",
    "content": "<p>Treść w HTML, atrybuty w apostrofach: <a href='https://…'>link</a></p>"
  }
]
```

`id` musi być stałe — po nim zapisywany jest odczyt, więc poprawki treści nie resetują stanu przeczytania.

## Zachowanie

- Pobranie pliku raz przy starcie aplikacji (`cache: 'no-cache'`). Brak pliku / błąd sieci / niepoprawny JSON → pusta lista, przycisk ukryty.
- Przycisk z ikoną `CampaignRound` (`@vicons/material`) w nagłówku, na lewo od ustawień, owinięty w `n-badge dot`; kropka widoczna, gdy istnieje co najmniej jedno nieprzeczytane ogłoszenie.
- Kliknięcie otwiera `n-modal` z komponentem `src/modals/Announcements.vue`.
- **Widok listy:** ogłoszenia posortowane malejąco po dacie; każda pozycja pokazuje tytuł, datę i początek treści (tekst bez tagów HTML, przycięty CSS-em do 2 linii). Nieprzeczytane mają kropkę przy tytule. Na dole przycisk „Oznacz wszystkie jako przeczytane” (nieaktywny, gdy nic nie jest nieprzeczytane).
- **Widok ogłoszenia:** kliknięcie pozycji przełącza modal na pełną treść (tytuł, data, HTML) z przyciskiem „Wróć” do listy; wejście oznacza ogłoszenie jako przeczytane.
- Zamknięcie i ponowne otwarcie modala zaczyna od widoku listy.

## Stan

W store (pinia):
- `announcements: Announcement[]`
- `readAnnouncements: string[]` — trzymane w localStorage pod kluczem `readAnnouncements`
- getter liczby nieprzeczytanych
- akcje `loadAnnouncements()`, `markAnnouncementRead(id)`, `markAllAnnouncementsRead()`

Po udanym wczytaniu pliku z `readAnnouncements` usuwane są id, których już nie ma w pliku.

## Do decyzji implementującego

- Dokładne style treści HTML (minimalne: `p`, `a`, `ul`/`ol`, odstępy) — spójne z motywem naive-ui jasnym i ciemnym.
- Sposób wyciągania tekstu do podglądu (np. `DOMParser` + `textContent`).
