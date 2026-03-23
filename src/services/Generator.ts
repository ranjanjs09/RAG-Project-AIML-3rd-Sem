import { GoogleGenAI } from "@google/genai";
import { Document } from "./Retriever";

export class Generator {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generate(query: string, evidence: Document[]): Promise<string> {
    const context = evidence.map(d => `[Source: ${d.source}] ${d.content}`).join("\n\n");
    
    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a high-fidelity research assistant. 
      Answer the query using ONLY the provided evidence. 
      If the evidence is insufficient, state exactly what is missing.
      Use academic tone and cite sources using [Source Name].

      EVIDENCE:
      ${context}

      QUERY: ${query}`,
    });

    return response.text || "No response generated.";
  }
}
