import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser limit increased to handle image base64 uploads
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Initialize Gemini client utility
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      })
    : null;

  // API endpoint for farmer query
  app.post("/api/query", async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({
          error: "Gemini API key is not configured on the server. Please add it in Settings > Secrets.",
        });
      }

      const { messages, selectedLanguage, category } = req.body;

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Messages array is required" });
      }

      // Format messages into Google GenAI format: { role: 'user'|'model', parts: [...] }
      const contents = messages.map((m: any) => {
        const parts: any[] = [];
        
        // If there's an image, include it
        if (m.image && m.image.data && m.image.mimeType) {
          parts.push({
            inlineData: {
              mimeType: m.image.mimeType,
              data: m.image.data.split(",")[1] || m.image.data, // remove base64 prefix if present
            },
          });
        }
        
        // Add text part
        parts.push({ text: m.text || "" });

        return {
          role: m.role === "assistant" ? "model" : "user",
          parts,
        };
      });

      // Construct system instruction based on language and category
      let languagePrompt = "";
      if (selectedLanguage && selectedLanguage !== "auto") {
        languagePrompt = `The farmer has selected the language: ${selectedLanguage}. You must respond in ${selectedLanguage}.`;
      } else {
        languagePrompt = `Detect the language of the farmer's question and respond in that exact same language (e.g., Hindi, Tamil, Telugu, Kannada, Marathi, or English).`;
      }

      let categoryPrompt = "";
      if (category) {
        categoryPrompt = `The farmer selected the category: "${category}". Tailor your response especially around this agricultural domain.`;
      }

      const systemInstruction = `You are an expert agricultural advisor for Indian smallholder farmers. 
Give short, practical, step-by-step answers using simple language. Avoid complex academic jargon. Keep it direct and easy to read.

${languagePrompt}
${categoryPrompt}

When recommending chemicals or doses, ALWAYS add a clear caution to verify with their local agricultural extension office or Krishi Vigyan Kendra (KVK) before applying.
If unsure, or if the question requires local soil/weather data that you do not have, say so clearly and suggest who to contact (e.g., Krishi Vigyan Kendra, local agriculture officer).

ALWAYS include this exact disclaimer at the end of any advice involving chemicals or dosages:
"Please confirm with your local agriculture officer before use."`;

      // Call Gemini API with Google Search grounding and auto fallback on error
      let response;
      let usedGrounding = true;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction,
            tools: [{ googleSearch: {} }],
          },
        });
      } catch (groundingError: any) {
        console.warn("Grounding request failed or exceeded quota. Retrying without Google Search tool...", groundingError.message || groundingError);
        usedGrounding = false;
        // Fallback: standard call without the Google Search tool to ensure 100% reliability
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction,
          },
        });
      }

      const replyText = response.text || "No response received from the advisor.";
      
      // Extract grounding sources (Google Search references) if grounding was successful
      const sources: any[] = [];
      if (usedGrounding) {
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const seenUris = new Set<string>();

        for (const chunk of groundingChunks) {
          if (chunk.web?.uri && chunk.web?.title) {
            const uri = chunk.web.uri;
            if (!seenUris.has(uri)) {
              seenUris.add(uri);
              sources.push({
                title: chunk.web.title,
                uri: uri,
              });
            }
          }
        }
      }

      // Return response
      return res.json({
        text: replyText,
        sources: sources.length > 0 ? sources : undefined,
      });

    } catch (error: any) {
      console.error("Error in /api/query:", error);
      
      // Highly robust checker for any rate limit or quota exceeded status
      const hasQuotaError = (obj: any): boolean => {
        if (!obj) return false;
        if (typeof obj === "string") {
          const s = obj.toLowerCase();
          return s.includes("429") || s.includes("quota") || s.includes("resource_exhausted") || s.includes("limit") || s.includes("exhausted");
        }
        if (typeof obj === "number") {
          return obj === 429;
        }
        if (typeof obj === "object") {
          const directKeys = ["message", "status", "code", "statusText", "name"];
          for (const key of directKeys) {
            try {
              if (key in obj && hasQuotaError(obj[key])) {
                return true;
              }
            } catch (e) {}
          }
          try {
            const str = String(obj).toLowerCase();
            if (str.includes("429") || str.includes("quota") || str.includes("resource_exhausted") || str.includes("limit") || str.includes("exhausted")) {
              return true;
            }
          } catch (e) {}
          try {
            if ("error" in obj && hasQuotaError(obj.error)) {
              return true;
            }
          } catch (e) {}
        }
        return false;
      };

      if (hasQuotaError(error)) {
        // Return a highly useful local fallback advisory for farmers when rate limits/quota are exhausted
        return res.json({
          text: `⚠️ **Advisory Server is Busy (Rate Limit / Quota Exceeded)**
The AI advisory system is currently experiencing high volume from farmers. For immediate expert assistance, here is some highly reliable guidance:

📞 **Kisan Call Centre (Toll-Free):** Call **1800-180-1551** (6:00 AM to 10:00 PM, all days) to talk directly to an agricultural scientist in your language.

🌱 **General Advisory Tips:**
- **Pests & Diseases:** Isolate affected plants. Prune and safely destroy heavily spotted leaves. Avoid watering leaves directly (use soil/drip watering) to stop fungal spread.
- **Sowing & Soil:** Ensure proper drainage in fields to avoid waterlogging during unexpected heavy spells.
- **Government Schemes:** Visit your local Block Development Office (BDO) or Krishi Vigyan Kendra (KVK) for current application deadlines.

*Please wait a minute and try your question again, or verify your Gemini API key in the Settings > Secrets menu.*`,
          sources: [
            { title: "Kisan Call Centre (KCC) - Govt of India", uri: "https://dwd.dacnet.nic.in/kcc/index.html" },
            { title: "Krishi Vigyan Kendra (KVK) Portal", uri: "https://kvk.icar.gov.in/" }
          ]
        });
      }

      return res.status(500).json({
        error: error.message || "An unexpected error occurred while querying the advisor.",
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
