# app.py
# FastAPI backend for digit recognition

import os
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

# Import our training function in case the model doesn't exist
from model_train import train_model

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

app = FastAPI(title="Digit Recognizer API")

# Enable CORS for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variable for the model
model = None

@app.on_event("startup")
def startup_event():
    global model
    model_path = 'model.pkl'
    
    # If model file does not exist, train it automatically
    if not os.path.exists(model_path):
        print("Model file not found. Auto-training...")
        train_model()
    
    # Load the trained model
    print("Loading model...")
    model = joblib.load(model_path)
    print("Model loaded successfully.")

class DigitInput(BaseModel):
    # Expecting a list of 64 pixel values (for 8x8 image)
    pixels: List[float]

@app.post("/predict")
async def predict_digit(data: DigitInput):
    global model
    if model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    try:
        # Prepare the input data
        pixel_array = np.array(data.pixels).reshape(1, -1)
        
        # Make prediction
        prediction = int(model.predict(pixel_array)[0])
        
        # Get confidence probabilities if available
        probabilities = model.predict_proba(pixel_array)[0]
        confidence = float(np.max(probabilities))
        
        return {
            "prediction": str(prediction),
            "confidence": confidence
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Mount the static files from the 'dist' directory (after npm run build)
if os.path.exists("dist"):
    app.mount("/", StaticFiles(directory="dist", html=True), name="static")

@app.get("/{full_path:path}")
async def serve_react_app(full_path: str):
    # Fallback for React routing
    if os.path.exists(os.path.join("dist", "index.html")):
        return FileResponse(os.path.join("dist", "index.html"))
    return {"message": "API is running, but UI build not found. Run 'npm run build' first."}

if __name__ == "__main__":
    import uvicorn
    # In AI Studio, we need to run on port 3000
    uvicorn.run(app, host="0.0.0.0", port=3000)
