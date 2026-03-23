import { GoogleGenAI, Type } from "@google/genai";
import { Document } from "./Retriever";

export interface VerificationResult {
  score: number;
  reasoning: string;
  claims: { text: string; supported: boolean; source?: string }[];
}

export class Verifier {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async verify(answer: string, evidence: Document[]): Promise<VerificationResult> {
    const context = evidence.map(d => `[Source: ${d.source}] ${d.content}`).join("\n\n");

    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Perform a faithfulness audit on the following AI-generated answer.
      Break the answer into atomic claims and check if each claim is supported by the evidence.
      Calculate an overall faithfulness score (0-100).

      EVIDENCE:
      ${context}

      ANSWER:
      ${answer}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            claims: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  supported: { type: Type.BOOLEAN },
                  source: { type: Type.STRING }
                },
                required: ["text", "supported"]
              }
            }
          },
          required: ["score", "reasoning", "claims"]
        }
      }
    });

    return JSON.parse(response.text || "{}") as VerificationResult;
  }
}
