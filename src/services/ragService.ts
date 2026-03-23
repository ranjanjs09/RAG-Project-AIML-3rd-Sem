import { GoogleGenAI } from "@google/genai";

export interface Document {
  id: string;
  title: string;
  content: string;
  source: string;
  score?: number;
}

export interface RAGResult {
  answer: string;
  evidence: Document[];
  faithfulnessScore: number;
  verificationReasoning: string;
}

export class RAGService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is missing");

    this.ai = new GoogleGenAI({ apiKey });
  }

  // Cosine similarity
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dot / (magA * magB);
  }

  // Embed text
  private async embed(text: string): Promise<number[]> {
    const response = await this.ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: [text],
    });

    return response.embeddings[0].values;
  }

  async processQuery(query: string, kb: Document[]): Promise<RAGResult> {

    // 1️⃣ Embed query
    const queryVector = await this.embed(query);

    // 2️⃣ Embed documents
    const docVectors = await Promise.all(
      kb.map(doc => this.embed(`${doc.title} ${doc.content}`))
    );

    // 3️⃣ Rank documents
    const rankedDocs = kb
      .map((doc, i) => ({
        ...doc,
        score: this.cosineSimilarity(queryVector, docVectors[i]),
      }))
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 3);

    // 4️⃣ Build context
    const context = rankedDocs
      .map(doc => `[Source: ${doc.source}] ${doc.content}`)
      .join("\n\n");

    // 5️⃣ Generate answer
    const genResponse = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Answer the user query using ONLY the provided context.

If the answer is not in the context say "I don't know".

Context:
${context}

Query:
${query}`,
    });

    const answer = genResponse.text || "No answer generated.";

    // 6️⃣ Verification
    const verifyResponse = await this.ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Evaluate if the answer is faithful to the evidence.

Evidence:
${context}

Answer:
${answer}

Return JSON:
{
 "score": number,
 "reasoning": "string"
}`,
      config: {
        responseMimeType: "application/json",
      },
    });

    const verification = JSON.parse(
      verifyResponse.text || '{"score":0,"reasoning":"verification failed"}'
    );

    return {
      answer,
      evidence: rankedDocs,
      faithfulnessScore: verification.score,
      verificationReasoning: verification.reasoning,
    };
  }
}