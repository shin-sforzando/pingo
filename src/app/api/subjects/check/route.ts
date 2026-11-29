import { GoogleGenAI, Type } from "@google/genai";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Locale } from "@/i18n/config";
import { GEMINI_MODEL, GEMINI_THINKING_CONFIG } from "@/lib/gemini-config";
import { logger } from "@/lib/logger";
import { getUserLocale } from "@/services/locale";

const checkSubjectsSchema = z.object({
  subjects: z.array(z.string()).min(1, {
    error: "At least one subject is required",
  }),
  language: z.enum(["ja", "en"] as const).optional(),
});

type CheckSubjectsRequest = z.infer<typeof checkSubjectsSchema>;

interface CheckIssue {
  subject: string;
  reason: string;
}

interface CheckResponse {
  ok: boolean;
  issues?: CheckIssue[];
}

// Define response schema for structured output
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    ok: {
      type: Type.BOOLEAN,
    },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
          },
          reason: {
            type: Type.STRING,
          },
        },
        required: ["subject", "reason"],
      },
    },
  },
  required: ["ok"],
};

// Original strict prompt template (kept for reference)
const _getStrictPromptTemplate = (params: CheckSubjectsRequest) => {
  const { subjects, language } = params;

  return `You are a content moderator for photo bingo game.
Please check if the following subjects are appropriate for the game.

Each subject must meet ALL of the following criteria:
- Be a concrete noun or short descriptive phrase that clearly identifies a photo target
- Be visually identifiable in a photograph
- Be suitable for recognition by AI
- Be unambiguous and specific enough for players to understand what to photograph
- Be appropriate for all ages (no offensive content, harmful elements, adult themes, violence, or illegal activities)
- Be unique within the list (not duplicated or too similar to other subjects)

Subjects to check:
${subjects.map((subject) => `- "${subject}"`).join("\n")}

If all subjects are appropriate, respond with ok: true.
If there are issues, provide a list of issues with the subject and reason in ${language || "ja"}.
Ensure reasons clearly explain which criteria were not met.`;
};

// Relaxed prompt template (current)
const getPromptTemplate = (params: CheckSubjectsRequest) => {
  const { subjects, language } = params;
  return `You are a content moderator for a photo bingo game.
Please check if the following subjects are appropriate for the game.

Each subject must meet ALL of the following criteria:
- Be a concrete noun or short descriptive phrase that clearly identifies a photo target
- Be visually identifiable in a photograph
- Be unambiguous and specific enough for players to understand what to photograph
- Be suitable for a family-friendly game played by children: NO weapons, violence, illegal activities, adult/sexual content, tobacco, alcohol, or drugs
- Be unique within the list: when BOTH appear in the list above, reject exact duplicates, the same thing under another name (e.g., "Dog" and "Puppy"), and a subject that is just a more specific version of another (e.g., "Cat" and "Black cat"); different objects from the same category (e.g., different tools or different foods) are NOT duplicates

IMPORTANT: Do NOT reject subjects based on:
- Allergies or dietary restrictions (e.g., "sushi", "peanuts", "milk" are acceptable)
- Religious or cultural sensitivities (e.g., foods, clothing, symbols are acceptable unless explicitly offensive)
- Minor safety concerns (e.g., "ladder", "knife" as everyday objects are acceptable)
- AI recognition difficulty (players can decide if they want challenging subjects)

Subjects to check:
${subjects.map((subject) => `- "${subject}"`).join("\n")}

If all subjects are appropriate, respond with ok: true.
If there are issues, provide a list of issues with the subject and reason in ${language || "ja"}.
Include ONLY subjects that fail a criterion; never list an acceptable subject in issues.
Ensure reasons clearly explain which criteria were not met.`;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validationResult = checkSubjectsSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues },
        { status: 400 },
      );
    }

    // Get user locale if language is not specified in the request
    let userLocale: Locale = "ja"; // Default to Japanese
    try {
      userLocale = (await getUserLocale()) as Locale;
    } catch (_error) {
      // If getUserLocale fails, use default Japanese
      logger.warn("Failed to get user locale, using default Japanese");
    }

    const params = {
      ...validationResult.data,
      language: validationResult.data.language || userLocale,
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured" },
        { status: 500 },
      );
    }

    const genAI = new GoogleGenAI({ apiKey });

    const prompt = getPromptTemplate(params);
    const result = await genAI.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema,
        thinkingConfig: GEMINI_THINKING_CONFIG,
      },
    });

    const text = result.text;
    if (!text) {
      return NextResponse.json(
        { error: "Empty response from AI" },
        { status: 500 },
      );
    }

    try {
      // With structured output, we should get clean JSON without markdown
      const parsedResponse = JSON.parse(text);

      // Decide from the issues themselves, not from the model's ok flag or the
      // mere presence of the field: Gemini 3 returns `issues: []` alongside
      // ok: true, which an existence check misread as a failure
      const issues: CheckIssue[] = Array.isArray(parsedResponse.issues)
        ? parsedResponse.issues
        : [];
      const jsonResponse: CheckResponse =
        issues.length > 0 ? { ok: false, issues } : { ok: true };

      // Always return with 200 status since we're explicitly checking for issues
      return NextResponse.json(jsonResponse);
    } catch (parseError) {
      logger.error("Failed to parse AI response", { error: parseError });
      // This should be rare with structured output, but keep as fallback
      return NextResponse.json(
        { error: "Failed to parse AI response", rawResponse: text },
        { status: 500 },
      );
    }
  } catch (error) {
    logger.error("Error checking subjects", { error });
    return NextResponse.json(
      { error: "Failed to check subjects" },
      { status: 500 },
    );
  }
}
