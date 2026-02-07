import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Knob } from "@/components/cvi/knob";
import { LED } from "@/components/cvi/led";
import { SegmentDisplay } from "@/components/cvi/segment-display";
import { ScopeChart } from "@/components/cvi/chart";
import { CANMonitor, type CANMessage } from "@/components/cvi/can-monitor";
import { ToggleSwitch } from "@/components/cvi/switch";
import { Play, Square, RefreshCw, Zap, Save, Trash2, Plus } from "lucide-react";
import type { DeviceConfig } from "@shared/schema";

export default function Dashboard() {
  const queryClient = useQueryClient();

  const [isRunning, setIsRunning] = useState(false);
  const [velocity, setVelocity] = useState(0);
  const [torque, setTorque] = useState(0);
  const [targetVelocity, setTargetVelocity] = useState(0);
  const [reverse, setReverse] = useState(false);

  const [nodeState, setNodeState] = useState<'STOPPED' | 'OPERATIONAL' | 'PRE-OPERATIONAL'>('PRE-OPERATIONAL');
  const [canLog, setCanLog] = useState<CANMessage[]>([]);
  const [scopeData, setScopeData] = useState<{time: number, value: number, target: number}[]>([]);

  const [activeConfigId, setActiveConfigId] = useState<number | null>(null);
  const [selectedBaudRate, setSelectedBaudRate] = useState(1000);
  const [selectedNodeId, setSelectedNodeId] = useState("0x01");

  const canBufferRef = useRef<any[]>([]);
  const flushTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch device configs
  const { data: configs = [], isLoading: configsLoading } = useQuery<DeviceConfig[]>({
    queryKey: ["/api/configs"],
    staleTime: 5000,
  });

  // Create config mutation
  const createConfigMutation = useMutation({
    mutationFn: async (config: { name: string; nodeId: number; baudRate: number }) => {
      const res = await apiRequest("POST", "/api/configs", config);
      return res.json();
    },
    onSuccess: (data: DeviceConfig) => {
      queryClient.invalidateQueries({ queryKey: ["/api/configs"] });
      setActiveConfigId(data.id);
    }
  });

  // Delete config mutation
  const deleteConfigMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/configs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/configs"] });
      setActiveConfigId(null);
    }
  });

  // Flush CAN message buffer to DB
  const flushCanBuffer = useCallback(async () => {
    if (!activeConfigId || canBufferRef.current.length === 0) return;
    const messages = [...canBufferRef.current];
    canBufferRef.current = [];
    try {
      await apiRequest("POST", `/api/configs/${activeConfigId}/messages`, messages);
    } catch {
      // Silently fail, messages are still in UI
    }
  }, [activeConfigId]);

  // Save scope snapshot
  const saveSnapshotMutation = useMutation({
    mutationFn: async () => {
      if (!activeConfigId) return;
      const res = await apiRequest("POST", `/api/configs/${activeConfigId}/snapshots`, {
        name: `Snapshot ${new Date().toLocaleTimeString()}`,
        data: scopeData,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/configs", activeConfigId, "snapshots"] });
    }
  });

  // Fetch saved snapshots
  const { data: snapshots = [] } = useQuery({
    queryKey: ["/api/configs", activeConfigId, "snapshots"],
    enabled: !!activeConfigId,
    queryFn: async () => {
      if (!activeConfigId) return [];
      const res = await fetch(`/api/configs/${activeConfigId}/snapshots`);
      return res.json();
    },
    staleTime: 10000,
  });

  const hasCreatedDefault = useRef(false);

  useEffect(() => {
    if (configsLoading) return;
    if (configs.length === 0 && !createConfigMutation.isPending && !hasCreatedDefault.current) {
      hasCreatedDefault.current = true;
      createConfigMutation.mutate({ name: "Default Drive", nodeId: 1, baudRate: 1000 });
    } else if (configs.length > 0 && !activeConfigId) {
      setActiveConfigId(configs[0].id);
      setSelectedBaudRate(configs[0].baudRate);
      setSelectedNodeId(`0x${configs[0].nodeId.toString(16).padStart(2, '0').toUpperCase()}`);
    }
  }, [configs, activeConfigId]);

  // Flush CAN buffer periodically
  useEffect(() => {
    flushTimerRef.current = setInterval(flushCanBuffer, 5000);
    return () => {
      if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    };
  }, [flushCanBuffer]);

  // Simulation loop
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      const dir = reverse ? -1 : 1;
      setVelocity(prev => {
        const diff = (targetVelocity * dir) - prev;
        return prev + diff * 0.1;
      });

      setTorque(Math.abs(targetVelocity - Math.abs(velocity)) * 5);

      setScopeData(prev => {
        const newData = [...prev, {
          time: Date.now(),
          value: velocity,
          target: targetVelocity * dir
        }];
        return newData.slice(-50);
      });

      if (Math.random() > 0.7) {
        const ts = new Date();
        const timestamp = ts.toLocaleTimeString().split(' ')[0] + '.' + ts.getMilliseconds().toString().padStart(3, '0');
        const velHex = Math.abs(Math.floor(velocity)).toString(16).padStart(4, '0').toUpperCase();
        const newMsg: CANMessage = {
          id: Date.now() + Math.random(),
          timestamp,
          cobId: `0x${(0x180 + (activeConfigId || 1)).toString(16).toUpperCase()}`,
          dlc: 8,
          data: [
            velHex.substring(0, 2), velHex.substring(2, 4),
            '00', '00',
            Math.floor(Math.random() * 255).toString(16).padStart(2, '0').toUpperCase(),
            '00', '00', '00'
          ],
          type: 'TX'
        };
        setCanLog(prev => [...prev.slice(-100), newMsg]);

        canBufferRef.current.push({
          cobId: newMsg.cobId,
          dlc: newMsg.dlc,
          data: newMsg.data,
          direction: newMsg.type,
        });
      }

      // Heartbeat messages
      if (Math.random() > 0.9) {
        const ts = new Date();
        const heartbeat: CANMessage = {
          id: Date.now() + Math.random(),
          timestamp: ts.toLocaleTimeString().split(' ')[0] + '.' + ts.getMilliseconds().toString().padStart(3, '0'),
          cobId: `0x${(0x700 + (activeConfigId || 1)).toString(16).toUpperCase()}`,
          dlc: 1,
          data: ['05'],
          type: 'RX'
        };
        setCanLog(prev => [...prev.slice(-100), heartbeat]);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isRunning, targetVelocity, velocity, reverse, activeConfigId]);

  // Initial scope data
  useEffect(() => {
    setScopeData(Array(50).fill(0).map((_, i) => ({ time: i, value: 0, target: 0 })));
  }, []);

  const handleStart = () => {
    setIsRunning(true);
    setNodeState('OPERATIONAL');
    addNMTLog('Start Remote Node');
  };

  const handleStop = () => {
    setIsRunning(false);
    setNodeState('STOPPED');
    setVelocity(0);
    setTargetVelocity(0);
    flushCanBuffer();
    addNMTLog('Stop Remote Node');
  };

  const addNMTLog = (msg: string) => {
    const ts = new Date();
    setCanLog(prev => [...prev.slice(-100), {
      id: Date.now(),
      timestamp: ts.toLocaleTimeString().split(' ')[0] + '.' + ts.getMilliseconds().toString().padStart(3, '0'),
      cobId: '0x000',
      dlc: 2,
      data: msg.includes('Start') ? ['01', '00'] : ['02', '00'],
      type: 'RX'
    }]);
  };

  const handleClearLog = async () => {
    setCanLog([]);
    if (activeConfigId) {
      try {
        await apiRequest("DELETE", `/api/configs/${activeConfigId}/messages`);
      } catch { /* ignore */ }
    }
  };

  const handleAddConfig = () => {
    const name = `Drive ${configs.length + 1}`;
    createConfigMutation.mutate({ name, nodeId: 1, baudRate: 1000 });
  };

  return (
    <div className="min-h-screen bg-background p-4 font-sans text-foreground">
      {/* Top Header Bar */}
      <header className="mb-4 bg-panel border-b-2 border-panel-shadow p-2 flex justify-between items-center shadow-md" data-testid="header-bar">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary text-white flex items-center justify-center font-bold rounded-sm shadow-sm">
            <Zap className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground/80 uppercase">
            CANopen <span className="text-primary">Master Control</span>
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
          {/* Config selector */}
          <select
            className="bg-input border border-panel-shadow px-2 py-1 text-xs font-mono"
            value={activeConfigId ?? ''}
            onChange={(e) => {
              const id = parseInt(e.target.value);
              setActiveConfigId(id);
              const cfg = configs.find(c => c.id === id);
              if (cfg) {
                setSelectedBaudRate(cfg.baudRate);
                setSelectedNodeId(`0x${cfg.nodeId.toString(16).padStart(2, '0').toUpperCase()}`);
              }
            }}
            data-testid="select-config"
          >
            {configs.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button onClick={handleAddConfig} className="cvi-button px-2 py-1 text-xs" data-testid="button-add-config">
            <Plus className="w-3 h-3 inline" /> Add
          </button>
          <span>BAUD: {selectedBaudRate} kbit/s</span>
          <div
            className={`px-2 py-0.5 rounded-sm text-white font-bold ${isRunning ? 'bg-green-600' : 'bg-red-600'}`}
            data-testid="status-connection"
          >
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
              <LED isOn={nodeState === 'OPERATIONAL'} label="Run" color="green" data-testid="led-run" />
              <LED isOn={Math.abs(velocity - targetVelocity) > 10} label="Error" color="red" />
              <LED isOn={true} label="Power" color="blue" />
              <LED isOn={velocity !== 0} label="Motion" color="yellow" />
            </div>

            <div className="space-y-4 pt-4 border-t border-panel-border">
              <SegmentDisplay
                value={Math.round(velocity)}
                label="Velocity (RPM)"
                digits={5}
                className="w-full text-center"
              />
              <SegmentDisplay
                value={Math.round(torque)}
                label="Torque (Nm)"
                digits={5}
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
                  checked={reverse}
                  onCheckedChange={setReverse}
                  label="Reverse"
                  vertical
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-auto">
              <button
                className="cvi-button px-4 py-2 text-sm font-bold flex items-center justify-center gap-2 active:translate-y-[1px]"
                onClick={handleStart}
                data-testid="button-start"
              >
                <Play className="w-4 h-4 text-green-600" /> Start
              </button>
              <button
                className="cvi-button px-4 py-2 text-sm font-bold flex items-center justify-center gap-2 active:translate-y-[1px]"
                onClick={handleStop}
                data-testid="button-stop"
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
            <div className="absolute top-1 right-2 z-10">
              <button
                onClick={() => saveSnapshotMutation.mutate()}
                className="cvi-button px-2 py-1 text-xs flex items-center gap-1"
                disabled={!activeConfigId || saveSnapshotMutation.isPending}
                data-testid="button-save-snapshot"
              >
                <Save className="w-3 h-3" /> Save
              </button>
            </div>
            <div className="flex-1 bg-black p-2 m-2 border-2 border-panel-shadow cvi-inset">
              <ScopeChart
                data={scopeData}
                dataKey="value"
                min={-3500}
                max={3500}
                className="h-full"
              />
            </div>
          </section>

          <section className="cvi-panel p-4 relative">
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
                <input
                  type="text"
                  value={selectedNodeId}
                  onChange={(e) => setSelectedNodeId(e.target.value)}
                  className="w-full bg-input border border-panel-shadow p-1 font-mono text-sm"
                  data-testid="input-node-id"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Baud Rate</label>
                <select
                  className="w-full bg-input border border-panel-shadow p-1 font-mono text-sm"
                  value={selectedBaudRate}
                  onChange={(e) => setSelectedBaudRate(parseInt(e.target.value))}
                  data-testid="select-baud-rate"
                >
                  <option value={1000}>1000 kbit/s</option>
                  <option value={500}>500 kbit/s</option>
                  <option value={250}>250 kbit/s</option>
                  <option value={125}>125 kbit/s</option>
                </select>
              </div>
            </div>

            {/* Saved snapshots */}
            {snapshots.length > 0 && (
              <div className="mt-4 border-t border-panel-border pt-2">
                <div className="text-xs font-bold text-gray-500 mb-1">Saved Snapshots</div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {snapshots.map((s: any) => (
                    <div key={s.id} className="flex justify-between items-center text-xs font-mono bg-panel-highlight/10 px-2 py-1">
                      <span>{s.name}</span>
                      <button
                        onClick={async () => {
                          await apiRequest("DELETE", `/api/snapshots/${s.id}`);
                          queryClient.invalidateQueries({ queryKey: ["/api/configs", activeConfigId, "snapshots"] });
                        }}
                        className="text-red-500 hover:text-red-700"
                        data-testid={`button-delete-snapshot-${s.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Bus Log */}
        <div className="col-span-12 md:col-span-3 flex flex-col">
          <section className="cvi-panel p-2 flex-1 flex flex-col relative h-full">
            <div className="absolute top-0 left-2 -translate-y-1/2 bg-background px-1 text-xs font-bold text-muted-foreground uppercase">
              CAN Bus Monitor
            </div>

            <div className="flex justify-between items-center mt-2 mb-2 px-1">
              <span className="text-xs font-mono text-gray-500" data-testid="text-buffer-count">BUFFER: {canLog.length}/100</span>
              <button
                onClick={handleClearLog}
                className="text-xs flex items-center gap-1 text-primary hover:text-primary/80"
                data-testid="button-clear-log"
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
