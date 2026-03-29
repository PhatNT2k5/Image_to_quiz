import { Question } from "../types";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openrouter/auto";
const OPENROUTER_ALLOWED_MODELS = process.env.OPENROUTER_ALLOWED_MODELS || "*/*:free";
const OPENROUTER_APP_NAME = process.env.OPENROUTER_APP_NAME || "Image_to_quiz";
const DEFAULT_OPENROUTER_FREE_MODELS = [
  "nvidia/nemotron-nano-12b-v2-vl:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
  "google/gemma-3-12b-it:free"
];

const OPENROUTER_FREE_MODELS = (process.env.OPENROUTER_FREE_MODELS || DEFAULT_OPENROUTER_FREE_MODELS.join(","))
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean)
  .slice(0, 3);

const FREE_MODELS_FOR_ROUTING = OPENROUTER_FREE_MODELS.length > 0
  ? OPENROUTER_FREE_MODELS
  : DEFAULT_OPENROUTER_FREE_MODELS;

function parseAllowedModels() {
  return OPENROUTER_ALLOWED_MODELS
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseResetTimeMs(response: Response, payload?: unknown): number | null {
  const metadataHeaders = (payload as { error?: { metadata?: { headers?: Record<string, string> } } })
    ?.error
    ?.metadata
    ?.headers;

  const headerValue = response.headers.get("x-ratelimit-reset") || metadataHeaders?.["X-RateLimit-Reset"];
  if (!headerValue) return null;

  const numeric = Number(headerValue);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;

  return numeric > 1_000_000_000_000 ? numeric : numeric * 1000;
}

async function sendOpenRouterRequest(requestBody: Record<string, unknown>, maxRetries = 2): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": window.location.origin,
        "X-Title": OPENROUTER_APP_NAME
      },
      body: JSON.stringify(requestBody)
    });

    if (response.ok || response.status !== 429 || attempt >= maxRetries) {
      return response;
    }

    let payload: unknown = null;
    try {
      payload = await response.clone().json();
    } catch {
      payload = null;
    }

    const resetAt = parseResetTimeMs(response, payload);
    const waitMs = resetAt
      ? Math.max(1000, Math.min(65_000, resetAt - Date.now() + 500))
      : (attempt + 1) * 5000;

    await sleep(waitMs);
  }

  throw new Error("No response from OpenRouter");
}

export async function processImageToQuestion(base64Image: string, mimeType: string): Promise<Partial<Question>> {
  const prompt = `
    Analyze this image which contains a multiple-choice question.
    Extract the question text and all available options (A, B, C, D, etc.).
    Return ONLY valid JSON in this exact shape:
    {
      "questionText": "...",
      "options": [{ "label": "A", "text": "..." }],
      "correctAnswers": ["A", "C"]
    }
    IMPORTANT: Always provide the correct answers in the array.
    - If the correct answers are marked/highlighted in the image, identify them.
    - If the correct answers are NOT visible or marked in the image, use your knowledge to determine the correct answer(s) based on the question content and options provided.
    - Never return an empty correctAnswers array.
  `;

  if (!OPENROUTER_API_KEY) {
    throw new Error("Missing OPENROUTER_API_KEY. Please set it in .env.local");
  }

  const allowedModels = parseAllowedModels();
  const hasFreeRestriction = allowedModels.some((pattern) => pattern.includes(":free"));

  const baseBody = {
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: base64Image } }
        ]
      }
    ],
    temperature: 0.1
  };

  const body: Record<string, unknown> = {
    ...baseBody,
    model: OPENROUTER_MODEL
  };

  if (OPENROUTER_MODEL === "openrouter/auto" && hasFreeRestriction) {
    body.models = FREE_MODELS_FOR_ROUTING;
    body.provider = {
      sort: {
        by: "price",
        partition: "none"
      }
    };
    delete body.model;
  } else if (OPENROUTER_MODEL === "openrouter/auto" && allowedModels.length > 0) {
    body.plugins = [
      {
        id: "auto-router",
        allowed_models: allowedModels
      }
    ];
  }

  let response = await sendOpenRouterRequest(body);

  if (!response.ok && response.status === 404 && OPENROUTER_MODEL === "openrouter/auto" && hasFreeRestriction) {
    const fallbackBody: Record<string, unknown> = {
      ...baseBody,
      models: FREE_MODELS_FOR_ROUTING,
      provider: {
        sort: {
          by: "price",
          partition: "none"
        }
      }
    };

    response = await sendOpenRouterRequest(fallbackBody);
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;

  const rawText = Array.isArray(content)
    ? content.map((part: { type?: string; text?: string }) => part?.text || "").join("\n")
    : content || "";

  try {
    const normalized = rawText.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
    return JSON.parse(normalized || "{}");
  } catch (e) {
    console.error("Failed to parse OpenRouter response", e, rawText);
    throw new Error("Failed to process image content");
  }
}
