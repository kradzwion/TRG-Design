import React, { useState } from 'react';
import DrawingOverlay from '../DrawingOverlay';
import WallTracer from './WallTracer';
import ApertureTracer from './ApertureTracer';
import Scene3D from './Scene3D';
import { calculateMagicMultiplier } from '../utils/mathUtils';

const CalibrationCanvas = ({ uploadedImageSrc }) => {
  const [step, setStep] = useState('SCALE_LINE');
  const [multiplier, setMultiplier] = useState(null);
  const [lineCoords, setLineCoords] = useState(null);
  const [walls, setWalls] = useState([]);
  const [apertures, setApertures] = useState([]);
  const [val, setVal] = useState('');

  return (
    <div style={{ position: 'relative' }}>
      {step === '3D' && <Scene3D walls={walls} apertures={apertures} multiplier={multiplier} />}
      
      {step !== '3D' && (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img src={uploadedImageSrc} style={{ maxWidth: '1000px' }} draggable="false" />
          {step === 'SCALE_LINE' && <DrawingOverlay onLineDrawn={(c) => { setLineCoords(c); setStep('SCALE_INPUT'); }} />}
          {step === 'WALLS' && <WallTracer onExtrude={(w) => { setWalls(w); setStep('APERTURES'); }} />}
          {step === 'APERTURES' && <ApertureTracer walls={walls} onFinish={(a) => { setApertures(a); setStep('3D'); }} />}
        </div>
      )}

      {step === 'SCALE_INPUT' && (
        <div style={{ padding: '20px', background: '#eee' }}>
          <input type="number" value={val} onChange={e => setVal(e.target.value)} />
          <button onClick={() => { setMultiplier(calculateMagicMultiplier(lineCoords, Number(val))); setStep('WALLS'); }}>Set Scale</button>
        </div>
      )}
    </div>
  );
};

export default CalibrationCanvas;