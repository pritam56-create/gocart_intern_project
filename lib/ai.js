export async function callGeminiIfConfigured(prompt, systemInstruction = '') {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey || apiKey.includes('your_')) {
        return null
    }

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...(systemInstruction
                        ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
                        : {}),
                    contents: [{ role: 'user', parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
                }),
            }
        )

        if (!res.ok) return null
        const data = await res.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
        return text || null
    } catch {
        return null
    }
}
