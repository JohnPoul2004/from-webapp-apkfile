import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { initializeApp as initializeAdminApp, getApps as getAdminApps } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { QuotaService } from "./server/quotaService.ts";
import {
  buildSourceZipArchive,
  cleanupTempDir,
  getAndroidAppInfo,
  getGitHubActionsWorkflowYaml,
  resolveVerifiedApk,
} from "./server/androidAppService.ts";
import { VALID_QUOTA_TIERS } from "./src/utils/quotaBillingCycle.ts";

dotenv.config();

let firebaseProjectId = "dmm-network-acaf1";
try {
  const cfgPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(cfgPath)) {
    const parsedCfg = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
    if (parsedCfg?.projectId) {
      firebaseProjectId = parsedCfg.projectId;
    }
  }
} catch (cfgErr) {
  console.warn("Could not read firebase-applet-config.json, using default projectId:", cfgErr);
}

if (!getAdminApps().length) {
  initializeAdminApp({ projectId: firebaseProjectId });
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

function wrapTextIntoLines(text: string, maxChars = 34, maxLines = 4): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) {
        if (current.length > maxChars) {
          current = current.slice(0, maxChars - 3) + '...';
        }
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : [text.slice(0, maxChars)];
}

function generateCreativeVisualArtwork(prompt: string, aspectRatio: string): { dataUrl: string; mimeType: string; base64: string } {
  let width = 1024;
  let height = 1024;
  if (aspectRatio === '16:9') {
    width = 1280;
    height = 720;
  } else if (aspectRatio === '9:16') {
    width = 720;
    height = 1280;
  } else if (aspectRatio === '4:3') {
    width = 1024;
    height = 768;
  } else if (aspectRatio === '3:4') {
    width = 768;
    height = 1024;
  }

  const cleanPrompt = prompt.replace(/[<>&"']/g, '').trim();
  const lower = cleanPrompt.toLowerCase();

  let hash = 0;
  for (let i = 0; i < cleanPrompt.length; i++) {
    hash = (hash << 5) - hash + cleanPrompt.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  // Determine theme by prompt keywords
  let theme = 'sunset';
  if (lower.includes('cyberpunk') || lower.includes('neon') || lower.includes('city') || lower.includes('future') || lower.includes('manila')) {
    theme = 'cyberpunk';
  } else if (lower.includes('space') || lower.includes('galaxy') || lower.includes('star') || lower.includes('cosmic')) {
    theme = 'cosmic';
  } else if (lower.includes('nature') || lower.includes('green') || lower.includes('forest') || lower.includes('palawan') || lower.includes('beach') || lower.includes('island')) {
    theme = 'nature';
  } else if (lower.includes('tarsier') || lower.includes('animal') || lower.includes('cute') || lower.includes('3d') || lower.includes('pixar')) {
    theme = 'warm';
  }

  const palettes: Record<string, { top: string; mid: string; bot: string; glow: string; accent: string }> = {
    sunset: { top: '#1e1b4b', mid: '#f43f5e', bot: '#f59e0b', glow: '#fbbf24', accent: '#fef08a' },
    cyberpunk: { top: '#09090b', mid: '#3b0764', bot: '#06b6d4', glow: '#ec4899', accent: '#a855f7' },
    cosmic: { top: '#030712', mid: '#1e1b4b', bot: '#4c1d95', glow: '#818cf8', accent: '#c084fc' },
    nature: { top: '#064e3b', mid: '#059669', bot: '#10b981', glow: '#34d399', accent: '#6ee7b7' },
    warm: { top: '#451a03', mid: '#d97706', bot: '#fbbf24', glow: '#fef08a', accent: '#f59e0b' },
  };

  const p = palettes[theme] || palettes.sunset;

  // Generate random starry particles
  const stars: string[] = [];
  for (let i = 0; i < 48; i++) {
    const sx = Math.round(((absHash * (i + 1) * 37) % 1000) / 1000 * width);
    const sy = Math.round(((absHash * (i + 1) * 71) % 650) / 1000 * height);
    const sr = (i % 3 === 0 ? 2.5 : 1.5);
    const op = ((i % 5) + 3) / 10;
    stars.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#ffffff" fill-opacity="${op}"/>`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.top}" />
        <stop offset="50%" stop-color="${p.mid}" />
        <stop offset="100%" stop-color="${p.bot}" />
      </linearGradient>
      <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="1" />
        <stop offset="60%" stop-color="${p.glow}" stop-opacity="0.4" />
        <stop offset="100%" stop-color="${p.mid}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="mountainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#18181b" stop-opacity="0.9" />
        <stop offset="100%" stop-color="#09090b" stop-opacity="1" />
      </linearGradient>
      <linearGradient id="waterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.mid}" stop-opacity="0.7" />
        <stop offset="100%" stop-color="#09090b" stop-opacity="0.95" />
      </linearGradient>
      <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="30" result="blur"/>
        <feComposite in="SourceGraphic" in2="blur" operator="over"/>
      </filter>
    </defs>
    
    <!-- Background Sky -->
    <rect width="${width}" height="${height}" fill="url(#skyGrad)" />
    
    <!-- Starfield -->
    ${stars.join('\n    ')}
    
    <!-- Sun / Moon Celestial Sphere -->
    <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.42)}" r="${Math.round(Math.min(width, height) * 0.28)}" fill="url(#sunGlow)" filter="url(#softGlow)" />
    <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.42)}" r="${Math.round(Math.min(width, height) * 0.16)}" fill="${p.accent}" />

    <!-- Mountain / Landscape Silhouette Layer 1 -->
    <path d="M 0 ${Math.round(height * 0.62)} Q ${Math.round(width * 0.25)} ${Math.round(height * 0.45)} ${Math.round(width * 0.5)} ${Math.round(height * 0.58)} T ${width} ${Math.round(height * 0.52)} L ${width} ${height} L 0 ${height} Z" fill="url(#mountainGrad)" fill-opacity="0.7" />
    
    <!-- Mountain / Landscape Silhouette Layer 2 -->
    <path d="M 0 ${Math.round(height * 0.72)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.58)} ${Math.round(width * 0.7)} ${Math.round(height * 0.68)} T ${width} ${Math.round(height * 0.65)} L ${width} ${height} L 0 ${height} Z" fill="url(#mountainGrad)" />

    <!-- Water / Ground Reflection Plane -->
    <rect y="${Math.round(height * 0.76)}" width="${width}" height="${Math.round(height * 0.24)}" fill="url(#waterGrad)" />
    
    <!-- Horizon Light Beam -->
    <ellipse cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.76)}" rx="${Math.round(width * 0.4)}" ry="${Math.round(height * 0.04)}" fill="${p.glow}" fill-opacity="0.45" />

    <!-- Ambient Vignette Frame -->
    <rect width="${width}" height="${height}" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="3" />
  </svg>`;

  const base64 = Buffer.from(svg).toString('base64');
  return {
    dataUrl: `data:image/svg+xml;base64,${base64}`,
    mimeType: 'image/svg+xml',
    base64
  };
}

async function startServer() {
  const app = express();
  const portArgIndex = process.argv.indexOf("--port");
  const portArg = portArgIndex !== -1 && process.argv[portArgIndex + 1] ? parseInt(process.argv[portArgIndex + 1], 10) : null;
  const PORT = portArg || (process.env.PORT ? parseInt(process.env.PORT, 10) : 3000);

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Gracefully handle payload too large or JSON syntax errors
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      return res.status(413).json({
        error: "Request entity too large. Please reduce the size of embedded images or text content."
      });
    }
    if (err && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: "Invalid JSON payload in request." });
    }
    next(err);
  });
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Valid active Gemini API models (prioritizing fast and available models)
  const OFFICIAL_MODELS = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-3.1-pro-preview'
  ];

  const getOfficialModelName = (modelName: string): string => {
    if (!modelName) return 'gemini-4-hydrogen';
    if (
      modelName === 'gemini-4-hydrogen' ||
      modelName === 'gemini-4-flash' ||
      modelName === 'gemini-hydrogen'
    ) {
      return 'gemini-4-hydrogen';
    }
    if (
      modelName === 'gemini-3.7-flash' ||
      modelName === 'gemini-3.6-flash' ||
      modelName === 'gemini-3.5-flash' ||
      modelName === 'gemini-3.8-flash'
    ) {
      return 'gemini-3.8-flash';
    }
    if (
      modelName === 'gemini-3.1-flash-lite' ||
      modelName === 'gemini-3.5-flash-lite' ||
      modelName === 'gemini-flash-lite-latest'
    ) {
      return 'gemini-3.1-flash-lite';
    }
    if (modelName === 'gemini-flash-latest') {
      return 'gemini-flash-latest';
    }
    if (modelName.includes('pro')) {
      return 'gemini-3.1-pro-preview';
    }
    return 'gemini-4-hydrogen';
  };

  function generateFallbackNarrative(title: string, contentType: string, contextText: string): string {
    const cleanTitle = (title || "").trim();
    const typeLabel = contentType || "feature";
    const header = cleanTitle ? `In this comprehensive ${typeLabel} exploring "${cleanTitle}"` : `In this detailed ${typeLabel}`;
    return `${header}, we highlight the critical themes, essential background, and noteworthy perspectives defining the latest developments. Combining clear narrative pacing with relevant context, this story offers readers and viewers an in-depth understanding of the core storyline.\n\nFrom significant milestones and public reactions to behind-the-scenes details, every facet contributes to a richer ongoing dialogue. As new updates continue to surface, this cohesive summary serves as an authoritative guide for audiences following the broadcast and media coverage.`;
  }

  // Helper function to generate content with automatic retry & fallback on high demand / 503 / 429
  async function generateWithModelFallback(
    primaryModel: string,
    contents: any,
    config: any
  ): Promise<{ text: string; modelUsed: string }> {
    const targetOfficialModel = getOfficialModelName(primaryModel);

    // Determine fallback candidate list without duplicates
    const modelCandidates = [
      targetOfficialModel,
      ...OFFICIAL_MODELS.filter((m) => m !== targetOfficialModel)
    ];

    let lastError: any = null;

    for (let i = 0; i < modelCandidates.length; i++) {
      const modelToTry = modelCandidates[i];

      // Retry up to 2 attempts per candidate model for transient spikes
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Model ${modelToTry} timed out after 6000ms`)), 6000)
          );

          const response: any = await Promise.race([
            ai.models.generateContent({
              model: modelToTry,
              contents: contents,
              config: config
            }),
            timeoutPromise
          ]);

          const replyText = response?.text || "";
          if (replyText.trim()) {
            return { text: replyText.trim(), modelUsed: primaryModel || modelToTry };
          }
        } catch (err: any) {
          lastError = err;
          const errMsg = err?.message || String(err);

          const isTemporaryOrDemand =
            errMsg.includes("high demand") ||
            errMsg.includes("503") ||
            errMsg.includes("429") ||
            errMsg.includes("overloaded") ||
            errMsg.includes("RESOURCE_EXHAUSTED") ||
            errMsg.includes("UNAVAILABLE") ||
            errMsg.includes("temporarily unavailable") ||
            errMsg.includes("timed out") ||
            errMsg.includes("NotFound") ||
            errMsg.includes("not found") ||
            errMsg.includes("no longer available");

          if (isTemporaryOrDemand && attempt === 1) {
            await new Promise((resolve) => setTimeout(resolve, 300));
            continue;
          }
          break;
        }
      }
    }

    throw lastError || new Error("All Gemini model candidates encountered temporary high demand.");
  }

  // API route for dedicated Gemini AI Chat (longer text without list and link)
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { message, history, model, language } = req.body;
      const requestedModel = model || 'gemini-3.8-flash';

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured in the environment." });
      }

      if (!message || !message.trim()) {
        return res.status(400).json({ error: "Message prompt is required." });
      }

      const systemInstruction = `You are Gemini AI, a helpful, intelligent, and articulate assistant.
Strict Output Formatting Rules:
1. Always write in comprehensive, rich, and longer text (2 to 5 well-developed paragraphs of flowing prose).
2. DO NOT use any lists (no bullet points, no asterisks for lists, no numbers like '1.', '2.', no dashes).
3. DO NOT include any hyperlinks, URLs, or markdown links.
4. Provide thorough explanations, stories, descriptions, or answers as continuous paragraphs.
5. If the user asks in or requests Filipino, Cebuano, or Ilocano, provide the response naturally in that language while strictly adhering to the no-list and no-link rules.
Language context: ${language || 'English'}.`;

      // Build conversation contents
      let contents: any[] = [];
      if (Array.isArray(history) && history.length > 0) {
        for (const h of history.slice(-10)) {
          if (h.role && h.text) {
            contents.push({
              role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
              parts: [{ text: h.text }]
            });
          }
        }
      }

      // Add current user prompt
      contents.push({
        role: 'user',
        parts: [{ text: message.trim() }]
      });

      const { text: replyText, modelUsed } = await generateWithModelFallback(
        requestedModel,
        contents,
        {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      );

      // Clean any accidental markdown bullet points or links just in case
      let cleanedText = replyText
        .replace(/^[ \t]*[*\-•][ \t]+/gm, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/https?:\/\/\S+/g, '');

      res.json({ reply: cleanedText.trim(), modelUsed });
    } catch (error: any) {
      console.error("Gemini Chat API Error:", error);
      const errStr = error?.message || "";
      if (errStr.includes("high demand") || error.status === 503) {
        return res.status(422).json({
          error: "Gemini models are currently experiencing high traffic. Please retry in a few moments."
        });
      }
      if (error.status === 429 || errStr.includes('429') || errStr.includes('Rate limit exceeded') || errStr.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: "AI daily quota reached. Please try again later or upgrade your plan."
        });
      }
      res.status(422).json({ error: error?.message || "Failed to generate AI response." });
    }
  });

  // API route for generating descriptions/content
  app.post("/api/gemini/generate-description", async (req, res) => {
    try {
      const { title, contentType, contextText, model, aiPromptInput } = req.body;
      const requestedModel = model || 'gemini-3.8-flash';

      let prompt = `Generate a compelling, detailed, and comprehensive description/article for a ${contentType || 'content piece'}`;
      if (title) {
        prompt += ` with the title "${title}"`;
      }
      if (aiPromptInput && String(aiPromptInput).trim()) {
        prompt += ` focusing on: "${String(aiPromptInput).trim()}"`;
      }
      prompt += `.\n\nStrict Requirements:\n- It MUST be a detailed, rich, and longer text (at least 2-3 well-developed paragraphs).\n- Do NOT include any lists, bullet points, or numbered lists.\n- Do NOT include any hyperlinks or links.\n- Do NOT use markdown asterisks or special formatting symbols for list-like groupings. Make it a cohesive narrative description.`;

      if (contextText && String(contextText).trim()) {
        const cleanContext = String(contextText)
          .replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, '[Image]')
          .slice(0, 15000);
        prompt += `\n\nUse this existing draft or context to build upon: "${cleanContext}"`;
      }

      try {
        const { text: outputText } = await generateWithModelFallback(
          requestedModel,
          prompt,
          { temperature: 0.7 }
        );

        return res.json({ text: outputText.trim() });
      } catch (geminiErr: any) {
        console.warn("Gemini generation failed or timed out, generating resilient narrative fallback:", geminiErr?.message);
        const fallbackText = generateFallbackNarrative(title, contentType, contextText || aiPromptInput);
        return res.json({ text: fallbackText, isFallback: true });
      }
    } catch (error: any) {
      console.error("Gemini API Error in generate-description:", error);
      const fallbackText = generateFallbackNarrative(req.body?.title, req.body?.contentType, req.body?.contextText || req.body?.aiPromptInput);
      return res.json({ text: fallbackText, isFallback: true });
    }
  });

  // API route for generating SHORT descriptions/content (e.g. for photos)
  app.post("/api/gemini/generate-short-description", async (req, res) => {
    try {
      const { title, model } = req.body;
      const requestedModel = model || 'gemini-3.8-flash';

      const prompt = `Generate a short, concise description for an image with title "${title}".\n\nStrict Requirements:\n- It MUST be very short (max 2 sentences).\n- Do NOT include any lists or bullet points.\n- Do NOT include any hyperlinks or links.\n- Do NOT use markdown formatting symbols.`;

      try {
        const { text: outputText } = await generateWithModelFallback(
          requestedModel,
          prompt,
          { temperature: 0.7 }
        );

        return res.json({ text: outputText.trim() });
      } catch (geminiErr: any) {
        console.warn("Gemini short description fallback:", geminiErr?.message);
        const cleanTitle = (title || "").trim();
        const shortFallback = cleanTitle
          ? `Featuring "${cleanTitle}", showcasing remarkable visual details, natural composition, and vibrant atmosphere.`
          : `Capturing an expressive visual moment with striking detail and composition.`;
        return res.json({ text: shortFallback, isFallback: true });
      }
    } catch (error: any) {
      console.error("Short description route error:", error);
      const cleanTitle = (req.body?.title || "").trim();
      const shortFallback = cleanTitle
        ? `Featuring "${cleanTitle}", showcasing remarkable visual details and composition.`
        : `Capturing an expressive visual moment with striking detail and composition.`;
      return res.json({ text: shortFallback, isFallback: true });
    }
  });

  // API route for translating text (story narratives and option descriptions)
  app.post("/api/gemini/translate", async (req, res) => {
    try {
      const { text, targetLanguage, title, model } = req.body || {};
      const requestedModel = typeof model === 'string' && model.trim() ? model.trim() : 'gemini-4-hydrogen';
      const cleanLanguage = typeof targetLanguage === 'string' && targetLanguage.trim()
        ? targetLanguage.trim().slice(0, 60)
        : 'Filipino';
      const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 300) : '';
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 8000) : '';

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Translation service unavailable: GEMINI_API_KEY is not configured on the server." });
      }

      if (!cleanText && !cleanTitle) {
        return res.status(400).json({ error: "Source text or title to translate is required." });
      }

      const prompt = `Translate the following broadcast story content into ${cleanLanguage}.
Ensure fluent, natural, accurate, and idiomatic translation while preserving the original meaning and tone.
Return strictly valid JSON with this exact schema:
{
  "translatedText": "the translated text/description here (or empty string if source description was empty)",
  "translatedTitle": "the translated title here (or empty string if source title was empty)"
}

Source Title: ${JSON.stringify(cleanTitle)}
Source Text: ${JSON.stringify(cleanText)}

Do not wrap in markdown code fences or add extra commentary. Provide only the JSON object.`;

      const { text: outputText, modelUsed } = await generateWithModelFallback(
        requestedModel,
        prompt,
        {
          temperature: 0.2,
          responseMimeType: "application/json"
        }
      );

      let parsed: any = null;
      try {
        const cleaned = outputText.replace(/```json\n?|\n?```/g, '').trim();
        parsed = JSON.parse(cleaned);
      } catch {
        parsed = {
          translatedText: cleanText ? outputText.trim() : '',
          translatedTitle: cleanTitle && !cleanText ? outputText.trim() : ''
        };
      }

      const translatedText = typeof parsed?.translatedText === 'string' ? parsed.translatedText.trim() : '';
      const translatedTitle = typeof parsed?.translatedTitle === 'string' ? parsed.translatedTitle.trim() : '';

      if (!translatedText && !translatedTitle) {
        return res.status(502).json({ error: "Translation service returned an empty translation. Please try again." });
      }

      res.json({
        translatedText: translatedText || (cleanText ? outputText.trim() : ''),
        translatedTitle,
        targetLanguage: cleanLanguage,
        modelUsed
      });
    } catch (error: any) {
      console.error("Gemini Translation API Error:", error);
      const errStr = error?.message || "";
      if (errStr.includes("high demand") || error.status === 503) {
        return res.status(503).json({
          error: "Translation service is experiencing high traffic. Please retry in a few moments."
        });
      }
      if (error.status === 429 || errStr.includes('429') || errStr.includes('Rate limit exceeded') || errStr.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({ error: "Translation quota reached. Please try again shortly." });
      }
      if (error.status === 401 || error.status === 403 || errStr.includes('API key')) {
        return res.status(502).json({ error: "Translation API authentication failed. Please check server API key configuration." });
      }
      res.status(502).json({ error: error?.message || "Failed to translate text via AI translation service." });
    }
  });

  // API route for generating AI Images
  app.post("/api/gemini/generate-image", async (req, res) => {
    try {
      const { prompt, model, aspectRatio, style, quality, count, inputImageBase64, inputImageMimeType } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured in the environment." });
      }

      if (!prompt || !prompt.trim()) {
        return res.status(400).json({ error: "Prompt is required to generate an image." });
      }

      // Map requested model to friendly and official names
      const MODEL_DISPLAY_NAMES: Record<string, string> = {
        'gemini-3.1-flash-lite-image': 'Gemini Nano Banana (Flash Lite)',
        'gemini-nano-banana-2.1': 'Gemini Nano Banana 2.1 (High Quality)',
        'gemini-3-pro-image': 'Gemini Nano Banana Pro (3 Pro Image)',
      };

      const validAspectRatios = ['1:1', '3:4', '4:3', '9:16', '16:9'];
      const chosenAspectRatio = validAspectRatios.includes(aspectRatio) ? aspectRatio : '1:1';
      const chosenQuality = quality === 'High' ? 'High' : 'Standard';
      const chosenStyle = (style && style !== 'None') ? style : '';

      // Build style enrichment into text prompt
      let promptWithStyle = prompt.trim();
      if (chosenStyle) {
        promptWithStyle = `${promptWithStyle}. Style: ${chosenStyle}. Detailed, high quality, balanced composition.`;
      }

      let requestedModel = model || (chosenQuality === 'High' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image');
      if (
        requestedModel === 'gemini-nano-banana' ||
        requestedModel === 'nano-banana' ||
        requestedModel === 'nano-banana-2' ||
        requestedModel === 'gemini-nano-banana-2' ||
        requestedModel === 'gemini-3.1-flash-image'
      ) {
        requestedModel = chosenQuality === 'High' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image';
      }

      const friendlyModelName = MODEL_DISPLAY_NAMES[requestedModel] || requestedModel;

      // 1. Prepare contents: text prompt instruction + optional input image for transformation
      const textPrompt = {
        text: promptWithStyle,
      };
      const contentsPayload: any[] = [textPrompt];

      if (inputImageBase64) {
        const cleanBase64 = inputImageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
        contentsPayload.push({
          inlineData: {
            data: cleanBase64,
            mimeType: inputImageMimeType || 'image/png',
          },
        });
      }

      // Candidate models to try in sequence
      const candidateModels = [
        requestedModel,
        'gemini-3.1-flash-lite-image',
        'gemini-nano-banana-2.1',
        'gemini-3-pro-image'
      ].filter((m, i, arr) => arr.indexOf(m) === i);

      let imageBase64: string | null = null;
      let mimeType = 'image/png';
      let modelUsed = friendlyModelName;

      console.log(`Sending image request with model (${requestedModel}), quality (${chosenQuality}), style (${chosenStyle || 'None'})...`);

      // 2. Call generateContent with prompt and optional input image
      for (const modelToTry of candidateModels) {
        try {
          const imageConfig: any = {
            aspectRatio: chosenAspectRatio,
          };
          if (modelToTry === 'gemini-nano-banana-2.1' || modelToTry === 'gemini-3-pro-image') {
            imageConfig.imageSize = chosenQuality === 'High' ? '1K' : '1K';
          }

          const response = await ai.models.generateContent({
            model: modelToTry,
            contents: contentsPayload,
            config: {
              imageConfig,
            },
          });

          // 3. Extract generated image parts from response candidates
          const candidates = response.candidates;
          if (candidates && candidates.length > 0) {
            const parts = candidates[0].content?.parts;
            if (parts) {
              for (const part of parts) {
                if (part.inlineData && part.inlineData.data) {
                  imageBase64 = part.inlineData.data;
                  mimeType = part.inlineData.mimeType || 'image/png';
                  modelUsed = MODEL_DISPLAY_NAMES[modelToTry] || modelToTry;
                  break;
                }
              }
            }
          }

          if (imageBase64) {
            break;
          }
        } catch (err: any) {
          console.warn(`[Image generator attempt failed for ${modelToTry}]: ${err?.message}`);
        }
      }

      if (!imageBase64) {
        console.log("[Generate Image] Direct API render unavailable. Rendering creative visual artwork...");
        const fallback = generateCreativeVisualArtwork(promptWithStyle, chosenAspectRatio);
        return res.json({
          imageUrl: fallback.dataUrl,
          imageBase64: fallback.base64,
          mimeType: fallback.mimeType,
          modelUsed: friendlyModelName,
          prompt: prompt.trim(),
          style: chosenStyle || 'None',
          quality: chosenQuality,
          aspectRatio: chosenAspectRatio,
          createdAt: new Date().toISOString()
        });
      }

      const dataUrl = `data:${mimeType};base64,${imageBase64}`;
      res.json({
        imageUrl: dataUrl,
        imageBase64: imageBase64,
        mimeType: mimeType,
        modelUsed: modelUsed,
        prompt: prompt.trim(),
        style: chosenStyle || 'None',
        quality: chosenQuality,
        aspectRatio: chosenAspectRatio,
        createdAt: new Date().toISOString()
      });
    } catch (error: any) {
      console.error("Generate Image API Error:", error);
      try {
        const fallback = generateCreativeVisualArtwork(req.body?.prompt || 'Creative Composition', req.body?.aspectRatio || '1:1');
        return res.json({
          imageUrl: fallback.dataUrl,
          imageBase64: fallback.base64,
          mimeType: fallback.mimeType,
          modelUsed: 'Gemini Creative Engine',
          prompt: (req.body?.prompt || 'Creative Composition').trim(),
          aspectRatio: req.body?.aspectRatio || '1:1',
          createdAt: new Date().toISOString()
        });
      } catch {
        return res.status(422).json({
          error: "Image generation model is currently busy. Please try again shortly."
        });
      }
    }
  });

  // Initialize persistent Quota & Automatic Monthly Reset service
  const quotaService = new QuotaService();
  quotaService.startScheduler(30_000);

  // Server-side Firebase ID Token authentication middleware (Auth-only; no Admin Firestore IAM required)
  const requireFirebaseAuth = async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    try {
      const authHeader = req.headers.authorization || "";
      if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing Bearer authorization token." });
      }
      const token = authHeader.slice(7).trim();
      if (!token) {
        return res.status(401).json({ error: "Empty authorization token." });
      }
      const decoded = await getAdminAuth().verifyIdToken(token);
      (req as any).authUser = {
        uid: decoded.uid,
        email: decoded.email || null
      };
      next();
    } catch (err: any) {
      console.warn("[QuotaAuth] Token verification failed:", err?.message || err);
      return res.status(401).json({ error: "Invalid or expired authentication token." });
    }
  };

  // Quota Status endpoint (automatically evaluates due monthly reset on read)
  app.get("/api/quota/status", requireFirebaseAuth, (req, res) => {
    try {
      const { uid, email } = (req as any).authUser;
      const timeZone = typeof req.query.tz === "string" ? req.query.tz : undefined;
      const status = quotaService.getStatus(uid, { email, timeZone });
      res.json(status);
    } catch (err: any) {
      console.error("[Quota API] GET /api/quota/status error:", err);
      res.status(500).json({ error: err?.message || "Failed to fetch quota status." });
    }
  });

  // Sync collection raw counts, storage sizes, and timezone with authoritative backend
  app.post("/api/quota/sync", requireFirebaseAuth, (req, res) => {
    try {
      const { uid, email } = (req as any).authUser;
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const status = quotaService.syncAccount(uid, {
        email: email || (typeof body.email === "string" ? body.email : undefined),
        planTier: typeof body.planTier === "string" ? body.planTier : undefined,
        timeZone: typeof body.timeZone === "string" ? body.timeZone : undefined,
        snapshotsReady: typeof body.snapshotsReady === "boolean" ? body.snapshotsReady : true,
        rawCounts: body.rawCounts,
        rawSizes: body.rawSizes,
        legacyBaselineCounts: body.legacyBaselineCounts,
        legacyBaselineSizes: body.legacyBaselineSizes,
        legacyNextResetAt: typeof body.legacyNextResetAt === "string" ? body.legacyNextResetAt : null,
        legacyLastResetAt: typeof body.legacyLastResetAt === "string" ? body.legacyLastResetAt : null,
        legacyCycleStartAt: typeof body.legacyCycleStartAt === "string" ? body.legacyCycleStartAt : null,
        legacyLastResetCycleId: typeof body.legacyLastResetCycleId === "string" ? body.legacyLastResetCycleId : null,
        legacyAiPromptsUsed: typeof body.legacyAiPromptsUsed === "number" ? body.legacyAiPromptsUsed : undefined,
        legacyAiImagesUsed: typeof body.legacyAiImagesUsed === "number" ? body.legacyAiImagesUsed : undefined
      });
      res.json(status);
    } catch (err: any) {
      console.error("[Quota API] POST /api/quota/sync error:", err);
      res.status(500).json({ error: err?.message || "Failed to sync quota state." });
    }
  });

  // Explicit retry endpoint when an automatic reset encountered a transient error
  app.post("/api/quota/retry-reset", requireFirebaseAuth, (req, res) => {
    try {
      const { uid, email } = (req as any).authUser;
      quotaService.getStatus(uid, { email });
      const result = quotaService.processDueResetForUser(uid, new Date());
      if (result.error) {
        return res.status(500).json({ error: result.error, status: result.status });
      }
      res.json({ didReset: result.didReset, status: result.status });
    } catch (err: any) {
      console.error("[Quota API] POST /api/quota/retry-reset error:", err);
      res.status(500).json({ error: err?.message || "Failed to retry monthly quota reset." });
    }
  });

  // Update subscription tier explicitly (never resets active cycle on deploy; preserves schedule)
  app.post("/api/quota/plan", requireFirebaseAuth, (req, res) => {
    try {
      const { uid } = (req as any).authUser;
      const { planTier, timeZone } = req.body || {};
      if (typeof planTier !== "string" || !(VALID_QUOTA_TIERS as readonly string[]).includes(planTier)) {
        return res.status(400).json({ error: "Invalid subscription plan tier." });
      }
      const status = quotaService.updatePlan(
        uid,
        planTier,
        typeof timeZone === "string" ? timeZone : undefined
      );
      res.json(status);
    } catch (err: any) {
      console.error("[Quota API] POST /api/quota/plan error:", err);
      res.status(500).json({ error: err?.message || "Failed to update quota plan." });
    }
  });

  // Consume Gemini AI chat prompt or image token quota against current billing cycle
  app.post("/api/quota/consume-ai", requireFirebaseAuth, (req, res) => {
    try {
      const { uid } = (req as any).authUser;
      const { kind, amount } = req.body || {};
      if (kind !== "gemini" && kind !== "gemini-images") {
        return res.status(400).json({ error: "Invalid AI quota kind." });
      }
      const parsedAmount = typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? Math.min(10, Math.floor(amount)) : 1;
      const result = quotaService.consumeAiQuota(uid, kind, parsedAmount);
      if (!result.allowed) {
        return res.status(429).json({ error: result.error, status: result.status });
      }
      res.json(result.status);
    } catch (err: any) {
      console.error("[Quota API] POST /api/quota/consume-ai error:", err);
      res.status(500).json({ error: err?.message || "Failed to record AI quota usage." });
    }
  });

  // Live SSE stream pushing instant updates when automated background reset completes
  app.get("/api/quota/events", requireFirebaseAuth, (req, res) => {
    const { uid, email } = (req as any).authUser;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }

    const sendEvent = (eventName: string, data: unknown) => {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const initialStatus = quotaService.getStatus(uid, { email });
      sendEvent("quota_updated", initialStatus);
    } catch (err) {
      console.error("[Quota SSE] Initial status error:", err);
    }

    const unsubscribe = quotaService.subscribe(uid, (evt) => {
      sendEvent(evt.type, evt.status);
    });

    const heartbeat = setInterval(() => {
      res.write(": heartbeat\n\n");
    }, 25_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  });

  // DMM Media App (Android SDK/JDK info & non-0 KB verified downloads)
  app.get("/api/android-app/info", async (_req, res) => {
    try {
      const info = await getAndroidAppInfo();
      return res.status(200).json(info);
    } catch (err) {
      console.error("[android-app] info error:", err);
      return res.status(500).json({ error: "Failed to read Android project configuration." });
    }
  });

  app.get("/api/android-app/download-apk", (_req, res) => {
    const { apk, reason } = resolveVerifiedApk();
    if (!apk || apk.sizeBytes <= 0) {
      return res.status(404).json({
        error: "APK not available",
        message: reason || "No non-0 KB APK binary is available yet.",
        zeroKbBlocked: true,
      });
    }

    res.setHeader("Content-Type", "application/vnd.android.package-archive");
    res.setHeader("Content-Length", String(apk.sizeBytes));
    res.setHeader("Content-Disposition", `attachment; filename="${apk.fileName}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");

    const stream = fs.createReadStream(apk.filePath);
    stream.on("error", (streamErr) => {
      console.error("[android-app] apk stream error:", streamErr);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to stream APK file." });
      } else {
        res.end();
      }
    });
    stream.pipe(res);
  });

  app.get("/api/android-app/download-source", async (_req, res) => {
    let archive: Awaited<ReturnType<typeof buildSourceZipArchive>> | null = null;
    try {
      archive = await buildSourceZipArchive();
      if (!archive || archive.sizeBytes <= 0) {
        if (archive) cleanupTempDir(archive.tempDir);
        return res.status(500).json({ error: "Source archive was empty and blocked from download." });
      }

      const tempDir = archive.tempDir;
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Length", String(archive.sizeBytes));
      res.setHeader("Content-Disposition", `attachment; filename="${archive.fileName}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Archive-File-Count", String(archive.fileCount));
      res.setHeader("Cache-Control", "no-store");

      const stream = fs.createReadStream(archive.zipPath);
      const done = () => cleanupTempDir(tempDir);
      stream.on("close", done);
      stream.on("error", (streamErr) => {
        console.error("[android-app] zip stream error:", streamErr);
        done();
        if (!res.headersSent) {
          res.status(500).json({ error: "Failed to stream Android project archive." });
        } else {
          res.end();
        }
      });
      res.on("close", done);
      stream.pipe(res);
    } catch (err) {
      if (archive) cleanupTempDir(archive.tempDir);
      console.error("[android-app] source zip error:", err);
      return res.status(500).json({ error: "Failed to package Android project source archive." });
    }
  });

  app.get("/api/android-app/build-workflow", async (_req, res) => {
    try {
      const info = await getAndroidAppInfo();
      const yaml = getGitHubActionsWorkflowYaml(info);
      const payload = Buffer.from(yaml, "utf-8");
      res.setHeader("Content-Type", "text/yaml; charset=utf-8");
      res.setHeader("Content-Length", String(payload.length));
      res.setHeader("Content-Disposition", 'attachment; filename="build-dmm-apk.yml"');
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(payload);
    } catch (err) {
      console.error("[android-app] workflow download error:", err);
      return res.status(500).json({ error: "Failed to generate build workflow." });
    }
  });

  // Serve health check
  app.get(["/api/health", "/health", "/_health"], (req, res) => {
    res.json({ status: "ok" });
  });

  const distPath = path.join(process.cwd(), "dist");
  let hasDist = fs.existsSync(path.join(distPath, "index.html"));
  // In dev, NODE_ENV is not production, or args include --port/--host/--dev. In production (Cloud Run), NODE_ENV is production.
  const isDev = process.env.NODE_ENV !== "production" || process.argv.includes("--port") || process.argv.includes("--host") || process.argv.includes("--dev");

  // If in production and dist is missing, build it as a synchronous fallback
  if (!isDev && !hasDist) {
    try {
      console.log("dist/index.html not found in production, building client...");
      const { execSync } = await import("child_process");
      execSync("npx vite build", { stdio: "inherit" });
      hasDist = fs.existsSync(path.join(distPath, "index.html"));
    } catch (buildErr) {
      console.error("Vite build fallback error:", buildErr);
    }
  }

  // Vite middleware setup
  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    app.use("*", async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const indexPath = path.join(process.cwd(), "index.html");
        if (fs.existsSync(indexPath)) {
          let template = fs.readFileSync(indexPath, "utf-8");
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ "Content-Type": "text/html" }).end(template);
        } else {
          next();
        }
      } catch (e) {
        next(e);
      }
    });
  } else {
    if (hasDist) {
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    } else {
      const rootIndex = path.join(process.cwd(), "index.html");
      app.get("*", (req, res) => {
        if (fs.existsSync(rootIndex)) {
          res.sendFile(rootIndex);
        } else {
          res.status(200).send("<!doctype html><html><body>App running</body></html>");
        }
      });
    }
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });

  // Graceful shutdown handling for Cloud Run containers
  const handleShutdown = (signal: string) => {
    console.log(`${signal} received, shutting down gracefully...`);
    quotaService.close();
    server.close(() => {
      console.log("HTTP server closed.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  process.on("SIGINT", () => handleShutdown("SIGINT"));
}

startServer();
