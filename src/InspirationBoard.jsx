import React, { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase"; // Adjust path if needed

// ==========================================
// 1. REAL AI VISION API BRIDGE
// ==========================================
const runRealAIVision = async (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile, 'room_photo.jpg');

  try {
    const response = await fetch('http://127.0.0.1:8000/analyze-image/', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) throw new Error("Backend rejected the image.");
    
    const data = await response.json();
    return data.items || []; 
  } catch (error) {
    console.error("Failed to ping AI:", error);
    alert("AI Analysis failed. Make sure your Python server is running!");
    return [];
  }
};

// ==========================================
// 2. THE MULTI-TIERED SEARCH ARCHITECTURE
// ==========================================

// TIER 2: Search for a 3D model using the visual item directly
const search3DModelByImage = async (itemData) => {
  console.log(`[Tier 2] Running Visual 3D Search for: ${itemData.name}`);
  
  // Mock Logic for now: Assume 30% chance of a direct visual match
  const foundVisualMatch = Math.random() > 0.7; 
  
  if (foundVisualMatch) {
    return {
      name: `${itemData.name} (Visual Match)`,
      url: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/plant-potted-large/model.gltf', 
      scale: 1,
      confidence: 'High'
    };
  }
  return null; 
};

const reverseSearchFullImageForSource = async (fullImageFile) => {
  console.log(`[Tier 3] Uploading to Firebase to generate a public URL for Google Lens...`);
  
  try {
    // 1. Upload the image to a temporary folder in your Firebase Storage
    const uniqueFilename = `temp_search_${Date.now()}.jpg`;
    const storageRef = ref(storage, `search_cache/${uniqueFilename}`);
    
    await uploadBytes(storageRef, fullImageFile);
    
    // 2. Get the public URL that SerpApi can read
    const publicUrl = await getDownloadURL(storageRef);
    console.log(`[Tier 3] Firebase Upload Success. Pinging Python backend...`);

    // 3. Send that URL to your new Python endpoint
    const formData = new FormData();
    formData.append('image_url', publicUrl);

    const response = await fetch('http://127.0.0.1:8000/reverse-search/', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) throw new Error("Backend search failed.");
    
    const data = await response.json();
    
    if (data.error) {
      console.warn("No match found by Google Lens:", data.error);
      return null;
    }
    
    return data; 

  } catch (e) {
    console.error("Tier 3 Web Scrape failed.", e);
    return null;
  }
};

// TIER 4: Search for a 3D model using the text found in Tier 3
const search3DModelByName = async (productName) => {
  console.log(`[Tier 4] Searching 3D database for text: "${productName}"`);
  return {
    name: `${productName} (Text Match)`,
    url: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/crib/model.gltf', 
    scale: 2.5,
    confidence: 'Medium'
  };
};

// ==========================================
// 3. THE COMPONENT
// ==========================================
export default function InspirationBoard({ savedImages, setSavedImages, addInspiredMaterial, addInspiredFurniture }) {
  const [activeImageId, setActiveImageId] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [targetRoom, setTargetRoom] = useState('Whole House');

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newImages = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      url: URL.createObjectURL(file), 
      file: file, 
      analysisDone: false,
      detectedItems: [] 
    }));
    setSavedImages(prev => [...prev, ...newImages]);
  };

  const activeImage = savedImages.find(img => img.id === activeImageId);

  useEffect(() => {
    if (activeImage && !activeImage.analysisDone && !isAnalyzing) {
      const runAI = async () => {
        setIsAnalyzing(true);
        const items = await runRealAIVision(activeImage.file); 
        
        setSavedImages(prev => prev.map(img => 
          img.id === activeImage.id 
            ? { ...img, analysisDone: true, detectedItems: items } 
            : img
        ));
        setIsAnalyzing(false);
      };
      runAI();
    }
  }, [activeImage]);

  const toggleItemLove = (imageId, itemId) => {
    setSavedImages(prev => prev.map(img => {
      if (img.id !== imageId) return img;
      const updatedItems = img.detectedItems.map(item => 
        item.id === itemId ? { ...item, loved: !item.loved } : item
      );
      return { ...img, detectedItems: updatedItems };
    }));
  };

  const handleSaveToProfile = async () => {
    const lovedItems = activeImage.detectedItems.filter(item => item.loved);
    
    setIsSearchingWeb(true); 

    await Promise.all(lovedItems.map(async (item) => {
      
      if (item.category === 'Furnishings' || item.category === 'Decor' || item.category === 'Lighting') {
        
        let finalModel = null;
        let finalProductInfo = { price: 99.99, buyUrl: null }; 

        // Step 1: Visual Match (Tier 2)
        finalModel = await search3DModelByImage(item);

        // Step 2: Web Scrape (Tier 3)
        if (!finalModel) {
          const webData = await reverseSearchFullImageForSource(activeImage.file);
          
          if (webData) {
            finalProductInfo.price = webData.price;
            finalProductInfo.buyUrl = webData.buyUrl;
            // Step 3: Text to Model Match (Tier 4)
            finalModel = await search3DModelByName(webData.scrapedProductName);
          }
        }

        // Fallback
        if (!finalModel) {
          finalModel = {
             name: item.name,
             url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/glTF-Binary/Lantern.glb',
             scale: 0.05
          };
        }

        const shoppableFurniture = {
          id: `shop_${activeImage.id}_${item.id}`,
          name: finalModel.name,
          price: finalProductInfo.price,
          buyUrl: finalProductInfo.buyUrl,
          url: finalModel.url, 
          scale: finalModel.scale, 
          originImageId: activeImage.id,
          assignedRoom: targetRoom 
        };
        
        addInspiredFurniture(shoppableFurniture);

      } else {
        const inspiredMaterial = {
          id: `inspired_${activeImage.id}_${item.id}`,
          name: item.name,
          type: item.type || 'color',
          color: item.color || '#d4b895',
          url: item.url,
          originImageId: activeImage.id,
          assignedRoom: targetRoom 
        };
        
        let targetBucket = 'finish'; 
        let targetSurface = 'wall';
        
        if (item.category === 'Flooring') { targetSurface = 'floor'; targetBucket = 'finish'; }
        else if (item.category === 'Wainscoting/Paneling') { targetSurface = 'wall'; targetBucket = 'structure'; }
        else if (item.category === 'Wall Decals') { targetSurface = 'wall'; targetBucket = 'overlay'; }
        
        addInspiredMaterial(inspiredMaterial, targetSurface, targetBucket);
      }
    }));

    setIsSearchingWeb(false); 
    setActiveImageId(null);
    setTargetRoom('Whole House'); 
  };

  const totalAnalyzed = savedImages.filter(img => img.analysisDone).length;

  return (
    <div style={{ padding: '30px', maxWidth: '1400px', margin: '0 auto', position: 'relative' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '30px', paddingBottom: '20px', borderBottom: '2px solid #e2e8f0' }}>
        <div>
          <h2 style={{ fontSize: '28px', color: '#1e293b', margin: '0 0 10px 0' }}>AI Style Extractor</h2>
          <p style={{ color: '#64748b', margin: 0 }}>Upload photos. OpenAI GPT-4o detects products automatically.</p>
        </div>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div style={{ textAlign: 'right', fontSize: '14px', color: '#475569' }}>
            <strong>{savedImages.length}</strong> Saved <br/>
            <span style={{ color: '#3b82f6' }}>🔍 {totalAnalyzed} Analyzed</span>
          </div>
          <label style={{ background: '#3b82f6', color: 'white', padding: '12px 24px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 6px rgba(59, 130, 246, 0.3)' }}>
            + Upload Screenshot
            <input type="file" multiple accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
          </label>
        </div>
      </div>

      {savedImages.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '100px 20px', background: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1', color: '#94a3b8' }}>
          <h3>Ready for your screenshots.</h3>
          <p>Click "Upload Screenshot" to begin AI extraction.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {savedImages.map(img => {
            const lovedCount = img.detectedItems ? img.detectedItems.filter(i => i.loved).length : 0;
            return (
              <div key={img.id} onClick={() => setActiveImageId(img.id)} style={{ position: 'relative', background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', cursor: 'pointer', border: img.analysisDone ? '3px solid #10b981' : '3px solid transparent', transition: 'transform 0.1s' }} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                <div style={{ height: '220px', backgroundImage: `url(${img.url})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                {img.analysisDone && (
                  <div style={{ position: 'absolute', bottom: '10px', right: '10px', background: '#10b981', color: 'white', padding: '5px 10px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold' }}>
                    {lovedCount} Items Extracted
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeImage && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(15, 23, 42, 0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '1200px', height: '90vh', borderRadius: '16px', display: 'flex', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            
            <div style={{ flex: 1, background: '#f1f5f9', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px' }}>
              <img src={activeImage.url} alt="Inspiration" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }} />
              {isAnalyzing && <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(59, 130, 246, 0.2)', borderTop: '4px solid #3b82f6', animation: 'scan 1.5s infinite linear' }} />}
            </div>

            <div style={{ width: '450px', background: 'white', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                <h3 style={{ margin: 0, color: '#1e293b' }}>AI Analysis</h3>
                <button onClick={() => setActiveImageId(null)} style={{ background: '#e2e8f0', border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', color: '#475569' }}>Close</button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '25px' }}>
                {isSearchingWeb ? (
                   <div style={{ textAlign: 'center', marginTop: '100px' }}>
                    <h2 style={{ color: '#10b981' }}>Searching the Web...</h2>
                    <p style={{ color: '#64748b' }}>Matching your items to live e-commerce databases.</p>
                  </div>
                ) : isAnalyzing ? (
                  <div style={{ textAlign: 'center', marginTop: '100px' }}>
                    <h2 style={{ color: '#3b82f6' }}>Asking GPT-4o...</h2>
                    <p style={{ color: '#64748b' }}>Running visual extraction on your image.</p>
                  </div>
                ) : (
                  <>
                    <p style={{ color: '#64748b', fontSize: '14px', marginTop: 0, marginBottom: '25px' }}>
                      OpenAI found these items. Select what to add to your 3D Studio, and assign them to a specific room below.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {activeImage.detectedItems.map((item, index) => (
                        <div 
                          key={item.id || index} 
                          onClick={() => toggleItemLove(activeImage.id, item.id)}
                          style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '15px', background: item.loved ? '#ecfdf5' : '#f8fafc', border: item.loved ? '2px solid #10b981' : '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.1s' }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: item.loved ? '#10b981' : 'white', border: item.loved ? 'none' : '2px solid #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' }}>
                            {item.loved && '✓'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'bold', color: item.loved ? '#065f46' : '#64748b', textDecoration: item.loved ? 'none' : 'line-through' }}>{item.name}</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>{item.category}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: '20px', padding: '15px', background: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e3a8a', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                        📍 Assign to Room
                      </label>
                      <select 
                        value={targetRoom} 
                        onChange={(e) => setTargetRoom(e.target.value)}
                        style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', outline: 'none', fontWeight: 'bold', color: '#334155' }}
                      >
                        <option value="Whole House">General / Whole House</option>
                        <option value="Reese’s Nursery">Reese’s Nursery</option>
                        <option value="Ada’s Room">Ada’s Room</option>
                        <option value="Emmy’s Room">Emmy’s Room</option>
                        <option value="Kitchen">Kitchen</option>
                        <option value="Living Room">Living Room</option>
                      </select>
                    </div>

                    <button 
                      onClick={handleSaveToProfile}
                      style={{ width: '100%', padding: '15px', marginTop: '15px', background: '#3b82f6', color: 'white', fontWeight: 'bold', fontSize: '16px', border: 'none', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 4px 10px rgba(59, 130, 246, 0.3)' }}
                    >
                      Save Selected to {targetRoom} →
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes scan { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }`}</style>
    </div>
  );
}