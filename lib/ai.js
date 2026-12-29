export async function callGeminiIfConfigured(prompt, systemInstruction = '', history = []) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey || apiKey.includes('your_')) {
        return null
    }

    try {
        const contents = [
            ...history
                .filter((m) => m?.text && (m.role === 'user' || m.role === 'assistant'))
                .slice(-6)
                .map((m) => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: String(m.text) }],
                })),
            { role: 'user', parts: [{ text: prompt }] },
        ]

        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...(systemInstruction
                        ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
                        : {}),
                    contents,
                    generationConfig: { temperature: 0.35, maxOutputTokens: 900 },
                }),
            }
        )

        if (!res.ok) return null
        const data = await res.json()
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || null
    } catch {
        return null
    }
}
