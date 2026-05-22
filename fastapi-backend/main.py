from fastapi import FastAPI, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from PyPDF2 import PdfReader
from pydantic import BaseModel
import os
import io
import anthropic
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"]
)


api_key = os.environ.get("ANTHROPIC_API_KEY")
if not api_key:
    raise ValueError("Set your ANTHROPIC_API_KEY environment variable first.")

client = anthropic.Anthropic(api_key=api_key)
system_prompt = "You are a document assistant. Answer questions based only on the provided document. " \
"If the answer is not in the document, say I don't know. Keep answers concise and clear."
document_store={"content":""}

class ChatRequest(BaseModel):
    message: str


@app.get("/")
def home():
    return {"message":"Hello World"}

@app.get("/hello/{name}")
def hello(name: str):
    return {"message":f"Hello {name}"}

@app.post("/chat")
def chat(request: ChatRequest):
    document = document_store["content"]
    if document:
        user_message = f"Document:\n{document}\n\nQuestion:{request.message}"
    else:
        user_message = request.message
    
    def generate():
        with client.messages.stream(
            model='claude-haiku-4-5-20251001',
            max_tokens=1024,
            system=system_prompt,
            messages=[{"role":"user","content":user_message}]
        ) as stream:
            for text in stream.text_stream:
                yield text
    
    return StreamingResponse(generate(), media_type="text/plain")

@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    content = await file.read()

    if file.filename.endswith(".pdf"):
        pdf = PdfReader(io.BytesIO(content))
        text = ""
        for page in pdf.pages:
            text += page.extract_text()
    else:
        text = content.decode("utf-8")
    document_store["content"] = text
    return {"filename":file.filename,"characters":len(text)}