import React, { useState, useRef } from 'react';

const WallTracer = ({ onExtrude }) => {
  const [walls, setWalls] = useState([]);
  const [currentPoint, setCurrentPoint] = useState(null);
  const [mousePos, setMousePos] = useState(null);
  const svgRef = useRef(null);

  const handleClick = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!currentPoint) {
      setCurrentPoint({ x, y });
    } else {
      setWalls([...walls, { x1: currentPoint.x, y1: currentPoint.y, x2: x, y2: y }]);
      setCurrentPoint({ x, y }); 
    }
  };

  const handleMouseMove = (e) => {
    if (currentPoint) {
      const rect = svgRef.current.getBoundingClientRect();
      setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
  };

  const handleContextMenu = (e) => {
    e.preventDefault(); 
    setCurrentPoint(null);
    setMousePos(null);
  };

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: 'crosshair' }}>
      <svg
        ref={svgRef} 
        width="100%" 
        height="100%" 
        onClick={handleClick} 
        onMouseMove={handleMouseMove} 
        onContextMenu={handleContextMenu}
        style={{ display: 'block' }}
      >
        {walls.map((wall, i) => (
          <line key={i} x1={wall.x1} y1={wall.y1} x2={wall.x2} y2={wall.y2} stroke="#3b82f6" strokeWidth="6" />
        ))}
        {currentPoint && mousePos && (
          <line x1={currentPoint.x} y1={currentPoint.y} x2={mousePos.x} y2={mousePos.y} stroke="#93c5fd" strokeWidth="6" strokeDasharray="6,4" />
        )}
        {walls.map((wall, i) => (
           <React.Fragment key={'pts'+i}>
             <circle cx={wall.x1} cy={wall.y1} r="5" fill="#1e3a8a" />
             <circle cx={wall.x2} cy={wall.y2} r="5" fill="#1e3a8a" />
           </React.Fragment>
        ))}
      </svg>

      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(255,255,255,0.9)', padding: '10px', borderRadius: '4px', fontWeight: 'bold' }}>
        Left Click: Draw Wall | Right Click: End Wall
      </div>

      <button
        onClick={() => onExtrude(walls)}
        style={{ position: 'absolute', top: 10, right: 10, padding: '10px 20px', background: '#10b981', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
      >
        Extrude to 3D
      </button>
    </div>
  );
};

export default WallTracer;