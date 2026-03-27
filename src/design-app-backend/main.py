from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
import math












app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def process_image_with_opencv(image_bytes, min_length, max_gap, erosion_size):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Invert (walls become white)
    _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY_INV)
    
    # 1. THICKNESS FILTER (Erosion)
    # Shaves pixels off lines to kill thin text and dimensions
    if erosion_size > 0:
        kernel = np.ones((erosion_size, erosion_size), np.uint8)
        processed_thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel, iterations=1)
    else:
        processed_thresh = thresh
        
    edges = cv2.Canny(processed_thresh, 50, 150)
    
    # 2. LENGTH & GAP FILTERS
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=50, minLineLength=min_length, maxLineGap=max_gap)
    
    detected_walls = []
    if lines is not None:
        for i, line in enumerate(lines):
            x1, y1, x2, y2 = line[0]
            
            # 3. ANGLE FILTER (Keep only 90 / 45 degree lines)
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

@app.get("/")
def read_root():
    return {"status": "Design App Backend is running!"}

# Notice we added Form() parameters here!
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

from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from serpapi import GoogleSearch
import os
import requests

# ... (keep your existing setup and process_image_with_opencv function) ...

# ==========================================
# TIER 3: REAL REVERSE IMAGE SEARCH
# ==========================================
@app.post("/reverse-search/")
async def reverse_search(image_url: str = Form(...)):
    """
    Takes a public Firebase URL and runs it through Google Lens
    to find the exact product name, price, and shopping link.
    """
     # Get this from serpapi.com
    
    params = {
      "engine": "google_lens",
      "url": image_url, # The Firebase Storage URL
      "api_key": SERPAPI_KEY
    }

    try:
        search = GoogleSearch(params)
        results = search.get_dict()
        
        # Google Lens returns "visual_matches". We want to find the first one 
        # that has a price attached (meaning it's a shoppable product, not just a blog post).
        visual_matches = results.get("visual_matches", [])
        
        best_match = None
        for match in visual_matches:
            if "price" in match and "title" in match:
                best_match = match
                break
        
        # If no item has a price, just fall back to the highest confidence visual match
        if not best_match and len(visual_matches) > 0:
            best_match = visual_matches[0]
            
        if best_match:
            # Clean up the price string (e.g. "$299.00" -> 299.00)
            raw_price = best_match.get("price", {"extracted_value": 99.99})
            price_val = raw_price.get("extracted_value") if isinstance(raw_price, dict) else float(str(raw_price).replace('$', '').replace(',', ''))
            
            return {
                "scrapedProductName": best_match.get("title", "Unknown Product"),
                "price": price_val,
                "buyUrl": best_match.get("link", None)
            }
        else:
            return {"error": "No shopping matches found."}
            
    except Exception as e:
        return {"error": str(e)}