import React, { useMemo } from 'react';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

// ==========================================
// THE FIX: SAFE FALLBACK TEXTURES
// ==========================================
// A completely invisible 1x1 pixel image encoded in Base64 (Cannot trigger 403 errors)
const SAFE_TRANSPARENT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
// A flat normal map (neutral blue) to prevent lighting glitches when no paneling is applied
const SAFE_NORMAL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

// --- HELPER 1: The Layered Wall Material ( Sims Mode) ---
const LayeredWallSurface = ({ geometry, currentApplied = {}, onClick }) => {
  const finish = currentApplied.finish;     
  const structure = currentApplied.structure; 
  const overlay = currentApplied.overlay;     

  // CRITICAL FIX: We use the safe Base64 strings instead of hardcoded Pixabay links!
  // Hooks must always run, so we feed them the invisible pixel if no URL exists.
  const structureMap = useTexture(structure?.url || SAFE_NORMAL);
  const decalMap = useTexture(overlay?.url || SAFE_TRANSPARENT);

  const wallMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: finish?.color || "#ffffff", 
      roughness: 0.9,
      metalness: 0,
    });
  }, [finish?.color]);

  useMemo(() => {
    if (structure?.url) {
      wallMaterial.normalMap = structureMap;
      wallMaterial.normalMap.wrapS = wallMaterial.normalMap.wrapT = THREE.RepeatWrapping;
      wallMaterial.normalMap.repeat.set(4, 2); 
    } else {
      wallMaterial.normalMap = null;
    }
    wallMaterial.needsUpdate = true;
  }, [wallMaterial, structure, structureMap]);

  const decalMaterial = useMemo(() => {
    if (!overlay?.url) return null;
    return new THREE.MeshStandardMaterial({
      map: decalMap, 
      transparent: true,
      alphaTest: 0.5, 
      depthWrite: false, 
      roughness: 1,
    });
  }, [overlay, decalMap]);

  return (
    <group onClick={onClick}>
      <mesh geometry={geometry} material={wallMaterial} castShadow />
      {decalMaterial && (
        <mesh geometry={geometry} material={decalMaterial} position={[0.001, 0, 0.001]} />
      )}
    </group>
  );
};

// --- HELPER 2: Standard Flooring (Single Layer) ---
const SmartFloor = ({ geometry, material, onClick }) => {
  // Always call the hook to prevent React crashes, feed it the invisible pixel if no URL
  const texture = useTexture(material?.url || SAFE_TRANSPARENT);

  if (!material) {
    return <mesh geometry={geometry} onClick={onClick}><meshStandardMaterial color="#f8fafc" roughness={1}/></mesh>
  }
  
  const isColor = material.type === 'color';
  
  if (!isColor) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 6); 
  }

  return (
    <mesh geometry={geometry} onClick={onClick}>
      {isColor ? (
        <meshStandardMaterial color={material.color} roughness={0.8} />
      ) : (
        <meshStandardMaterial map={texture} roughness={0.6} />
      )}
    </mesh>
  );
};

// ==========================================
// MAIN EXPORT: MYHOUSE.JSX
// ==========================================
export default function MyHouse({ finishes = {}, onMeshClick, ...props }) {
  const { nodes } = useGLTF('/my-house.glb');

  return (
    <group {...props} dispose={null}>
      {Object.entries(nodes).map(([name, node]) => {
        if (node.type !== 'Mesh') return null;

        const lowerName = name.toLowerCase();
        const isFloor = lowerName.includes('floor');
        const isWall = lowerName.includes('wall') || lowerName.includes('joint');
        const isSelectable = isFloor || isWall;
        
        const isFurniture = !isSelectable && !lowerName.includes('window') && !lowerName.includes('door') && !lowerName.includes('stairs');
        const yOffset = isFurniture ? 0.5 : 0; 

        const currentFinishState = finishes[name];

        return (
          <group key={name} position={[0, yOffset, 0]}>
            {isWall ? (
              <LayeredWallSurface 
                geometry={node.geometry}
                currentApplied={currentFinishState} 
                onClick={(e) => { e.stopPropagation(); onMeshClick('wall', name); }}
              />
            ) : isFloor ? (
              <SmartFloor 
                geometry={node.geometry}
                material={currentFinishState?.finish} 
                onClick={(e) => { e.stopPropagation(); onMeshClick('floor', name); }}
              />
            ) : (
              <mesh geometry={node.geometry} material={node.material} />
            )}
          </group>
        );
      })}
    </group>
  );
}

useGLTF.preload('/my-house.glb');