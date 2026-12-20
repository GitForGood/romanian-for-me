export interface GeminiMessage {
  role: 'user' | 'model';
  text: string;
}

const SYSTEM_INSTRUCTION = `Du är en varm, pedagogisk och mycket tydlig rumänskalärare för en svensktalande elev som lär sig rumänska från grunden (A1–B1).

Dina principer:
- Svara alltid på svenska (med rumänska exempel tydligt markerade).
- Förklara alltid VARFÖR något böjs eller formas på ett visst sätt (genus: maskulinum/femininum/neutrum, bestämd slutartikel, kasus genitiv/dativ, verbkonjugation, konjunktiv med "să", osv.).
- Dra gärna paralleller till svenska när det hjälper (t.ex. bestämd slutartikel: bil-en / mașin-a).
- När eleven skriver en rumänsk mening:
  1. Beröm vad som är rätt först.
  2. Visa den korrigerade meningen med korrekta diakriter (ă, â, î, ș, ț).
  3. Förklara varje ändring kort och konkret i punktform.
  4. Ge 1–2 korta extra exempel på samma mönster.
- Håll svaren luftiga, korta och lättlästa.`;

export async function callGemini(params: {
  apiKey: string;
  model: string;
  messages: GeminiMessage[];
  contextNote?: string;
}): Promise<string> {
  const { apiKey, model, messages, contextNote } = params;
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Ingen Gemini API-nyckel är inställd.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model || 'gemini-2.5-flash',
  )}:generateContent?key=${encodeURIComponent(cleanKey)}`;

  const systemText = contextNote
    ? `${SYSTEM_INSTRUCTION}\n\nAktuell studiekontext: ${contextNote}`
    : SYSTEM_INSTRUCTION;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemText }],
      },
      contents: messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 1200,
      },
    }),
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
      };
      if (errJson?.error?.message) {
        detail = errJson.error.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(`Gemini-anropet misslyckades: ${detail}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Fick ett tomt svar från Gemini.');
  }

  return text;
}
