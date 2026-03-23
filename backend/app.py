from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/")
def home():
    return "Flask RAG Server Running"

@app.route("/ask", methods=["POST"])
def ask():
    data = request.json
    question = data.get("question")

    # RAG logic will go here
    answer = f"You asked: {question}"

    return jsonify({"answer": answer})

if __name__ == "__main__":
    app.run(port=5000, debug=True)