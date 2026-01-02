import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const GITHUB_TOKEN = Deno.env.get('GITHUB_TOKEN')
        if (!GITHUB_TOKEN) throw new Error('Missing GITHUB_TOKEN')

        // Przykładowo pobieramy eventy usera (aktywność) lub konkretne repo
        // Tutaj pobieramy 3 ostatnie zaktualizowane repozytoria użytkownika będącego właścicielem tokenu
        const response = await fetch('https://api.github.com/user/repos?sort=updated&per_page=3', {
            headers: {
                'Authorization': `Bearer ${GITHUB_TOKEN}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        })

        if (!response.ok) {
            throw new Error(`GitHub API Error: ${response.statusText}`)
        }

        const repos = await response.json()

        // Mapujemy na format naszego panelu
        const projects = repos.map((repo: any) => ({
            name: repo.name,
            progress: Math.floor(Math.random() * 40) + 60, // Symulacja postępu (GitHub nie ma pola "progress")
            status: repo.archived ? 'planning' : 'active',
            statusText: repo.archived ? 'Archiwum' : 'Aktywny',
            url: repo.html_url
        }))

        return new Response(JSON.stringify(projects), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        })

    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
        })
    }
})
