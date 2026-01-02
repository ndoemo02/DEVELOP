require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// OpenAI Config
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// Endpoint: Health Check
app.get('/', (req, res) => {
    res.send('Backend AI działa! 🚀');
});

// Endpoint: Analyze Text/URL
app.post('/api/analyze', async (req, res) => {
    const { title, content, type } = req.body;

    if (!title) {
        return res.status(400).json({ error: 'Brak tytułu' });
    }

    try {
        const prompt = `
        Jesteś asystentem AI dla programisty. Przeanalizuj poniższy wpis i zwróć odpowiedź w formacie JSON.
        
        Wpis:
        Tytuł: "${title}"
        Typ: "${type}"
        Treść/URL: "${content || ''}"

        Twoje zadanie:
        1. Zaproponuj 1-2 precyzyjne tagi techniczne (np. React, Backend, UI/UX, DevOps, Testing).
        2. Jeśli to link (YouTube/Artykuł), wygeneruj bardzo krótkie podsumowanie (max 1 zdanie) co to prawdopodobnie jest.
        3. Jeśli to kod, opisz co robi w 3 słowach.

        Format odpowiedzi JSON:
        {
            "suggestedTag": "GłównyTag",
            "summary": "Jednozdaniowe podsumowanie po polsku.",
            "confidence": 0.9
        }
        `;

        const completion = await openai.chat.completions.create({
            messages: [{ role: "system", content: "You are a helpful assistant that replies in JSON." }, { role: "user", content: prompt }],
            model: "gpt-4o-mini", // Szybki i tani model (lub gpt-3.5-turbo)
            response_format: { type: "json_object" },
        });

        const result = JSON.parse(completion.choices[0].message.content);
        res.json(result);

    } catch (error) {
        console.error('Błąd OpenAI:', error);
        res.status(500).json({ error: 'Błąd analizy AI', details: error.message });
    }
});

app.listen(port, () => {
    console.log(`Serwer AI nasłuchuje na porcie ${port}`);
});
