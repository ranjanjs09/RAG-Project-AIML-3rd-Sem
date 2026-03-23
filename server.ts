import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 4000;

  // Sample Knowledge Base (In a real app, this would be a Vector DB or SQL)
  const knowledgeBase = [
    {
      id: "doc1",
      title: "RAG Fundamentals",
      content: "Retrieval-Augmented Generation (RAG) is a technique that combines the powers of pre-trained dense retrieval and sequence-to-sequence models. It retrieves relevant documents from an external knowledge base to ground the generation process.",
      source: "Lewis et al., 2020"
    },
    {
      id: "doc2",
      title: "Hallucination in LLMs",
      content: "Hallucination in Large Language Models refers to the generation of content that is factually incorrect or nonsensical. This often happens because models rely on their internal parametric memory rather than external facts.",
      source: "Ji et al., 2023"
    },
    {
      id: "doc3",
      title: "Faithfulness Metrics",
      content: "Faithfulness in RAG is measured by how well the generated answer aligns with the retrieved documents. Metrics like NLI (Natural Language Inference) and semantic similarity are often used to verify grounding.",
      source: "Es et al., 2023"
    },
    {
      id: "doc4",
      title: "Vector Databases",
      content: "Vector databases like FAISS, Pinecone, and Milvus store data as high-dimensional embeddings, allowing for efficient similarity searches based on semantic meaning rather than keyword matching.",
      source: "Johnson et al., 2019"
    },
    {
      id: "doc5",
      title: "Self-RAG Architecture",
      content: "Self-RAG is an advanced framework where the model critiques its own generation using retrieval tokens to decide when to retrieve and how to verify the faithfulness of the output.",
      source: "Asai et al., 2023"
    }
  ];

  app.use(express.json());

  // API Route to get knowledge base
  app.get("/api/kb", (req, res) => {
    res.json(knowledgeBase);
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
