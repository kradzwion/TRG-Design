import React, { useState, useRef } from 'react';

const ApertureTracer = ({ walls, onFinish }) => {
  const [apertures, setApertures] = useState([]);
  const [currentAperture, setCurrentAperture] = useState(null);
  const svgRef = useRef(null);

  const handleClick = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!currentAperture) {
      setCurrentAperture({ x1: x, y1: y, x2: x, y2: y, type: 'window' });
    } else {
      setApertures([...apertures, { ...currentAperture, x2: x, y2: y }]);
      setCurrentAperture(null);
    }
  };

  const handleMouseMove = (e) => {
    if (currentAperture) {
      const rect = svgRef.current.getBoundingClientRect();
      setCurrentAperture({ ...currentAperture, x2: e.clientX - rect.left, y2: e.clientY - rect.top });
    }
  };

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: 'crosshair' }}>
      <svg ref={svgRef} width="100%" height="100%" onClick={handleClick} onMouseMove={handleMouseMove}>
        {/* Render existing walls as faint guides */}
        {walls.map((w, i) => (
          <line key={i} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#ccc" strokeWidth="4" />
        ))}
        {/* Render apertures */}
        {apertures.map((a, i) => (
          <line key={i} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="#f59e0b" strokeWidth="8" />
        ))}
        {currentAperture && (
          <line x1={currentAperture.x1} y1={currentAperture.y1} x2={currentAperture.x2} y2={currentAperture.y2} stroke="#fbbf24" strokeWidth="8" />
        )}
      </svg>
      <div style={{ position: 'absolute', top: 10, left: 10, background: 'white', padding: '10px' }}>
        Click start and end of Windows/Doors on top of walls.
      </div>
      <button 
        onClick={() => onFinish(apertures)}
        style={{ position: 'absolute', top: 10, right: 10, padding: '10px', background: '#f59e0b', color: 'white', border: 'none' }}
      >
        Finalize 3D Model
      </button>
    </div>
  );
};

export default ApertureTracer;