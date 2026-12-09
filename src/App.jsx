import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { Play, RotateCcw, Pencil, CheckCircle } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts';

const MEASUREMENT_STEP = 2; 
const TOTAL_DISTANCE_M = 100; 
const INITIAL_SPEED_MPS = 2.5;
const CAR_IMG_SRC = `${import.meta.env.BASE_URL}car.png`;

function MeasurementOverlay({ containerWidth, carWidth, onChange }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isMeasured, setIsMeasured] = useState(false);
  const [startRatio, setStartRatio] = useState(0);
  const [endRatio, setEndRatio] = useState(0);
  const activePointerId = useRef(null);
  const overlayWidthRef = useRef(containerWidth || 1);

  const getRatioFromEvent = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width || containerWidth || 1;
    overlayWidthRef.current = width;
    const x = Math.max(0, Math.min(e.clientX - rect.left, width));
    return { ratio: x / width, width };
  };

  const calculateMeters = (r1, r2, width) => {
    const effectiveWidth = Math.max(1, width - carWidth);
    const distancePx = Math.abs(r2 - r1) * width;
    const distanceM = (distancePx / effectiveWidth) * TOTAL_DISTANCE_M;
    return Math.round(distanceM * 10) / 10;
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId.current !== null) return;
    e.preventDefault();
    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events in tests may not support pointer capture
    }
    const { ratio } = getRatioFromEvent(e);
    setStartRatio(ratio);
    setEndRatio(ratio);
    setIsDragging(true);
    setIsMeasured(false);
    onChange(null);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || activePointerId.current !== e.pointerId) return;
    const { ratio } = getRatioFromEvent(e);
    setEndRatio(ratio);
  };

  const finishPointer = (e, cancelled = false) => {
    if (!isDragging || activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore pointer capture release errors
    }
    setIsDragging(false);
    if (cancelled) {
      setIsMeasured(false);
      onChange(null);
      return;
    }
    const { ratio, width } = getRatioFromEvent(e);
    setEndRatio(ratio);
    setIsMeasured(true);
    onChange(calculateMeters(startRatio, ratio, width));
  };

  const minRatio = Math.min(startRatio, endRatio);
  const spanRatio = Math.abs(endRatio - startRatio);
  const centerPct = Math.min(90, Math.max(10, ((startRatio + endRatio) / 2) * 100));
  const liveMeters = calculateMeters(startRatio, endRatio, overlayWidthRef.current || containerWidth);

  return (
    <div 
      className="measurement-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
    >
      {(isDragging || isMeasured) && (
        <>
          <div 
            className="measurement-line"
            style={{
              left: `${minRatio * 100}%`,
              width: `${spanRatio * 100}%`,
              bottom: '20%',
              transform: 'translateY(50%)'
            }}
          />
          <div className="measurement-point" style={{ left: `${startRatio * 100}%`, bottom: '20%', transform: 'translate(-50%, 50%)' }} />
          <div className="measurement-point" style={{ left: `${endRatio * 100}%`, bottom: '20%', transform: 'translate(-50%, 50%)' }} />
          <div 
            className="measurement-tooltip"
            style={{
              left: `${centerPct}%`,
              bottom: 'calc(20% + 14px)'
            }}
          >
            Dráha: {liveMeters} m
          </div>
        </>
      )}
    </div>
  );
}

function App() {
  const [maxTime, setMaxTime] = useState(18);
  const [phase, setPhase] = useState('setup'); 
  const [currentTime, setCurrentTime] = useState(0);
  const [physicsData, setPhysicsData] = useState([]); 
  const [measurementStepIndex, setMeasurementStepIndex] = useState(1); 
  const [measurements, setMeasurements] = useState([]); 
  const [activeTab, setActiveTab] = useState('simulation'); 
  const [visibleCharts, setVisibleCharts] = useState({ s: true, v: false, a: false });
  const [pendingMeasurement, setPendingMeasurement] = useState(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [initialSpeedMode, setInitialSpeedMode] = useState('nonzero');

  const containerRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [activeTab]);

  const carWidth = containerWidth < 540 ? 96 : containerWidth < 820 ? 112 : 132;

  const generatePhysics = (simDuration, startSpeed) => {
    const baseA = (2 * (TOTAL_DISTANCE_M - startSpeed * simDuration)) / (simDuration * simDuration);
    let currentX = 0;
    let currentV = startSpeed;
    const data = [];
    
    data.push({ t: 0, x: 0, v: startSpeed, a: 0 });
    
    for (let t = MEASUREMENT_STEP; t <= simDuration; t += MEASUREMENT_STEP) {
      const fluctuation = 1 + (Math.random() * 0.2 - 0.1); 
      const stepA = baseA * fluctuation;
      const newV = currentV + stepA * MEASUREMENT_STEP;
      const newX = currentX + currentV * MEASUREMENT_STEP + 0.5 * stepA * MEASUREMENT_STEP * MEASUREMENT_STEP;
      
      data.push({ t, x: newX, v: newV, a: stepA });
      currentX = newX;
      currentV = newV;
    }

    const scale = currentX > 0 ? TOTAL_DISTANCE_M / currentX : 1;
    const normalizedData = data.map((d) => ({
      t: d.t,
      x: d.x * scale,
      v: d.v * scale,
      a: d.a * scale
    }));
    
    setPhysicsData(normalizedData);
    return normalizedData;
  };

  const startSimulation = () => {
    const possibleTimes = [14, 16, 18, 20];
    const newMaxTime = possibleTimes[Math.floor(Math.random() * possibleTimes.length)];
    const startSpeed = initialSpeedMode === 'zero' ? 0 : INITIAL_SPEED_MPS;
    setMaxTime(newMaxTime);
    
    generatePhysics(newMaxTime, startSpeed);
    setPhase('simulation');
    setCurrentTime(0);
    setActiveTab('simulation');
    
    const startTime = performance.now();
    const timeScale = 0.5; // Zrychlená simulace (2x)
    
    const animate = (now) => {
      const elapsed = (now - startTime) / 1000;
      const simTime = elapsed / timeScale;
      
      if (simTime >= newMaxTime) {
        setCurrentTime(newMaxTime);
        setPhase('measurement');
        setMeasurements([{
          step: 0,
          time: 0,
          stepDistance: 0,
          measuredDistance: 0,
          speed: initialSpeedMode === 'zero' ? 0 : null,
          speedIncrement: null
        }]);
        setMeasurementStepIndex(1);
      } else {
        setCurrentTime(simTime);
        animRef.current = requestAnimationFrame(animate);
      }
    };
    
    animRef.current = requestAnimationFrame(animate);
  };

  const reset = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setPhase('setup');
    setCurrentTime(0);
    setPhysicsData([]);
    setMeasurements([]);
    setMeasurementStepIndex(1);
    setActiveTab('simulation');
    setVisibleCharts({ s: true, v: false, a: false });
    setPendingMeasurement(null);
  };

  const getPositionAtTime = (t) => {
    if (!physicsData || physicsData.length === 0) return 0;
    if (t >= maxTime) return physicsData[physicsData.length - 1].x;
    if (t <= 0) return 0;
    
    const stepObj = physicsData.find(d => d.t >= t) || physicsData[physicsData.length - 1];
    const prevObj = physicsData.find(d => d.t === stepObj.t - MEASUREMENT_STEP) || physicsData[0];
    
    if (prevObj.t === stepObj.t) return stepObj.x;
    
    const dt = t - prevObj.t;
    const pos = prevObj.x + prevObj.v * dt + 0.5 * stepObj.a * dt * dt;
    return isNaN(pos) ? 0 : pos;
  };

  const handleMeasurement = (measuredValueInMeters) => {
    const stepData = physicsData[measurementStepIndex];
    const prevMeasured = measurements[measurementStepIndex - 1];
    
    const currentTotalDistance = prevMeasured.measuredDistance + measuredValueInMeters;
    const dt = stepData.t - prevMeasured.time;
    const speed = measuredValueInMeters / dt;
    const speedIncrement = prevMeasured.speed !== null ? speed - prevMeasured.speed : null;
    
    const newMeasurement = {
      step: measurementStepIndex,
      time: stepData.t,
      stepDistance: measuredValueInMeters,
      measuredDistance: currentTotalDistance,
      speed: speed,
      speedIncrement: speedIncrement
    };
    
    const updated = [...measurements, newMeasurement];
    setMeasurements(updated);
    
    if (measurementStepIndex < physicsData.length - 1) {
      setMeasurementStepIndex(measurementStepIndex + 1);
    } else {
      setPhase('results');
    }
  };

  const rawMeters = phase === 'simulation' ? getPositionAtTime(currentTime) : 0;
  const currentTotalMeters = isNaN(rawMeters) ? 0 : rawMeters;
  const currentRatio = currentTotalMeters / TOTAL_DISTANCE_M;
  
  let measPrevRatio = 0;
  let measCurrRatio = 0;
  let measTime = 0;
  if (phase === 'measurement' && physicsData.length > 0) {
    const prevMeters = physicsData[measurementStepIndex - 1].x;
    const currMeters = physicsData[measurementStepIndex].x;
    measTime = physicsData[measurementStepIndex].t;
    
    measPrevRatio = prevMeters / TOTAL_DISTANCE_M;
    measCurrRatio = currMeters / TOTAL_DISTANCE_M;
  }

  const chartData = measurements.map((m, i) => {
    let a = null;
    if (i >= 1 && m.speed !== null && measurements[i - 1].speed !== null) {
      const prev = measurements[i - 1];
      const dv = m.speed - prev.speed;
      const dt = m.time - prev.time;
      a = dt > 0 ? dv / dt : 0;
    }
    return {
      time: m.time,
      s: m.measuredDistance,
      v: m.speed,
      a: a
    };
  });

  return (
    <div className="app-container">
      <div className="left-panel">
        <div className="panel-card panel-header">
          <h1 className="panel-title">Pohyb auta</h1>
          <p className="help-text">
            Simulace pro výuku kinematiky. Sledujte pohyb auta a odměřte jeho dráhu.
          </p>
        </div>

        <div className="sidebar-cards">
          <div className="controls-card">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Ovládání</h2>
            
            <div className="control-row">
              <span className="control-label">Stav:</span>
              <span className="control-value" style={{ color: phase === 'measurement' ? '#b85b56' : 'inherit'}}>
                {phase === 'setup' && 'Připraveno'}
                {phase === 'simulation' && 'Probíhá simulace...'}
                {phase === 'measurement' && 'Fáze odměřování'}
                {phase === 'results' && 'Hotovo'}
              </span>
            </div>
            
            <div className="control-row">
              <span className="control-label">Aktuální čas:</span>
              <span className="control-value">
                {phase === 'simulation' 
                  ? `${Math.floor(currentTime)} s / ${maxTime} s` 
                  : phase === 'measurement' 
                    ? `${measTime} s / ${maxTime} s`
                    : `${phase === 'setup' ? '0' : maxTime} s / ${maxTime} s`
                }
              </span>
            </div>

            <div className="speed-mode-group">
              <span className="control-label">Počáteční rychlost:</span>
              <div className="speed-mode-buttons" role="group" aria-label="Počáteční rychlost">
                <button
                  type="button"
                  className={`btn btn-mode ${initialSpeedMode === 'zero' ? 'active' : ''}`}
                  onClick={() => setInitialSpeedMode('zero')}
                  disabled={phase !== 'setup'}
                  aria-pressed={initialSpeedMode === 'zero'}
                >
                  v = 0
                </button>
                <button
                  type="button"
                  className={`btn btn-mode ${initialSpeedMode === 'nonzero' ? 'active' : ''}`}
                  onClick={() => setInitialSpeedMode('nonzero')}
                  disabled={phase !== 'setup'}
                  aria-pressed={initialSpeedMode === 'nonzero'}
                >
                  v &gt; 0
                </button>
              </div>
            </div>

            <div className="control-actions">
              <button 
                className="btn btn-primary" 
                onClick={startSimulation}
                disabled={phase !== 'setup'}
              >
                <Play size={16} /> Start simulace
              </button>
              
              <button 
                className="btn btn-outline"
                onClick={reset}
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>
          </div>

          <div className="controls-card help-card">
            <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Nápověda</h2>
            <p className="help-text">
              {phase === 'setup' && 'Stiskněte Start simulace pro začátek.'}
              {phase === 'simulation' && 'Sledujte pohyb auta. Zrychlení se může mírně měnit.'}
              {phase === 'measurement' && 'Nyní v plátně interaktivně odměřujte dráhu pro každý 2s úsek. Klikněte myší nebo táhněte prstem úsečku mezi pozicemi aut a potvrďte ji tlačítkem Zapsat.'}
              {phase === 'results' && 'Výborně! Měření je u konce. Nyní se přepněte do záložky Graf závislosti dráhy na čase.'}
            </p>
          </div>
        </div>
      </div>

      <div className="main-panel">
        <div className="tabs" role="tablist">
          <button 
            type="button"
            role="tab"
            aria-selected={activeTab === 'simulation'}
            className={`tab ${activeTab === 'simulation' ? 'active' : ''}`}
            onClick={() => setActiveTab('simulation')}
          >
            Simulace pohybu
          </button>
          <button 
            type="button"
            role="tab"
            aria-selected={activeTab === 'charts'}
            disabled={phase !== 'results'}
            className={`tab ${activeTab === 'charts' ? 'active' : ''}`}
            onClick={() => phase === 'results' && setActiveTab('charts')}
          >
            Graf závislosti dráhy na čase
          </button>
        </div>

        {activeTab === 'simulation' && (
          <div className="simulation-area" ref={containerRef} style={{ '--car-width': `${carWidth}px` }}>
            <div className="millimeter-paper" />
            
            {phase === 'measurement' && (
              <div className="measurement-info-box">
                <h3>Krok {measurementStepIndex}: t = {measTime} s</h3>
                <p>
                  Změřte vzdálenost mezi šedým (předchozím) a barevným (aktuálním) autem.
                </p>
                <div className="measurement-status-pill">
                  <Pencil size={14} /> Měření aktivní
                </div>
                
                <div className="measurement-box-footer">
                  <div className="measurement-pending-value">
                    {pendingMeasurement !== null ? `${pendingMeasurement} m` : ' '}
                  </div>
                  <button 
                    type="button"
                    className="btn-record"
                    disabled={pendingMeasurement === null}
                    onClick={() => {
                      handleMeasurement(pendingMeasurement);
                      setPendingMeasurement(null);
                    }}
                  >
                    <CheckCircle size={16} /> Zapsat
                  </button>
                </div>
              </div>
            )}

            {phase === 'measurement' && (
              <div 
                className="distance-trail"
                style={{
                  width: `calc(${measPrevRatio * 100}% - ${measPrevRatio * carWidth}px + ${carWidth / 2}px)`
                }}
              />
            )}

            {(phase === 'setup' || phase === 'simulation') && (
              <div 
                className="car-container" 
                style={{ left: `calc(${Math.min(100, currentRatio * 100)}% - ${currentRatio * carWidth}px)` }}
              >
                <img src={CAR_IMG_SRC} alt="Auto" className="car-image" draggable={false} />
              </div>
            )}

            {phase === 'measurement' && (
              <>
                <div 
                  className="car-container ghost-car" 
                  style={{ left: `calc(${measPrevRatio * 100}% - ${measPrevRatio * carWidth}px)` }}
                >
                  <img src={CAR_IMG_SRC} alt="Předchozí pozice auta" className="car-image" draggable={false} />
                </div>
                <div 
                  className="car-container" 
                  style={{ left: `calc(${measCurrRatio * 100}% - ${measCurrRatio * carWidth}px)` }}
                >
                  <img src={CAR_IMG_SRC} alt="Aktuální pozice auta" className="car-image" draggable={false} />
                </div>

                <MeasurementOverlay 
                  key={measurementStepIndex}
                  containerWidth={containerWidth}
                  carWidth={carWidth}
                  onChange={setPendingMeasurement} 
                />
              </>
            )}
            
            {phase === 'results' && (
              <div 
                className="car-container" 
                style={{ left: `calc(100% - ${carWidth}px)` }}
              >
                <img src={CAR_IMG_SRC} alt="Auto v cíli" className="car-image" draggable={false} />
              </div>
            )}
          </div>
        )}

        {activeTab === 'charts' && (
          <div className="charts-area">
            <div className="chart-controls">
              <label className="chart-control-label" style={{ color: '#1e3a5f' }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.s} 
                  onChange={(e) => setVisibleCharts({...visibleCharts, s: e.target.checked})} 
                />
                Dráha s(t)
              </label>
              <label className="chart-control-label" style={{ color: '#618eb3' }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.v} 
                  onChange={(e) => setVisibleCharts({...visibleCharts, v: e.target.checked})} 
                />
                Rychlost v(t)
              </label>
              <label className="chart-control-label" style={{ color: '#b85b56' }}>
                <input 
                  type="checkbox" 
                  checked={visibleCharts.a} 
                  onChange={(e) => setVisibleCharts({...visibleCharts, a: e.target.checked})} 
                />
                Zrychlení a(t)
              </label>
            </div>
            
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" label={{ value: 'Čas [s]', position: 'insideBottomRight', offset: -10 }} />
                  <YAxis yAxisId="left" orientation="left" stroke="#1e3a5f" hide={!visibleCharts.s} />
                  <YAxis yAxisId="right-v" orientation="right" stroke="#618eb3" hide={!visibleCharts.v} />
                  <YAxis yAxisId="right-a" orientation="right" stroke="#b85b56" hide={!visibleCharts.a} />
                  <RechartsTooltip />
                  <Legend verticalAlign="top" height={36}/>
                  {visibleCharts.s && <Line yAxisId="left" type="linear" dataKey="s" name="Dráha [m]" stroke="#1e3a5f" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />}
                  {visibleCharts.v && <Line yAxisId="right-v" type="linear" dataKey="v" name="Rychlost [m/s]" stroke="#618eb3" strokeWidth={3} dot={{ r: 4 }} />}
                  {visibleCharts.a && <Line yAxisId="right-a" type="linear" dataKey="a" name="Zrychlení [m/s²]" stroke="#b85b56" strokeWidth={3} dot={{ r: 4 }} />}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="data-table-container">
          <div className="data-table-title">Tabulka naměřených hodnot</div>
          <table>
            <tbody>
              <tr className="table-row-time">
                <th>Čas [s]</th>
                {physicsData.length > 0 ? physicsData.map((d, i) => (
                  <td key={`t-${i}`}>{d.t}</td>
                )) : [0, 2, 4, 6, 8, 10].map(i => <td key={`t0-${i}`}>{i}</td>)}
                {physicsData.length === 0 && <td>...</td>}
              </tr>
              <tr className="table-row-dist">
                <th>Dráha [m]</th>
                {physicsData.length > 0 ? physicsData.map((d, i) => {
                  if (i === 0) return <td key={`d-${i}`}>0.0</td>;
                  const m = measurements.find(meas => meas.step === i);
                  return <td key={`d-${i}`}>{m ? m.measuredDistance.toFixed(1) : '-'}</td>;
                }) : (
                  <>
                    <td>0.0</td>
                    {[2, 4, 6, 8, 10].map(i => <td key={`d0-${i}`}>-</td>)}
                    <td>-</td>
                  </>
                )}
              </tr>
              <tr className="table-row-step-dist">
                <th>Přírůstek dráhy [m]</th>
                {physicsData.length > 0 ? physicsData.map((d, i) => {
                  if (i === 0) return <td key={`sd-${i}`}>-</td>;
                  const m = measurements.find(meas => meas.step === i);
                  return <td key={`sd-${i}`}>{m ? m.stepDistance.toFixed(1) : '-'}</td>;
                }) : (
                  <>
                    <td>-</td>
                    {[2, 4, 6, 8, 10].map(i => <td key={`sd0-${i}`}>-</td>)}
                    <td>-</td>
                  </>
                )}
              </tr>
              <tr className="table-row-speed">
                <th>Rychlost [m/s]</th>
                {physicsData.length > 0 ? physicsData.map((d, i) => {
                  if (i === 0) return <td key={`v-${i}`}>{initialSpeedMode === 'zero' ? '0.0' : '-'}</td>;
                  const m = measurements.find(meas => meas.step === i);
                  return <td key={`v-${i}`}>{m && m.speed !== null ? m.speed.toFixed(2) : '-'}</td>;
                }) : (
                  <>
                    <td>{initialSpeedMode === 'zero' ? '0.0' : '-'}</td>
                    {[2, 4, 6, 8, 10].map(i => <td key={`v0-${i}`}>-</td>)}
                    <td>-</td>
                  </>
                )}
              </tr>
              <tr className="table-row-step-speed">
                <th>Přírůstek rychlosti [m/s]</th>
                {physicsData.length > 0 ? physicsData.map((d, i) => {
                  if (i === 0) return <td key={`sv-${i}`}>-</td>;
                  const m = measurements.find(meas => meas.step === i);
                  return <td key={`sv-${i}`}>{m && m.speedIncrement !== null ? m.speedIncrement.toFixed(2) : '-'}</td>;
                }) : (
                  <>
                    <td>-</td>
                    {[2, 4, 6, 8, 10].map(i => <td key={`sv0-${i}`}>-</td>)}
                    <td>-</td>
                  </>
                )}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default App;
