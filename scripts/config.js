// Konfiguracja Supabase
// WKLEJ TUTAJ SWOJE KLUCZE Z SUPABASE (Settings -> API)

const SUPABASE_URL = 'https://ummwajytacqvfbrbpgyf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVtbXdhanl0YWNxdmZicmJwZ3lmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczMzAxODMsImV4cCI6MjA4MjkwNjE4M30.kxGmjXfvCHan8B4tq17eH9fdtufce2n8rP36HizASUk';

// Inicjalizacja klienta (nadpisujemy globalną zmienną biblioteki)
// Używamy window.supabase aby uniknąć błędów 'Identifier has already been declared'
window.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
