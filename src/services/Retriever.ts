import { GoogleGenAI } from "@google/genai";

export interface Document {
  id: string;
  title: string;
  content: string;
  source: string;
  score?: number;
}

export class Retriever {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magA * magB);
  }

  async retrieve(query: string, documents: Document[], topK: number = 3): Promise<Document[]> {

    // 1️⃣ Embed Query
    const queryEmbed = await this.ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: [query],
    });

    const queryVector = queryEmbed.embeddings[0].values;

    // 2️⃣ Embed Documents
    const docEmbeds = await Promise.all(
      documents.map(async (doc) => {
        const emb = await this.ai.models.embedContent({
          model: "gemini-embedding-001",
          contents: [`${doc.title} ${doc.content}`],
        });

        return emb.embeddings[0].values;
      })
    );

    // 3️⃣ Rank documents
    return documents
      .map((doc, i) => ({
        ...doc,
        score: this.cosineSimilarity(queryVector, docEmbeds[i]),
      }))
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, topK);
  }
}