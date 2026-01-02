# Plan Implementacji: Ożywienie Panelu Deweloperskiego

## Cel
Transformacja statycznego prototypu HTML/JS w w pełni funkcjonalną aplikację typu "Personal Knowledge Ecosystem" z integracją AI.

## Wymagania Wstępne (Do przygotowania przez Użytkownika)
- [ ] **OpenAI API Key** (lub alternatywa: Gemini/Anthropic) - do analizy treści.
- [ ] **GitHub Personal Access Token** - do pobierania statusu projektów.
- [ ] Zainstalowany Node.js (już dostępny w środowisku).

---

## Faza 1: Fundamenty Danych (CRUD & Persystencja)
Cel: Umożliwienie trwałej pracy z danymi bez utraty postępów po odświeżeniu.

1.  **Implementacja LocalStorage**
    - [ ] Zmodyfikowanie `state` w `app.js` tak, aby ładował się z `localStorage`.
    - [ ] Auto-zapis przy każdej zmianie (dodanie, przesunięcie, edycja).
    
2.  **Modal Edycji Karty**
    - [ ] Stworzenie HTML/CSS dla okna modalnego (overlay).
    - [ ] Logika otwierania modala po kliknięciu w kartę.
    - [ ] Pola edycji: Tytuł, Treść/Opis, Tagi, Typ (Video/Link/Code).
    - [ ] Przycisk "Usuń kartę".

---

## Faza 2: Backend Middleware (Node.js)
Cel: Obsługa zapytań do zewnętrznych API, omijanie CORS, scraping treści.

1.  **Konfiguracja Serwera**
    - [ ] Inicjalizacja `package.json` i instalacja zależności (`express`, `cors`, `dotenv`, `axios`, `openai`).
    - [ ] Utworzenie `server/server.js`.
    
2.  **Endpointy**
    - [ ] `POST /api/analyze` - przyjmuje tekst/url, zwraca sugestie tagów i podsumowanie (OpenAI).
    - [ ] `GET /api/github/projects` - proxy do GitHub API.
    - [ ] `POST /api/fetch-metadata` - pobiera tytuł/opis z podanego URL (dla linków YT/Reddit).

---

## Faza 3: Integracja AI (Frontend <-> Backend)
Cel: Prawdziwa analiza treści w czasie rzeczywistym.

1.  **Podpięcie "Nowy Wpis"**
    - [ ] Gdy użytkownik wkleja link, frontend pyta backend o metadane (tytuł, obrazek).
    
2.  **Podpięcie Centrum AI**
    - [ ] Funkcja `analyzeEntry` nie używa już "if-else" na sztywno.
    - [ ] Wywołuje `fetch('/api/analyze')`.
    - [ ] Wyświetla prawdziwą odpowiedź modelu w panelu bocznym.

---

## Faza 4: Integracja GitHub
Cel: Prawdziwy podgląd statusu prac.

1.  **Konfiguracja**
    - [ ] Użytkownik podaje nazwy repozytoriów do śledzenia w ustawieniach (lub w pliku .env).
    
2.  **Widżet Panelu Bocznego**
    - [ ] Pobieranie listy ostatnich commitów / statusu ostatniego workflow run.
    - [ ] Wyświetlanie "Live" statusu w panelu.

---

## Faza 5 (Opcjonalna): Zaawansowane Funkcje
- [ ] **Baza Danych**: Prmigrowanie z LocalStorage na SQLite/MongoDB (jeśli danych będzie dużo).
- [ ] **Multi-user**: Logowanie i sesje.
- [ ] **Voice Notes**: Integracja z Web Speech API do dyktowania notatek.
