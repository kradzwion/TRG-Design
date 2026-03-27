import React, { useRef, useState, useEffect } from 'react';

const BlueprintEraser = ({ imageUrl, onFinished }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Load the image onto the canvas when it mounts
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // Set canvas to exactly match the image size
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  const startDrawing = (e) => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetHeight);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current.getContext('2d');
    
    // We draw with WHITE to "erase" the black ink of the blueprint
    ctx.strokeStyle = '#ffffff'; 
    ctx.lineCap = 'round';
    ctx.lineWidth = 40; // Thick eraser!
    
    ctx.lineTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    ctx.stroke();
  };

  const stopDrawing = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.closePath();
    setIsDrawing(false);
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <h3 style={{ color: '#ef4444' }}>Scrub out text, dimensions, and symbols!</h3>
      <p>Only leave the solid structural walls.</p>
      
      <div style={{ display: 'inline-block', border: '2px solid #ef4444', cursor: 'crosshair' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          style={{ maxWidth: '1000px', width: '100%', height: 'auto', display: 'block' }}
        />
      </div>

      <div style={{ marginTop: '20px' }}>
        <button 
  onClick={() => onFinished(canvasRef.current)}
  style={{ /* ... styles ... */ }}
>
  {"LOOKS CLEAN -> EXTRACT 3D WALLS"}
</button>
      </div>
    </div>
  );
};

export default BlueprintEraser;