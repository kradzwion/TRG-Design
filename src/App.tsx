import React, { useState, Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, ContactShadows, PivotControls, useGLTF } from '@react-three/drei';
import MyHouse from './MyHouse';
import InspirationBoard from './InspirationBoard';

// ==========================================
// 1. DATA: THE LAYERED CATALOG
// ==========================================
const SAFE_TRANSPARENT_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const STANDARD_MATERIALS = {
  paint: [
    { id: 'paint_white', name: 'SW Snowbound', type: 'color', color: '#fafafa', pricePerCan: 60, sqFtPerCan: 350 },
    { id: 'paint_green', name: 'BM October Mist', type: 'color', color: '#8fa391', pricePerCan: 75, sqFtPerCan: 350 },
    { id: 'paint_blue', name: 'SW Navy Blue', type: 'color', color: '#1e3a8a', pricePerCan: 75, sqFtPerCan: 350 },
  ],
  floors: [
    { id: 'wood_oak', name: 'Oak Hardwood', type: 'texture', url: 'https://threejs.org/examples/textures/hardwood2_diffuse.jpg', pricePerSqFt: 8.50 },
    { id: 'tile_grid', name: 'Glazed Tile', type: 'texture', url: 'https://threejs.org/examples/textures/crate.gif', pricePerSqFt: 14.00 },
  ],
  wallStructure: [
    { id: 'struct_flat', name: 'Flat Drywall (Default)', type: 'structure', url: null }, 
    { id: 'struct_shiplap', name: 'Wood Paneling', type: 'structure', url: 'https://cdn.polyhaven.com/asset_img/primary/plywood.png?height=780' }, 
    { id: 'struct_brick', name: 'Exposed Brick', type: 'structure', url: 'https://cdn.polyhaven.com/asset_img/primary/brick_wall_04.png?height=780' },
  ],
  wallOverlay: [
    { id: 'overlay_none', name: 'No Decals (Default)', type: 'overlay', url: null }, 
    { id: 'overlay_floral', name: 'Transparent Decal', type: 'overlay', url: SAFE_TRANSPARENT_PNG },
  ]
};

const FURNITURE_CATALOG = [
  { id: 'furn_lantern', name: 'Vintage Lantern', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/glTF-Binary/Lantern.glb', price: 45, scale: 0.05 },
  { id: 'furn_waterbottle', name: 'Water Bottle', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/WaterBottle/glTF-Binary/WaterBottle.glb', price: 15, scale: 5 },
  { id: 'furn_boombox', name: 'Retro Boombox', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/BoomBox/glTF-Binary/BoomBox.glb', price: 250, scale: 40 }
];

const formatMeshName = (rawName) => {
  if (!rawName) return '';
  return rawName.replace(/floor_|wall_|joint_/gi, '').replace(/_/g, ' ').replace(/[0-9]/g, '').trim();
};

const SpawnedFurniture = ({ url, initialPosition, scale = 1 }) => {
  const { scene } = useGLTF(url);
  const clonedScene = React.useMemo(() => scene.clone(), [scene]);

  return (
    <PivotControls anchor={[0, -1, 0]} depthTest={false} scale={1.5} lineWidth={3}>
      <primitive object={clonedScene} position={initialPosition} scale={scale} />
    </PivotControls>
  );
};

// ==========================================
// 3. MAIN APP COMPONENT
// ==========================================
export default function App() {
  const [activeTab, setActiveTab] = useState('3d'); 
  const [isLoaded, setIsLoaded] = useState(false); 

  // --- APP STATE ---
  const [savedImages, setSavedImages] = useState([]);
  const [allInspiredMaterials, setAllInspiredMaterials] = useState({ floorFinish: [], wallFinish: [], wallStructure: [], wallOverlay: [] });
  const [inspiredFurniture, setInspiredFurniture] = useState([]); 
  
  const [finishes, setFinishes] = useState({});
  const [placedFurniture, setPlacedFurniture] = useState([]);
  const [activeSelection, setActiveSelection] = useState(null); 
  
  // NEW: Track custom room names assigned to specific 3D meshes
  const [roomMetadata, setRoomMetadata] = useState({});

  // --- 💾 AUTO-LOAD ON STARTUP ---
 // --- 💾 AUTO-LOAD ON STARTUP ---
  useEffect(() => {
    const savedState = localStorage.getItem('evalhub_design_save');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        // Notice we removed savedImages from the load process!
        if (parsed.allInspiredMaterials) setAllInspiredMaterials(parsed.allInspiredMaterials);
        if (parsed.inspiredFurniture) setInspiredFurniture(parsed.inspiredFurniture);
        if (parsed.finishes) setFinishes(parsed.finishes);
        if (parsed.placedFurniture) setPlacedFurniture(parsed.placedFurniture);
        if (parsed.roomMetadata) setRoomMetadata(parsed.roomMetadata); 
      } catch (e) {
        console.error("Failed to parse save file", e);
      }
    }
    setIsLoaded(true); 
  }, []);

  // --- 💾 AUTO-SAVE ON EVERY CHANGE ---
  useEffect(() => {
    if (!isLoaded) return; 

    // We bundle everything up into one clean object to save
    const stateToSave = { 
      allInspiredMaterials, 
      inspiredFurniture, 
      finishes, 
      placedFurniture, 
      roomMetadata 
    };
    
    localStorage.setItem('evalhub_design_save', JSON.stringify(stateToSave));
    
  // 👇 THE FIX: Exactly 6 items. No "..." spread operators allowed in here!
  }, [allInspiredMaterials, inspiredFurniture, finishes, placedFurniture, roomMetadata, isLoaded]);
  const handleDemolishHouse = () => {
    if (window.confirm("Are you sure you want to delete this design and start over?")) {
      localStorage.removeItem('evalhub_design_save');
      window.location.reload();
    }
  };

  const addInspiredMaterial = (newMaterial, surfaceType, bucketType) => {
    let key = 'wallFinish';
    if (surfaceType === 'floor') key = 'floorFinish';
    else if (bucketType === 'structure') key = 'wallStructure';
    else if (bucketType === 'overlay') key = 'wallOverlay';
    setAllInspiredMaterials(prev => ({ ...prev, [key]: [...prev[key], newMaterial] }));
  };

  const addInspiredFurniture = (newFurniture) => {
    setInspiredFurniture(prev => [...prev, newFurniture]);
  };

  const handleApplyMaterial = (material, layerType) => {
    if (!activeSelection) return;
    setFinishes(prev => {
      const currentMeshState = prev[activeSelection.id] || {};
      return { ...prev, [activeSelection.id]: { ...currentMeshState, [layerType]: material } };
    });
  };

  const handleSpawnFurniture = (item) => {
    setPlacedFurniture(prev => [
      ...prev,
      { ...item, instanceId: Math.random().toString(), position: [0, 2, 0] }
    ]);
  };

  // --- ROOM FILTERING LOGIC ---
  const rawRoomId = activeSelection?.id || '';
  const currentRoomName = roomMetadata[rawRoomId]?.name || formatMeshName(rawRoomId);

  // Filters inspiration lists to only show items for this specific room, or general items
  const filterByRoom = (items) => {
    return items.filter(item => 
      !item.assignedRoom || 
      item.assignedRoom === 'Whole House' || 
      item.assignedRoom === currentRoomName
    );
  };

  // --- BUDGET MATH ---
  const ROOM_SQ_FT = { "Ada’s Room": 180, "Bathroom": 75, "Other": 120, "Emmy’s Room": 200, "Stairwell": 80, "Reese’s Room": 220, "Upstairs bathroom": 90 };
  const BASE_WALL_SQ_FT = 350; 

  const finishSpecsByRoom = Object.entries(finishes).reduce((specs, [meshId, materialState]) => {
    const roomName = roomMetadata[meshId]?.name || formatMeshName(meshId); // Use custom name if available
    if (!specs[roomName]) specs[roomName] = [];
    specs[roomName].push({ meshId, ...materialState }); 
    return specs;
  }, {});

  const calculateRoomCost = (roomName, specs) => {
    let total = 0;
    specs.forEach(spec => {
      const isFloor = spec.meshId.includes('floor');
      if (isFloor && spec.finish) {
        total += (ROOM_SQ_FT[roomName] || 150) * (spec.finish.pricePerSqFt || 1);
      } else if (!isFloor && spec.finish) {
        const cansNeeded = Math.ceil(BASE_WALL_SQ_FT / (spec.finish.sqFtPerCan || 350));
        total += cansNeeded * (spec.finish.pricePerCan || 0);
      }
    });
    return total;
  };

  const totalProjectCost = Object.entries(finishSpecsByRoom).reduce((total, [roomName, specs]) => {
    return total + calculateRoomCost(roomName, specs);
  }, 0) + placedFurniture.reduce((total, item) => total + (item.price || 0), 0); 

  const currentApplied = finishes[activeSelection?.id] || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: 'system-ui, sans-serif', background: '#f8fafc' }}>
      
      {/* HEADER */}
      <div style={{ background: '#1e293b', padding: '15px 20px', display: 'flex', gap: '15px', alignItems: 'center', color: 'white', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', zIndex: 50 }}>
        <h1 style={{ fontSize: '20px', margin: '0 30px 0 0', fontWeight: '800' }}>EvalHub Design</h1>
        <button onClick={() => setActiveTab('board')} style={{ background: activeTab === 'board' ? '#3b82f6' : 'transparent', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          1. Inspiration Board
        </button>
        <button onClick={() => setActiveTab('3d')} style={{ background: activeTab === '3d' ? '#3b82f6' : 'transparent', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          2. 3D Studio
        </button>
        <button onClick={() => setActiveTab('budget')} style={{ background: activeTab === 'budget' ? '#3b82f6' : 'transparent', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          3. Budget & Specs
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '15px', alignItems: 'center' }}>
          <div style={{ background: '#ecfdf5', color: '#059669', padding: '5px 15px', borderRadius: '15px', fontWeight: 'bold', fontSize: '14px' }}>
            Est. Budget: ${totalProjectCost.toFixed(2)}
          </div>
          {isLoaded && <span style={{ fontSize: '12px', color: '#94a3b8' }}>💾 Auto-Saved</span>}
          <button onClick={handleDemolishHouse} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>
            🗑️ Reset House
          </button>
        </div>
      </div>

      {activeTab === 'board' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <InspirationBoard 
            savedImages={savedImages} 
            setSavedImages={setSavedImages} 
            addInspiredMaterial={addInspiredMaterial} 
            addInspiredFurniture={addInspiredFurniture}
          />
        </div>
      )}

      {activeTab === '3d' && (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Canvas shadows>
              <PerspectiveCamera makeDefault position={[0, 40, 50]} fov={50} />
              <OrbitControls target={[0, 0, 0]} maxPolarAngle={Math.PI / 2 - 0.05} makeDefault />
              <ambientLight intensity={0.6} />
              <directionalLight position={[20, 30, 20]} intensity={1.2} castShadow />
              
              <Suspense fallback={null}>
                <MyHouse finishes={finishes} onMeshClick={(type, meshId) => setActiveSelection({ type, id: meshId })} />
                {placedFurniture.map(furn => (
                  <SpawnedFurniture key={furn.instanceId} url={furn.url} initialPosition={furn.position} scale={furn.scale} />
                ))}
              </Suspense>
              
              <ContactShadows position={[0, -0.1, 0]} opacity={0.4} scale={100} blur={2} far={15} />
            </Canvas>
          </div>

          <div style={{ width: '370px', background: 'white', borderLeft: '1px solid #e2e8f0', padding: '20px', display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 15px rgba(0,0,0,0.05)', zIndex: 10, overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, color: '#1f2937' }}>Design Studio</h2>
            
            {activeSelection ? (
              <div>
                {/* NEW: ZONE EDITOR FOR RENAMING */}
                <div style={{ background: '#eff6ff', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #bfdbfe' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '12px', color: '#3b82f6', fontWeight: 'bold', textTransform: 'uppercase' }}>Zone Editor</span>
                    <button onClick={() => setActiveSelection(null)} style={{ background: 'white', color: '#3b82f6', border: '1px solid #bfdbfe', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Close</button>
                  </div>
                  
                  <input 
                    type="text"
                    value={currentRoomName}
                    onChange={(e) => {
                      setRoomMetadata(prev => ({
                        ...prev,
                        [rawRoomId]: { ...prev[rawRoomId], name: e.target.value }
                      }));
                    }}
                    placeholder="Name this room..."
                    style={{ width: '100%', padding: '8px 12px', fontSize: '18px', fontWeight: 'bold', color: '#1e3a8a', background: 'white', border: '1px solid #93c5fd', borderRadius: '6px', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <div style={{ fontSize: '11px', color: '#60a5fa', marginTop: '5px' }}>Raw Mesh ID: {rawRoomId}</div>
                </div>
                
                {activeSelection.type === 'floor' ? (
                  <div>
                    <MaterialLayerSection title="Flooring" listKey="floors" currentApplied={currentApplied.finish} onApply={(mat) => handleApplyMaterial(mat, 'finish')} inspiredList={filterByRoom(allInspiredMaterials.floorFinish)} savedImages={savedImages} />
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                    <MaterialLayerSection title="1. Wall Structure (Trim/Paneling)" listKey="wallStructure" currentApplied={currentApplied.structure} onApply={(mat) => handleApplyMaterial(mat, 'structure')} inspiredList={filterByRoom(allInspiredMaterials.wallStructure)} savedImages={savedImages} />
                    <MaterialLayerSection title="2. Wall Finish (Paint Color)" listKey="paint" currentApplied={currentApplied.finish} onApply={(mat) => handleApplyMaterial(mat, 'finish')} inspiredList={filterByRoom(allInspiredMaterials.wallFinish)} savedImages={savedImages} />
                    <MaterialLayerSection title="3. Wall Overlay (Decals/Wallpaper)" listKey="wallOverlay" currentApplied={currentApplied.overlay} onApply={(mat) => handleApplyMaterial(mat, 'overlay')} inspiredList={filterByRoom(allInspiredMaterials.wallOverlay)} savedImages={savedImages} />
                  </div>
                )}
              </div>
            ) : (
              <div style={{ marginTop: '20px' }}>
                <h3 style={{ fontSize: '16px', color: '#1f2937', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>
                  🛋️ Furnish the Room
                </h3>
                
                {filterByRoom(inspiredFurniture).length > 0 && (
                  <div style={{ marginBottom: '25px' }}>
                    <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '10px' }}>✨ Real-World Matches</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {filterByRoom(inspiredFurniture).map(item => (
                        <div key={item.id} style={{ padding: '12px', background: '#ecfdf5', border: '1px solid #10b981', borderRadius: '8px' }}>
                          <div style={{ fontWeight: 'bold', color: '#064e3b', fontSize: '14px' }}>{item.name}</div>
                          <div style={{ fontSize: '12px', color: '#059669', marginBottom: '10px' }}>${item.price} • Extracted</div>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => handleSpawnFurniture(item)} style={{ flex: 1, padding: '8px', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>
                              + Spawn 3D Model
                            </button>
                            {item.buyUrl && (
                              <a href={item.buyUrl} target="_blank" rel="noreferrer" style={{ padding: '8px', background: 'white', color: '#10b981', border: '1px solid #10b981', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', textDecoration: 'none', textAlign: 'center' }}>
                                View
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '10px' }}>Standard Catalog</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {FURNITURE_CATALOG.map(item => (
                    <button key={item.id} onClick={() => handleSpawnFurniture(item)} style={{ padding: '15px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', fontWeight: 'bold', color: '#334155' }}>
                      <span>{item.name}</span>
                      <span style={{ color: '#10b981', background: '#ecfdf5', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>+ Spawn Item</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'budget' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', color: '#1e293b', margin: '0 0 10px 0', borderBottom: '2px solid #e2e8f0', paddingBottom: '15px' }}>Project Budget & Specs</h2>
          
          {placedFurniture.length > 0 && (
            <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', padding: '20px', marginBottom: '30px' }}>
              <h3 style={{ margin: 0, color: '#1e3a8a', borderBottom: '1px solid #eff6ff', paddingBottom: '10px', marginBottom: '15px' }}>Furnishings & Decor</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {placedFurniture.map(furn => (
                  <div key={furn.instanceId} style={{ display: 'flex', justifyContent: 'space-between', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontWeight: 'bold' }}>{furn.name}</div>
                    <div style={{ fontWeight: 'bold', color: '#475569' }}>${furn.price?.toFixed(2) || '0.00'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Object.keys(finishSpecsByRoom).length === 0 && placedFurniture.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '100px 20px', background: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1', color: '#94a3b8' }}>
              <h3>Your shoppable spec sheet is empty.</h3>
              <p>Apply materials and furniture to your house to build your budget breakdown.</p>
            </div>
          ) : (
            Object.entries(finishSpecsByRoom).map(([roomName, specs]) => {
              const roomTotal = calculateRoomCost(roomName, specs);
              
              return (
                <div key={roomName} style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', padding: '20px', marginBottom: '30px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #eff6ff', paddingBottom: '10px' }}>
                    <h3 style={{ margin: 0, textTransform: 'capitalize', color: '#1e3a8a' }}>{roomName} (Surfaces)</h3>
                    <div style={{ textAlign: 'right', fontWeight: 'bold', color: '#059669', fontSize: '18px' }}>
                      ${roomTotal.toFixed(2)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {specs.map(spec => {
                      const isFloor = spec.meshId.includes('floor');
                      if (!spec.finish) return null; 

                      const sqFt = ROOM_SQ_FT[roomName] || 150;
                      let lineItemCost = 0;
                      if (isFloor) lineItemCost = sqFt * (spec.finish.pricePerSqFt || 1);
                      else lineItemCost = Math.ceil(BASE_WALL_SQ_FT / (spec.finish.sqFtPerCan || 350)) * (spec.finish.pricePerCan || 0);

                      return (
                        <div key={spec.meshId} style={{ display: 'flex', gap: '15px', alignItems: 'center', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
                              {isFloor ? 'Flooring:' : 'Wall Paint:'} {spec.finish.name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                              {isFloor ? `${sqFt} sqft @ $${spec.finish.pricePerSqFt || 0}/sqft` : `Base Wall Seg @ $${spec.finish.pricePerCan || 0}/can`}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontWeight: 'bold', color: '#475569', fontSize: '14px' }}>${lineItemCost.toFixed(2)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 4. HELPER UI: MATERIAL LAYER SECTION
// ==========================================
const MaterialLayerSection = ({ title, listKey, currentApplied, onApply, inspiredList = [], savedImages = [] }) => {
  const catalogList = STANDARD_MATERIALS[listKey];
  
  return (
    <div>
      <h3 style={{ fontSize: '14px', color: '#475569', margin: '0 0 10px 0', borderBottom: '2px solid #e2e8f0', paddingBottom: '8px' }}>{title}</h3>

      {inspiredList.length > 0 && (
        <div style={{ background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', padding: '10px', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', color: '#059669', fontWeight: 'bold', textTransform: 'uppercase' }}>✨ Inspired by your board</div>
          {inspiredList.map(mat => {
            const originImage = savedImages.find(img => img.id === mat.originImageId);
            const isSelected = currentApplied?.id === mat.id;
            return (
              <button key={mat.id} onClick={() => onApply(mat)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', borderRadius: '6px', cursor: 'pointer', border: isSelected ? '2px solid #10b981' : '1px solid transparent', background: isSelected ? 'white' : 'rgba(255,255,255,0.7)', textAlign: 'left' }}>
                {mat.type === 'color' ? ( <div style={{ width: '30px', height: '30px', borderRadius: '4px', background: mat.color, border: '1px solid #e2e8f0' }} /> ) : mat.url ? ( <div style={{ width: '30px', height: '30px', borderRadius: '4px', backgroundImage: `url(${mat.url})`, backgroundSize: 'cover', border: '1px solid #e2e8f0' }} /> ) : ( <div style={{ width: '30px', height: '30px', borderRadius: '4px', background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>🆇</div> )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{mat.name}</div>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>Matched photorealistic asset</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
        {catalogList.map(mat => {
          const isSelected = currentApplied?.id === mat.id;
          return (
            <button key={mat.id} onClick={() => onApply(mat)} title={mat.name} style={{ height: '50px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: isSelected ? '3px solid #3b82f6' : '1px solid #cbd5e1', background: 'white', position: 'relative' }}>
              {mat.type === 'color' ? ( <div style={{ width: '100%', height: '100%', background: mat.color }} /> ) : mat.url ? ( <div style={{ width: '100%', height: '100%', backgroundImage: `url(${mat.url})`, backgroundSize: 'cover', backgroundPosition: 'center' }} /> ) : ( <div style={{ fontSize: '20px' }}>🆇</div> )}
            </button>
          );
        })}
      </div>
    </div>
  );
};