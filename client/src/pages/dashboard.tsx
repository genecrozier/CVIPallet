import { useState, useEffect } from "react";
import { Knob } from "@/components/cvi/knob";
import { LED } from "@/components/cvi/led";
import { SegmentDisplay } from "@/components/cvi/segment-display";
import { ScopeChart } from "@/components/cvi/chart";
import { CANMonitor, type CANMessage } from "@/components/cvi/can-monitor";
import { ToggleSwitch } from "@/components/cvi/switch";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Pause, Square, RefreshCw, Zap } from "lucide-react";

export default function Dashboard() {
  const [isRunning, setIsRunning] = useState(false);
  const [velocity, setVelocity] = useState(0);
  const [torque, setTorque] = useState(0);
  const [position, setPosition] = useState(0);
  const [targetVelocity, setTargetVelocity] = useState(0);
  
  const [nodeState, setNodeState] = useState<'STOPPED' | 'OPERATIONAL' | 'PRE-OPERATIONAL'>('PRE-OPERATIONAL');
  const [canLog, setCanLog] = useState<CANMessage[]>([]);
  
  // Simulated scope data
  const [scopeData, setScopeData] = useState<{time: number, value: number, target: number}[]>([]);

  // Simulation loop
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      // Simulate physics
      setVelocity(prev => {
        const diff = targetVelocity - prev;
        return prev + diff * 0.1; // Simple lag
      });
      
      setPosition(prev => prev + velocity * 0.01);
      setTorque(Math.abs(targetVelocity - velocity) * 5); // Fake torque based on error

      // Update scope
      setScopeData(prev => {
        const newData = [...prev, {
          time: Date.now(),
          value: velocity,
          target: targetVelocity
        }];
        return newData.slice(-50); // Keep last 50 points
      });

      // Generate CAN Traffic
      if (Math.random() > 0.7) {
        const newMsg: CANMessage = {
          id: Date.now() + Math.random(),
          timestamp: new Date().toLocaleTimeString().split(' ')[0] + '.' +  Math.floor(Math.random() * 999),
          cobId: `0x${(0x180 + 1).toString(16).toUpperCase()}`, // PDO1
          dlc: 8,
          data: [
            Math.floor(velocity).toString(16).padStart(2,'0').toUpperCase(),
            '00', '00', '00', 
            Math.floor(Math.random()*255).toString(16).padStart(2,'0').toUpperCase(),
            '00', '00', '00'
          ],
          type: 'TX'
        };
        setCanLog(prev => [...prev.slice(-100), newMsg]);
      }

    }, 50);

    return () => clearInterval(interval);
  }, [isRunning, targetVelocity, velocity]);

  // Initial dummy data
  useEffect(() => {
    const initialData = Array(50).fill(0).map((_, i) => ({ time: i, value: 0, target: 0 }));
    setScopeData(initialData);
  }, []);

  const handleStart = () => {
    setIsRunning(true);
    setNodeState('OPERATIONAL');
    addLog('NMT', 'Start Remote Node');
  };

  const handleStop = () => {
    setIsRunning(false);
    setNodeState('STOPPED');
    setVelocity(0);
    setTargetVelocity(0);
    addLog('NMT', 'Stop Remote Node');
  };

  const addLog = (type: string, msg: string) => {
    setCanLog(prev => [...prev.slice(-100), {
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString().split(' ')[0] + '.' + Math.floor(Math.random() * 999),
      cobId: type === 'NMT' ? '0x000' : '0x601',
      dlc: 2,
      data: ['01', '00'],
      type: 'RX'
    }]);
  };

  return (
    <div className="min-h-screen bg-background p-4 font-sans text-foreground">
      {/* Top Header Bar */}
      <header className="mb-4 bg-panel border-b-2 border-panel-shadow p-2 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary text-white flex items-center justify-center font-bold rounded-sm shadow-sm">
            <Zap className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground/80 uppercase">
            CANopen <span className="text-primary">Master Control</span>
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
          <span>PORT: COM3</span>
          <span>BAUD: 1000 kbit/s</span>
          <div className={`px-2 py-0.5 rounded-sm text-white font-bold ${isRunning ? 'bg-green-600' : 'bg-red-600'}`}>
            {isRunning ? 'CONNECTED' : 'DISCONNECTED'}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-4 h-[calc(100vh-100px)]">
        
        {/* Left Column: Drive Control Panel */}
        <div className="col-span-12 md:col-span-3 flex flex-col gap-4">
          <section className="cvi-panel p-4 flex flex-col gap-6 relative">
            <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase">
              Drive Status
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <LED isOn={nodeState === 'OPERATIONAL'} label="Run" color="green" />
              <LED isOn={Math.abs(velocity - targetVelocity) > 10} label="Error" color="red" />
              <LED isOn={true} label="Power" color="blue" />
              <LED isOn={velocity !== 0} label="Motion" color="yellow" />
            </div>

            <div className="space-y-4 pt-4 border-t border-panel-border">
              <SegmentDisplay 
                value={Math.round(velocity)} 
                label="Velocity (RPM)" 
                digits={4}
                className="w-full text-center"
              />
              <SegmentDisplay 
                value={Math.round(torque)} 
                label="Torque (Nm)" 
                digits={4} 
                color="hsl(45, 100%, 50%)"
                className="w-full text-center"
              />
            </div>
          </section>

          <section className="cvi-panel p-4 flex-1 flex flex-col gap-6 relative">
            <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase">
              Manual Control
            </div>

            <div className="flex flex-col items-center gap-6 py-4">
              <Knob 
                value={targetVelocity} 
                min={0} 
                max={3000} 
                onChange={setTargetVelocity} 
                label="Target Vel" 
                units=" rpm"
                size={96}
              />
              
              <div className="w-full flex justify-between px-4">
                <ToggleSwitch 
                  checked={isRunning} 
                  onCheckedChange={isRunning ? handleStop : handleStart}
                  label="Enable"
                  vertical
                />
                 <ToggleSwitch 
                  checked={false} 
                  onCheckedChange={() => {}}
                  label="Reverse"
                  vertical
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-auto">
              <button 
                className="cvi-button px-4 py-2 text-sm font-bold flex items-center justify-center gap-2 active:translate-y-[1px]"
                onClick={handleStart}
              >
                <Play className="w-4 h-4 text-green-600" /> Start
              </button>
              <button 
                className="cvi-button px-4 py-2 text-sm font-bold flex items-center justify-center gap-2 active:translate-y-[1px]"
                onClick={handleStop}
              >
                <Square className="w-4 h-4 text-red-600" /> Stop
              </button>
            </div>
          </section>
        </div>

        {/* Center Column: Graphs & Data */}
        <div className="col-span-12 md:col-span-6 flex flex-col gap-4">
          <section className="cvi-panel p-1 flex-1 flex flex-col relative min-h-[300px]">
             <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase z-10">
              Velocity Scope
            </div>
            <div className="flex-1 bg-black p-2 m-2 border-2 border-panel-shadow cvi-inset">
              <ScopeChart 
                data={scopeData} 
                dataKey="value" 
                min={0} 
                max={3500}
                className="h-full"
              />
            </div>
          </section>

          <section className="cvi-panel p-4 h-[300px] relative">
            <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase">
              Object Dictionary (0x6040 Controlword)
            </div>
            
            <div className="grid grid-cols-8 gap-1 font-mono text-xs mt-4">
              {['Bit 7', 'Bit 6', 'Bit 5', 'Bit 4', 'Bit 3', 'Bit 2', 'Bit 1', 'Bit 0'].map((label, i) => (
                <div key={i} className="flex flex-col items-center gap-1 border border-panel-border p-1 bg-panel-highlight/20">
                  <div className={`w-3 h-3 rounded-full border border-gray-500 ${isRunning && i === 7 ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span className="text-[10px] text-gray-500">{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
               <div>
                  <label className="text-xs font-bold text-gray-500">Node ID</label>
                  <input type="text" value="0x01" readOnly className="w-full bg-input border border-panel-shadow p-1 font-mono text-sm" />
               </div>
               <div>
                  <label className="text-xs font-bold text-gray-500">Baud Rate</label>
                  <select className="w-full bg-input border border-panel-shadow p-1 font-mono text-sm">
                    <option>1000 kbit/s</option>
                    <option>500 kbit/s</option>
                    <option>250 kbit/s</option>
                  </select>
               </div>
            </div>
          </section>
        </div>

        {/* Right Column: Bus Log */}
        <div className="col-span-12 md:col-span-3 flex flex-col">
          <section className="cvi-panel p-2 flex-1 flex flex-col relative h-full">
            <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase">
              CAN Bus Monitor
            </div>
            
            <div className="flex justify-between items-center mt-2 mb-2 px-1">
              <span className="text-xs font-mono text-gray-500">BUFFER: {canLog.length}/100</span>
              <button 
                onClick={() => setCanLog([])}
                className="text-xs flex items-center gap-1 text-primary hover:text-primary/80"
              >
                <RefreshCw className="w-3 h-3" /> Clear
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              <CANMonitor messages={canLog} className="h-full" />
            </div>
          </section>
        </div>

      </div>
    </div>
  );
}
