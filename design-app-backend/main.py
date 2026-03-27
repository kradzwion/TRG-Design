from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from serpapi import GoogleSearch
import cv2
import numpy as np
import math
import os
from dotenv import load_dotenv

# Load the keys from your .env file
load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ... (Wall extraction code stays the same) ...


        
        # ... (Rest of your matching logic) ...
      

# ==========================================
# 1. BLUEPRINT WALL EXTRACTION (Your existing code)
# ==========================================
def process_image_with_opencv(image_bytes, min_length, max_gap, erosion_size):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY_INV)
    
    if erosion_size > 0:
        kernel = np.ones((erosion_size, erosion_size), np.uint8)
        processed_thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel, iterations=1)
    else:
        processed_thresh = thresh
        
    edges = cv2.Canny(processed_thresh, 50, 150)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=50, minLineLength=min_length, maxLineGap=max_gap)
    
    detected_walls = []
    if lines is not None:
        for i, line in enumerate(lines):
            x1, y1, x2, y2 = line[0]
            
            angle = math.degrees(math.atan2(y2 - y1, x2 - x1))
            angle = abs(angle) % 180 
            
            is_horizontal = angle < 5 or angle > 175
            is_vertical = abs(angle - 90) < 5
            is_diagonal = abs(angle - 45) < 5 or abs(angle - 135) < 5
            
            if not (is_horizontal or is_vertical or is_diagonal):
                continue
                
            detected_walls.append({
                "id": f"wall_{i}",
                "x1": int(x1), "y1": int(y1), "x2": int(x2), "y2": int(y2)
            })
            
    return detected_walls

@app.post("/extract-walls/")
async def extract_walls(
    file: UploadFile = File(...),
    min_length: int = Form(40),
    max_gap: int = Form(20),
    erosion: int = Form(3)
):
    image_bytes = await file.read()
    walls_data = process_image_with_opencv(image_bytes, min_length, max_gap, erosion)
    
    return {
        "message": "Success",
        "wall_count": len(walls_data),
        "walls": walls_data
    }

# ==========================================
# 2. TIER 1: AI IMAGE ANALYSIS
# ==========================================
@app.post("/analyze-image/")
async def analyze_image(file: UploadFile = File(...)):
    # You can now access your OpenAI key here when you're ready
    openai_key = os.getenv("OPENAI_API_KEY")
    
    return {"items": [
        {"id": "mock_1", "name": "Mid-Century Nightstand", "category": "Furnishings", "loved": False},
        {"id": "mock_2", "name": "White Spindle Crib", "category": "Furnishings", "loved": False},
        {"id": "mock_3", "name": "Hardwood Floor", "category": "Flooring", "loved": False}
    ]}

# ==========================================
# 3. TIER 3: REAL REVERSE IMAGE SEARCH
# ==========================================
@app.post("/reverse-search/")
async def reverse_search(image_url: str = Form(...)):
    # Pull the key from environment variables
    SERPAPI_KEY = os.getenv("SERPAPI_API_KEY")
    
    if not SERPAPI_KEY:
        return {
            "scrapedProductName": "SerpApi Key Missing (Check .env)",
            "price": 0.0,
            "buyUrl": "#"
        }

    params = {
      "engine": "google_lens",
      "url": image_url, 
      "api_key": SERPAPI_KEY
    }

    try:
        search = GoogleSearch(params)
        results = search.get_dict()
        
        visual_matches = results.get("visual_matches", [])
        
        best_match = None
        for match in visual_matches:
            if "price" in match and "title" in match:
                best_match = match
                break
        
        if not best_match and len(visual_matches) > 0:
            best_match = visual_matches[0]
            
        if best_match:
            raw_price = best_match.get("price", {"extracted_value": 99.99})
            price_val = raw_price.get("extracted_value") if isinstance(raw_price, dict) else 99.99
            
            return {
                "scrapedProductName": best_match.get("title", "Unknown Product"),
                "price": price_val,
                "buyUrl": best_match.get("link", None)
            }
        else:
            return {"error": "No shopping matches found."}
            
    except Exception as e:
        return {"error": str(e)}


