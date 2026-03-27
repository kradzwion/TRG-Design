import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

export default function Room3D({ islandColor = "#ffffff" }: { islandColor?: string }) {
  return (
    <div style={{ height: '400px', width: '100%', backgroundColor: '#1a1a1a', borderRadius: '8px', overflow: 'hidden' }}>
      <Canvas camera={{ position: [5, 5, 5], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#cccccc" />
        </mesh>

        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[3, 1, 1.5]} />
          {/* This material listens for the color change! */}
          <meshStandardMaterial color={islandColor} />
        </mesh>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}