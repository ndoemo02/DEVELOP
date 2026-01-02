# 🚀 Developer Panel & Knowledge Hub

Osobisty dashboard deweloperski typu "Second Brain". Integruje notatki, linki (YouTube/Reddit) i status projektów w jednym miejscu, wykorzystując AI do automatycznej kategoryzacji i podsumowań.

![Developer Panel Screenshot](public/screenshot.png)

## ✨ Funkcjonalności

- **🧠 AI Analysis Hub**: Automatyczna analiza nowych wpisów. AI sugeruje tagi (np. "React", "Backend") i generuje podsumowania treści.
- **🗄️ Supabase Backend**: Pełna synchronizacja danych w chmurze (PostgreSQL). Dane są bezpieczne i dostępne z każdego urządzenia.
- **⚡ Edge Functions**: Logika biznesowa (połączenie z OpenAI i GitHub) działa na serwerach Supabase Edge (Deno).
- **🐙 GitHub Integration**: Podgląd statusu prywatnych repozytoriów (Active/Archived) w czasie rzeczywistym.
- **🎨 Modern UI**: Ciemny motyw, Glassmorphism, Drag & Drop (Kanban).

## 🛠️ Technologie

- **Frontend**: Vanilla JS (ES6+), CSS3 (Variables), HTML5.
- **Backend / DB**: Supabase (PostgreSQL, Realtime).
- **API / Logic**: Supabase Edge Functions (Deno, TypeScript).
- **AI**: OpenAI GPT-4o-mini.

## 🚀 Instalacja i Uruchomienie

### 1. Klonowanie repozytorium
```bash
git clone https://github.com/twoj-user/developer-panel.git
cd developer-panel
```

### 2. Konfiguracja Zmiennych
Skopiuj `scripts/config.example.js` do `scripts/config.js` i uzupełnij klucze publiczne Supabase.

```javascript
const SUPABASE_URL = 'TWOJ_URL';
const SUPABASE_ANON_KEY = 'TWOJ_KLUCZ_PUBLICZNY';
```

### 3. Uruchomienie lokalne
Możesz użyć dowolnego serwera statycznego, np. `serve` lub `Live Server`.

```bash
npx serve .
```
Aplikacja dostępna pod `http://localhost:3000`.

## ☁️ Wdrożenie (Supabase Edge Functions)

Jeśli chcesz zaktualizować logikę backendową (folder `supabase/functions`):

```bash
npx supabase login
npx supabase functions deploy analyze-entry --project-ref twoj-project-id
npx supabase functions deploy github-status --project-ref twoj-project-id
```

Pamiętaj o ustawieniu sekretów w panelu Supabase: `OPENAI_API_KEY`, `GITHUB_TOKEN`.

---
*Created by FlowAssistant*
