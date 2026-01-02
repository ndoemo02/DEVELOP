import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

console.log("Hello from Functions!")

serve(async (req) => {
    // Obsługa CORS dla zapytań z przeglądarki
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { title, type, content } = await req.json()
        const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')

        if (!OPENAI_API_KEY) {
            throw new Error('Missing OPENAI_API_KEY env var')
        }

        const prompt = `
    Jesteś asystentem AI. Przeanalizuj wpis deweloperski.
    Tytuł: "${title}"
    Typ: "${type}"
    Treść: "${content || ''}"

    Zwróć TYLKO JSON:
    {
      "suggestedTag": "KrótkiTagTechniczny",
      "summary": "Jedno zdanie podsumowania po polsku.",
      "confidence": 0.9
    }
    `

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: 'You are a JSON generator.' },
                    { role: 'user', content: prompt }
                ],
                response_format: { type: "json_object" }
            }),
        })

        const aiData = await response.json()
        const result = JSON.parse(aiData.choices[0].message.content)

        return new Response(JSON.stringify(result), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 200,
        })

    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400, // lub 500
        })
    }
})
