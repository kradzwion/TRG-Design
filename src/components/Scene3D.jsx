import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

const Wall3D = ({ wall, multiplier, apertures = [] }) => {
  const deltaX = wall.x2 - wall.x1;
  const deltaY = wall.y2 - wall.y1;
  const lengthFt = Math.sqrt(deltaX ** 2 + deltaY ** 2) * multiplier;
  const angle = Math.atan2(deltaY, deltaX);
  const midX = ((wall.x1 + wall.x2) / 2) * multiplier;
  const midZ = ((wall.y1 + wall.y2) / 2) * multiplier;

  return (
    <group position={[midX, 0, midZ]} rotation={[0, -angle, 0]}>
      {/* Basic Wall */}
      <mesh position={[0, 4.5, 0]}>
        <boxGeometry args={[lengthFt, 9, 0.5]} />
        <meshStandardMaterial color="#e5e7eb" transparent opacity={0.9} />
      </mesh>
      
      {/* Aperture Highlights (Visual only for now) */}
      {apertures.map((ap, i) => {
        const dist = Math.sqrt((ap.x1 - wall.x1) ** 2 + (ap.y1 - wall.y1) ** 2) * multiplier;
        const apLen = Math.sqrt((ap.x2 - ap.x1) ** 2 + (ap.y2 - ap.y1) ** 2) * multiplier;
        return (
          <mesh key={i} position={[dist - lengthFt / 2 + apLen / 2, 4, 0]}>
            <boxGeometry args={[apLen, 5, 0.6]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};

const Scene3D = ({ walls, apertures, multiplier }) => {
  const centerX = (walls[0]?.x1 * multiplier) || 0;
  const centerZ = (walls[0]?.y1 * multiplier) || 0;

  return (
    <div style={{ width: '100%', height: '600px', background: '#000' }}>
      <Canvas camera={{ position: [centerX, 50, centerZ + 50] }}>
        <ambientLight intensity={0.7} />
        <pointLight position={[10, 10, 10]} />
        <OrbitControls target={[centerX, 0, centerZ]} />
        <gridHelper args={[100, 100]} />
        {walls.map((wall, i) => (
          <Wall3D key={i} wall={wall} multiplier={multiplier} apertures={apertures.filter(a => false)} /> 
        ))}
        {/* Simplified: Render apertures as separate boxes for now */}
        {apertures.map((ap, i) => (
          <mesh key={i} position={[((ap.x1+ap.x2)/2)*multiplier, 4, ((ap.y1+ap.y2)/2)*multiplier]}>
             <boxGeometry args={[1, 5, 1]} />
             <meshStandardMaterial color="orange" />
          </mesh>
        ))}
      </Canvas>
    </div>
  );
};

export default Scene3D;