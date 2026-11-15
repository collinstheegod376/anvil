import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Play, 
  Pause, 
  Square, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  Download, 
  Cpu, 
  Zap, 
  AlertCircle, 
  Sparkles, 
  ExternalLink,
  Flame,
  Clock,
  Gauge,
  Sliders
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { 
  validatePattern, 
  calculateCombinedDifficulty,
  formatEta
} from '../core';
import type { 
  VanityPattern, 
  GeneratedKeypair, 
  PatternPosition, 
  EngineStats 
} from '../core/types';
import type { IVanityEngine, EngineMode, HardwareCapabilities } from '../engine/types';

function formatNumber(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '0';
  return n.toLocaleString();
}

interface VanitySearchProps {
  engine: IVanityEngine;
  capabilities: HardwareCapabilities | null;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
}

const PRESET_PATTERNS: { label: string; text: string; position: PatternPosition; caseSensitive: boolean }[] = [
  { label: 'SOL...', text: 'SOL', position: 'prefix', caseSensitive: false },
  { label: '...PUMP', text: 'PUMP', position: 'suffix', caseSensitive: false },
  { label: 'DEGEN...', text: 'DEGEN', position: 'prefix', caseSensitive: false },
  { label: '...MOON', text: 'MOON', position: 'suffix', caseSensitive: false },
  { label: '1111...', text: '1111', position: 'prefix', caseSensitive: true },
  { label: '...777', text: '777', position: 'suffix', caseSensitive: true },
];

export const VanitySearch: React.FC<VanitySearchProps> = ({
  engine,
  capabilities,
  isRunning,
  setIsRunning,
}) => {
  // Patterns state
  const [patterns, setPatterns] = useState<VanityPattern[]>([
    { id: '1', text: 'SOL', position: 'prefix', caseSensitive: false, enabled: true },
  ]);

  // Hardware and config state
  const [engineMode, setEngineMode] = useState<EngineMode>('auto');
  const [threadCount, setThreadCount] = useState<number>(() => {
    return typeof navigator !== 'undefined' && navigator.hardwareConcurrency 
      ? navigator.hardwareConcurrency 
      : 4;
  });

  // Engine telemetry & status
  const [isPaused, setIsPaused] = useState(false);
  const [stats, setStats] = useState<EngineStats>({
    totalAttempts: 0,
    hashRate: 0,
    elapsedMs: 0,
    matchCount: 0,
    activeWorkers: 0,
    deviceType: 'idle',
  });

  // Matched keypairs feed
  const [matches, setMatches] = useState<GeneratedKeypair[]>([]);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Difficulty estimate calculation
  const enabledPatterns = patterns.filter(p => p.enabled && p.text.trim().length > 0);
  const difficultyEstimate = calculateCombinedDifficulty(enabledPatterns);

  // Initialize engine hardware mode
  useEffect(() => {
    if (capabilities?.recommendedMode) {
      setEngineMode(capabilities.recommendedMode === 'webgpu' ? 'auto' : 'cpu');
    }
  }, [capabilities]);

  // Pattern management
  const handleAddPattern = () => {
    const newId = Date.now().toString();
    setPatterns(prev => [
      ...prev,
      { id: newId, text: '', position: 'prefix', caseSensitive: false, enabled: true },
    ]);
  };

  const handleRemovePattern = (id: string) => {
    if (patterns.length === 1) return;
    setPatterns(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdatePattern = (id: string, updates: Partial<VanityPattern>) => {
    setPatterns(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const handleApplyPreset = (preset: typeof PRESET_PATTERNS[0]) => {
    const newId = Date.now().toString();
    setPatterns(prev => [
      ...prev,
      { id: newId, text: preset.text, position: preset.position, caseSensitive: preset.caseSensitive, enabled: true },
    ]);
  };

  // Start / Pause / Stop controls
  const handleStart = async () => {
    if (enabledPatterns.length === 0) return;

    // Check validity
    for (const pat of enabledPatterns) {
      const validation = validatePattern(pat);
      if (!validation.valid) {
        alert(`Invalid pattern "${pat.text}": ${validation.error}`);
        return;
      }
    }

    try {
      setIsRunning(true);
      setIsPaused(false);
      await engine.setMode(engineMode);
      engine.setCpuThreads(threadCount);

      await engine.start(
        enabledPatterns,
        (match) => {
          // Match callback
          setMatches(prev => [match, ...prev]);
          // Fire celebration confetti!
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#9945FF', '#14F195', '#00C2FF'],
          });
        },
        (progressStats) => {
          setStats(progressStats);
        }
      );
    } catch (err) {
      console.error('Failed to start vanity engine:', err);
      setIsRunning(false);
      alert('Engine error: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      engine.resume();
      setIsPaused(false);
    } else {
      engine.pause();
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    engine.stop();
    setIsRunning(false);
    setIsPaused(false);
    setStats(prev => ({ ...prev, hashRate: 0, deviceType: 'idle' }));
  };

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Toggle secret visibility
  const toggleSecret = (pubkey: string) => {
    setRevealedSecrets(prev => ({
      ...prev,
      [pubkey]: !prev[pubkey],
    }));
  };

  // Download keypair JSON
  const handleDownloadSingle = (kp: GeneratedKeypair) => {
    const blob = new Blob([kp.secretKeyJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solana-keypair-${kp.publicKey.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export all matched keys
  const handleExportAllJson = () => {
    if (matches.length === 0) return;
    const exportData = matches.map(m => ({
      publicKey: m.publicKey,
      secretKeyJson: JSON.parse(m.secretKeyJson),
      secretKeyBase58: m.secretKeyBase58,
      matchedPattern: m.matchedPattern,
      matchedPosition: m.matchedPosition,
      createdAt: new Date(m.createdAt).toISOString(),
    }));
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sol-vanity-matches-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (matches.length === 0) return;
    const headers = ['Public Key', 'Matched Pattern', 'Position', 'Base58 Secret Key', 'Created At'];
    const rows = matches.map(m => [
      `"${m.publicKey}"`,
      `"${m.matchedPattern || ''}"`,
      `"${m.matchedPosition || ''}"`,
      `"${m.secretKeyBase58}"`,
      `"${new Date(m.createdAt).toISOString()}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sol-vanity-matches-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Format elapsed time
  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}s`;
  };

  // Difficulty badge colors
  const getDifficultyColor = (tier: string) => {
    switch (tier) {
      case 'Instant': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      case 'Easy': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'Medium': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'Hard': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      case 'Extreme': return 'text-red-400 bg-red-500/10 border-red-500/30';
      default: return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
    }
  };

  // Highlight matched prefix or suffix in pubkey
  const renderHighlightedPubkey = (pubkey: string, matchedPattern?: string, position?: PatternPosition) => {
    if (!matchedPattern) return <span>{pubkey}</span>;

    const patLen = matchedPattern.length;
    if (position === 'prefix' || pubkey.toLowerCase().startsWith(matchedPattern.toLowerCase())) {
      const matchPart = pubkey.slice(0, patLen);
      const rest = pubkey.slice(patLen);
      return (
        <span>
          <span className="text-[#14F195] font-black bg-[#14F195]/20 px-1 py-0.5 rounded shadow-[0_0_10px_rgba(20,241,149,0.4)]">
            {matchPart}
          </span>
          <span className="text-gray-300">{rest}</span>
        </span>
      );
    } else if (position === 'suffix' || pubkey.toLowerCase().endsWith(matchedPattern.toLowerCase())) {
      const mainPart = pubkey.slice(0, pubkey.length - patLen);
      const matchPart = pubkey.slice(pubkey.length - patLen);
      return (
        <span>
          <span className="text-gray-300">{mainPart}</span>
          <span className="text-[#14F195] font-black bg-[#14F195]/20 px-1 py-0.5 rounded shadow-[0_0_10px_rgba(20,241,149,0.4)]">
            {matchPart}
          </span>
        </span>
      );
    } else {
      // Anywhere
      const idx = pubkey.toLowerCase().indexOf(matchedPattern.toLowerCase());
      if (idx !== -1) {
        return (
          <span>
            <span className="text-gray-300">{pubkey.slice(0, idx)}</span>
            <span className="text-[#14F195] font-black bg-[#14F195]/20 px-1 py-0.5 rounded shadow-[0_0_10px_rgba(20,241,149,0.4)]">
              {pubkey.slice(idx, idx + patLen)}
            </span>
            <span className="text-gray-300">{pubkey.slice(idx + patLen)}</span>
          </span>
        );
      }
    }

    return <span>{pubkey}</span>;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Banner / Engine Header */}
      <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-gradient-to-br from-[#9945FF]/15 via-[#00C2FF]/10 to-[#14F195]/15 blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-xl bg-gradient-to-br from-[#9945FF]/20 to-[#14F195]/20 border border-[#9945FF]/30 text-[#00C2FF]">
                <Cpu className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight">
                High-Speed Multi-Pattern Vanity Engine
              </h2>
            </div>
            <p className="text-sm text-gray-400 mt-1 max-w-2xl">
              Mine custom vanity addresses with WebGPU compute shaders and parallel Web Workers. Search for single or multiple patterns simultaneously.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-col items-start md:items-end gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Popular Presets:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_PATTERNS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handleApplyPreset(preset)}
                  className="px-2.5 py-1 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-[11px] font-mono text-gray-300 hover:text-white transition-all cursor-pointer"
                >
                  +{preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Pattern Configuration & Difficulty (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Pattern Inputs Card */}
          <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#9945FF]" />
                Target Search Patterns
              </label>

              <button
                onClick={handleAddPattern}
                disabled={isRunning}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161b29] hover:bg-[#20283d] border border-[#2e3752] text-xs font-semibold text-[#00C2FF] hover:text-white transition-all cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Pattern
              </button>
            </div>

            {/* Pattern Rows */}
            <div className="space-y-3">
              {patterns.map((pat) => {
                const validation = validatePattern(pat);
                return (
                  <div
                    key={pat.id}
                    className="p-3 rounded-xl bg-[#0a0c13] border border-[#1b2132] space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      {/* Position Select */}
                      <select
                        value={pat.position}
                        disabled={isRunning}
                        onChange={(e) =>
                          handleUpdatePattern(pat.id, {
                            position: e.target.value as PatternPosition,
                          })
                        }
                        className="bg-[#121622] border border-[#1e2538] text-xs font-semibold text-gray-200 rounded-lg px-2.5 py-2 outline-none cursor-pointer focus:border-[#9945FF]"
                      >
                        <option value="prefix">Starts with (Prefix)</option>
                        <option value="suffix">Ends with (Suffix)</option>
                        <option value="anywhere">Contains (Anywhere)</option>
                      </select>

                      {/* Pattern Input */}
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={pat.text}
                          disabled={isRunning}
                          placeholder="e.g. SOL, PUMP, GOD"
                          onChange={(e) =>
                            handleUpdatePattern(pat.id, { text: e.target.value })
                          }
                          className={`w-full bg-[#121622] border rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-gray-500 outline-none transition-colors ${
                            !validation.valid && pat.text.length > 0
                              ? 'border-red-500 focus:border-red-400'
                              : 'border-[#1e2538] focus:border-[#14F195]'
                          }`}
                        />
                      </div>

                      {/* Case Sensitive Toggle */}
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() =>
                          handleUpdatePattern(pat.id, {
                            caseSensitive: !pat.caseSensitive,
                          })
                        }
                        className={`px-3 py-2 rounded-lg border text-xs font-mono font-medium transition-colors cursor-pointer shrink-0 ${
                          pat.caseSensitive
                            ? 'bg-[#1b2438] border-[#00C2FF]/60 text-[#00C2FF]'
                            : 'bg-[#121622] border-[#1e2538] text-gray-400 hover:text-gray-200'
                        }`}
                        title="Toggle Case Sensitivity"
                      >
                        {pat.caseSensitive ? 'Aa Match' : 'aa Ignore'}
                      </button>

                      {/* Remove Button */}
                      {patterns.length > 1 && (
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => handleRemovePattern(pat.id)}
                          className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          title="Remove pattern"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Inline Validation Warnings */}
                    {!validation.valid && pat.text.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-red-400 pl-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{validation.error}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Difficulty & Probability Estimator Card */}
          <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-[#00C2FF]" />
                Difficulty & Probability Estimation
              </label>

              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border ${getDifficultyColor(
                  difficultyEstimate.overallDifficultyTier
                )}`}
              >
                {difficultyEstimate.overallDifficultyTier} Tier
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#0a0c13] border border-[#1b2132] p-3.5 rounded-xl">
                <div className="text-[11px] text-gray-400 mb-1 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  Odds
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-white">
                  1 in {formatNumber(Math.round(difficultyEstimate.totalExpectedAttempts))}
                </div>
              </div>

              <div className="bg-[#0a0c13] border border-[#1b2132] p-3.5 rounded-xl">
                <div className="text-[11px] text-gray-400 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#00C2FF]" />
                  Est. Time (Live Rate)
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-[#00C2FF]">
                  {formatEta(
                    difficultyEstimate.getEstimatedSecondsAtRate(
                      stats.hashRate > 0 ? stats.hashRate : 50000
                    )
                  )}
                </div>
              </div>

              <div className="bg-[#0a0c13] border border-[#1b2132] p-3.5 rounded-xl">
                <div className="text-[11px] text-gray-400 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#14F195]" />
                  Patterns Active
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-[#14F195]">
                  {enabledPatterns.length} target{enabledPatterns.length !== 1 ? 's' : ''}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Engine Accelerator & Performance Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#14F195]" />
                Hardware Acceleration
              </label>

              {capabilities?.webgpuSupported ? (
                <span className="flex items-center gap-1 text-[11px] font-mono text-[#14F195]">
                  <Zap className="w-3 h-3" /> WebGPU Supported
                </span>
              ) : (
                <span className="text-[11px] font-mono text-gray-400">
                  CPU Workers Only
                </span>
              )}
            </div>

            {/* Acceleration Mode Toggle */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#0a0c13] p-1 rounded-xl border border-[#1b2132]">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setEngineMode('auto')}
                className={`py-2 px-1 text-center rounded-lg text-xs font-semibold transition-all ${
                  engineMode === 'auto'
                    ? 'bg-[#1b2336] text-white border border-[#2e3854] shadow-sm'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Auto (Best)
              </button>
              <button
                type="button"
                disabled={isRunning || !capabilities?.webgpuSupported}
                onClick={() => setEngineMode('webgpu')}
                className={`py-2 px-1 text-center rounded-lg text-xs font-semibold transition-all ${
                  engineMode === 'webgpu'
                    ? 'bg-[#1b2336] text-[#14F195] border border-[#14F195]/40 shadow-sm'
                    : 'text-gray-400 hover:text-gray-200 disabled:opacity-30'
                }`}
                title={!capabilities?.webgpuSupported ? 'WebGPU not detected' : ''}
              >
                WebGPU
              </button>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setEngineMode('cpu')}
                className={`py-2 px-1 text-center rounded-lg text-xs font-semibold transition-all ${
                  engineMode === 'cpu'
                    ? 'bg-[#1b2336] text-[#00C2FF] border border-[#00C2FF]/40 shadow-sm'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                CPU Pool
              </button>
            </div>

            {/* CPU Thread Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Worker Threads:</span>
                <span className="font-mono font-bold text-white">
                  {threadCount} cores
                </span>
              </div>
              <input
                type="range"
                min="1"
                max={Math.max(capabilities?.cpuCores || 8, 16)}
                value={threadCount}
                disabled={isRunning}
                onChange={(e) => setThreadCount(parseInt(e.target.value, 10))}
                className="w-full accent-[#14F195] cursor-pointer"
              />
            </div>

            {/* Start / Pause / Stop Buttons */}
            <div className="space-y-2 pt-2">
              {!isRunning ? (
                <button
                  onClick={handleStart}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:opacity-90 active:scale-[0.99] text-black font-bold text-sm tracking-wide transition-all shadow-[0_0_25px_rgba(20,241,149,0.3)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Vanity Search
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handlePauseResume}
                    className="py-3 rounded-xl bg-[#1b2336] hover:bg-[#25304a] border border-[#2e3a58] text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isPaused ? (
                      <>
                        <Play className="w-4 h-4 text-[#14F195] fill-current" />
                        Resume Search
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4 text-amber-400 fill-current" />
                        Pause Search
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleStop}
                    className="py-3 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-200 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Search
                  </button>
                </div>
              )}
            </div>

            {/* Live Telemetry Display */}
            <div className="p-4 rounded-xl bg-[#090b10] border border-[#1b2234] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isRunning && !isPaused
                        ? 'bg-[#14F195] animate-ping'
                        : isPaused
                        ? 'bg-amber-400'
                        : 'bg-gray-600'
                    }`}
                  />
                  Live Hash Rate
                </span>
                <span className="font-mono font-bold text-sm text-[#14F195]">
                  {formatNumber(stats.hashRate)} keys/s
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Total Attempts</span>
                <span className="font-mono font-bold text-white">
                  {formatNumber(stats.totalAttempts)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Elapsed Time</span>
                <span className="font-mono text-gray-200">
                  {formatTime(stats.elapsedMs)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Active Engine</span>
                <span className="font-mono text-[11px] text-[#00C2FF] uppercase font-semibold">
                  {stats.deviceType}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Matched Keypairs Feed / Table Section */}
      <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1c2233]">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#14F195]/10 border border-[#14F195]/20 text-[#14F195]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Matched Vanity Keypairs
                <span className="px-2 py-0.5 rounded-full bg-[#1b2234] border border-[#2e3752] text-xs font-mono text-[#14F195]">
                  {matches.length}
                </span>
              </h3>
              <p className="text-xs text-gray-400">
                Found keypairs with instant one-click export and solana-keygen compatibility.
              </p>
            </div>
          </div>

          {/* Export Actions */}
          {matches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleExportAllJson}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs font-medium text-gray-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#00C2FF]" />
                Export JSON
              </button>
              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs font-medium text-gray-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#14F195]" />
                Export CSV
              </button>
              <button
                onClick={() => setMatches([])}
                className="px-3 py-1.5 rounded-lg bg-red-950/20 hover:bg-red-950/40 border border-red-500/30 text-xs font-medium text-red-400 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Results List */}
        {matches.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-xs font-mono space-y-2">
            <Search className="w-8 h-8 text-gray-600 mx-auto" />
            <p>No vanity matches found yet.</p>
            <p className="text-gray-600">
              Configure your desired patterns above and click "Start Vanity Search" to begin mining.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((kp) => {
              const isRevealed = revealedSecrets[kp.publicKey] || false;
              return (
                <div
                  key={kp.publicKey}
                  className="p-4 rounded-xl bg-[#0a0c13] border border-[#1b2132] hover:border-[#2e3854] transition-all space-y-3"
                >
                  {/* Match Header */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#9945FF]/10 border border-[#9945FF]/30 text-[#9945FF] text-[11px] font-mono font-semibold">
                        Match: {kp.matchedPattern || 'Pattern'} ({kp.matchedPosition || 'prefix'})
                      </span>
                      <span className="text-[11px] text-gray-500 font-mono">
                        {new Date(kp.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <a
                        href={`https://solscan.io/account/${kp.publicKey}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-gray-400 hover:text-[#00C2FF] flex items-center gap-1 transition-colors"
                      >
                        Solscan <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  {/* Public Key Display */}
                  <div className="relative group">
                    <div className="w-full bg-[#11141e] border border-[#1b2234] rounded-lg p-3 pr-24 font-mono text-xs sm:text-sm break-all select-all">
                      {renderHighlightedPubkey(kp.publicKey, kp.matchedPattern, kp.matchedPosition)}
                    </div>
                    <button
                      onClick={() => handleCopy(kp.publicKey, `pub-${kp.publicKey}`)}
                      className="absolute right-2 top-2 px-2.5 py-1 rounded bg-[#171d2b] hover:bg-[#20273a] border border-[#2e3752] text-xs text-gray-300 hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === `pub-${kp.publicKey}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400 text-[11px]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-gray-400" />
                          <span className="text-[11px]">Copy Address</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Secret Key Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 flex-1">
                      <button
                        onClick={() => toggleSecret(kp.publicKey)}
                        className="px-2.5 py-1 rounded bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs text-gray-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="w-3 h-3 text-gray-400" />
                            <span className="text-[11px]">Hide Secret</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3 text-amber-400" />
                            <span className="text-[11px]">Reveal Secret</span>
                          </>
                        )}
                      </button>

                      <div
                        className={`text-xs font-mono text-amber-200/80 truncate max-w-xs sm:max-w-md ${
                          isRevealed ? 'select-all' : 'select-none filter blur-sm'
                        }`}
                      >
                        {isRevealed ? kp.secretKeyBase58 : '••••••••••••••••••••••••••••••••••••••••'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(kp.secretKeyBase58, `sec-${kp.publicKey}`)}
                        className="px-2.5 py-1 rounded bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs text-gray-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === `sec-${kp.publicKey}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400 text-[11px]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-gray-400" />
                            <span className="text-[11px]">Copy Secret</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleDownloadSingle(kp)}
                        className="px-2.5 py-1 rounded bg-[#171d2b] hover:bg-[#20273c] border border-[#2e3752] text-xs text-[#00C2FF] hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                        title="Download solana-keygen compatible JSON array"
                      >
                        <Download className="w-3 h-3" />
                        <span className="text-[11px]">keypair.json</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
