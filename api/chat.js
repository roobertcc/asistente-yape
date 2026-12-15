export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const msgs = req.body.msgs || req.body.messages;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res
        .status(500)
        .json({ error: "Falta configurar GEMINI_API_KEY en Vercel" });
    }

    // Traducimos el formato de mensajes de Claude al formato de Google Gemini
    const contents = msgs.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: contents,
          generationConfig: {
            responseMimeType: "application/json", // Garantiza que siempre devuelva JSON válido
            temperature: 0.2,
          },
        }),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.error?.message || "Error en Gemini" });
    }

    const textoRespuesta =
      data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Devolvemos { text: ... } porque así exactamente lo espera tu función ask()
    res.status(200).json({ text: textoRespuesta });
  } catch (error) {
    res.status(500).json({ error: "Error interno conectando con la IA" });
  }
}
