import React, { useState } from 'react';
import DrawingOverlay from '../DrawingOverlay';
import WallTracer from './WallTracer';
import Scene3D from './Scene3D';
import { calculateMagicMultiplier } from '../utils/mathUtils';

const CalibrationCanvas = ({ uploadedImageSrc }) => {
  const [step, setStep] = useState('CALIBRATE_LINE');
  const [lineCoords, setLineCoords] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [magicMultiplier, setMagicMultiplier] = useState(null);
  const [finalWalls, setFinalWalls] = useState([]);

  const handleLineFinished = (coords) => {
    setLineCoords(coords);
    setStep('CALIBRATE_INPUT');
  };

  const handleScaleSubmit = () => {
    const multiplier = calculateMagicMultiplier(lineCoords, Number(inputValue));
    setMagicMultiplier(multiplier);
    setStep('TRACE_WALLS');
  };

  const handleExtrude = (walls) => {
    setFinalWalls(walls);
    setStep('VIEW_3D');
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {step === 'VIEW_3D' ? (
        <>
          <h2>Step 3: 3D Environment</h2>
          <button onClick={() => setStep('TRACE_WALLS')} style={{ marginBottom: '15px' }}>
            ← Back to Editing Walls
          </button>
          <Scene3D walls={finalWalls} multiplier={magicMultiplier} />
        </>
      ) : (
        <>
          <h2>{step === 'TRACE_WALLS' ? 'Step 2: Trace The Walls' : 'Step 1: Set the Scale'}</h2>
          
          <div style={{ position: 'relative', display: 'inline-block', border: '2px solid #ccc' }}>
            <img 
              src={uploadedImageSrc} 
              alt="Blueprint" 
              style={{ display: 'block', maxWidth: '1000px', userSelect: 'none' }} 
              draggable="false"
            />
            
            {step === 'CALIBRATE_LINE' && (
              <DrawingOverlay onLineDrawn={handleLineFinished} />
            )}

            {step === 'TRACE_WALLS' && (
              <WallTracer onExtrude={handleExtrude} />
            )}
          </div>

          {step === 'CALIBRATE_INPUT' && (
            <div style={{ marginTop: '20px', padding: '15px', background: '#f0f0f0' }}>
              <label>Real-world length of the red line: </label>
              <input 
                type="number" 
                value={inputValue} 
                onChange={(e) => setInputValue(e.target.value)} 
                placeholder="e.g. 12"
              />
              <span> feet</span>
              <button onClick={handleScaleSubmit} style={{ marginLeft: '10px' }}>
                Lock Scale & Start Tracing
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CalibrationCanvas;