// pages/api/claude.js
// Secure server-side proxy for Anthropic API.
// Supports plain text AND vision (multipart content with base64 images).

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// 25 MB — enough for a few high-res photos per message
export const config = { api: { bodyParser: { sizeLimit: "25mb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured in environment variables." });
  }

  try {
    const {
      system,
      messages,
      max_tokens = 1200,
      model = "claude-haiku-4-5-20251001",
    } = req.body;

    if (!messages?.length) return res.status(400).json({ error: "messages required" });

    // Normalise messages — ensure each has valid role + content format
    const normalised = messages.map(m => {
      // If content is already an array (multipart — vision), pass through
      if (Array.isArray(m.content)) return { role: m.role, content: m.content };
      // Plain string content
      return { role: m.role, content: String(m.content || "") };
    });

    const params = { model, max_tokens, messages: normalised };
    if (system) params.system = system;

    const response = await client.messages.create(params);
    return res.status(200).json(response);

  } catch (err) {
    console.error("[claude.js]", err.message);
    return res.status(err.status || 500).json({ error: err.message || "Claude API error" });
  }
}
