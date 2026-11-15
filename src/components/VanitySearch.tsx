import React, { useState, useEffect } from 'react';
import {
  validatePattern,
  calculateCombinedDifficulty,
  formatEta,
} from '../core';
import type {
  VanityPattern,
  GeneratedKeypair,
  PatternPosition,
  EngineStats,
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
  const [patterns, setPatterns] = useState<VanityPattern[]>([
    { id: '1', text: 'SOL', position: 'prefix', caseSensitive: false, enabled: true },
  ]);

  const [engineMode, setEngineMode] = useState<EngineMode>('auto');
  const [threadCount, setThreadCount] = useState<number>(() => {
    return typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  });

  const [isPaused, setIsPaused] = useState(false);
  const [stats, setStats] = useState<EngineStats>({
    totalAttempts: 0,
    hashRate: 0,
    elapsedMs: 0,
    matchCount: 0,
    activeWorkers: 0,
    deviceType: 'idle',
  });

  const [matches, setMatches] = useState<GeneratedKeypair[]>([]);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const enabledPatterns = patterns.filter((p) => p.enabled && p.text.trim().length > 0);
  const difficultyEstimate = calculateCombinedDifficulty(enabledPatterns);

  useEffect(() => {
    if (capabilities?.recommendedMode) {
      setEngineMode(capabilities.recommendedMode === 'webgpu' ? 'auto' : 'cpu');
    }
  }, [capabilities]);

  const handleAddPattern = () => {
    const newId = Date.now().toString();
    setPatterns((prev) => [
      ...prev,
      { id: newId, text: '', position: 'prefix', caseSensitive: false, enabled: true },
    ]);
  };

  const handleRemovePattern = (id: string) => {
    if (patterns.length === 1) return;
    setPatterns((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdatePattern = (id: string, updates: Partial<VanityPattern>) => {
    setPatterns((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const handleApplyPreset = (preset: typeof PRESET_PATTERNS[0]) => {
    const newId = Date.now().toString();
    setPatterns((prev) => [
      ...prev,
      {
        id: newId,
        text: preset.text,
        position: preset.position,
        caseSensitive: preset.caseSensitive,
        enabled: true,
      },
    ]);
  };

  const handleStart = async () => {
    if (enabledPatterns.length === 0) return;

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
          setMatches((prev) => [match, ...prev]);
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
    setStats((prev) => ({ ...prev, hashRate: 0, deviceType: 'idle' }));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleSecret = (pubkey: string) => {
    setRevealedSecrets((prev) => ({
      ...prev,
      [pubkey]: !prev[pubkey],
    }));
  };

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

  const handleExportAllJson = () => {
    if (matches.length === 0) return;
    const exportData = matches.map((m) => ({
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
    const rows = matches.map((m) => [
      `"${m.publicKey}"`,
      `"${m.matchedPattern || ''}"`,
      `"${m.matchedPosition || ''}"`,
      `"${m.secretKeyBase58}"`,
      `"${new Date(m.createdAt).toISOString()}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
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

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}s`;
  };

  const renderHighlightedPubkey = (pubkey: string, matchedPattern?: string, position?: PatternPosition) => {
    if (!matchedPattern) return <span>{pubkey}</span>;

    const patLen = matchedPattern.length;
    if (position === 'prefix' || pubkey.toLowerCase().startsWith(matchedPattern.toLowerCase())) {
      return (
        <span>
          <span className="bg-black text-white font-bold px-1">
            {pubkey.slice(0, patLen)}
          </span>
          <span className="text-[#222222]">{pubkey.slice(patLen)}</span>
        </span>
      );
    } else if (position === 'suffix' || pubkey.toLowerCase().endsWith(matchedPattern.toLowerCase())) {
      return (
        <span>
          <span className="text-[#222222]">{pubkey.slice(0, pubkey.length - patLen)}</span>
          <span className="bg-black text-white font-bold px-1">
            {pubkey.slice(pubkey.length - patLen)}
          </span>
        </span>
      );
    } else {
      const idx = pubkey.toLowerCase().indexOf(matchedPattern.toLowerCase());
      if (idx !== -1) {
        return (
          <span>
            <span className="text-[#222222]">{pubkey.slice(0, idx)}</span>
            <span className="bg-black text-white font-bold px-1">
              {pubkey.slice(idx, idx + patLen)}
            </span>
            <span className="text-[#222222]">{pubkey.slice(idx + patLen)}</span>
          </span>
        );
      }
    }

    return <span>{pubkey}</span>;
  };

  return (
    <div className="space-y-8">
      {/* Header & Presets */}
      <div className="bg-white border border-black p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
            CUSTOM ADDRESS FINDER
          </p>
          <h3 className="text-[24px] font-bold leading-[1.33] tracking-[-0.24px] text-black">
            Find a custom Solana address
          </h3>
          <p className="text-sm text-[#222222]">
            Search for a wallet address that starts or ends with your chosen letters or numbers.
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
            PRESETS
          </span>
          <div className="flex flex-wrap gap-2">
            {PRESET_PATTERNS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => handleApplyPreset(preset)}
                className="px-3 py-1.5 bg-white border border-black text-black hover:bg-black hover:text-white font-mono text-[12px] transition-colors cursor-pointer"
              >
                +{preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Pattern Configuration & Difficulty */}
        <div className="lg:col-span-7 space-y-6">
          {/* Pattern Inputs Card */}
          <div className="bg-white border border-black p-5 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
                TARGET PATTERNS
              </label>

              <button
                onClick={handleAddPattern}
                disabled={isRunning}
                className="h-10 px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer disabled:opacity-30"
              >
                + ADD PATTERN
              </button>
            </div>

            <div className="space-y-3">
              {patterns.map((pat) => {
                const validation = validatePattern(pat);
                return (
                  <div
                    key={pat.id}
                    className="p-3 bg-[#F7F7F7] border border-[#E5E7EB] space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <select
                        value={pat.position}
                        disabled={isRunning}
                        onChange={(e) =>
                          handleUpdatePattern(pat.id, {
                            position: e.target.value as PatternPosition,
                          })
                        }
                        className="h-10 bg-white border border-black text-[12px] font-bold uppercase tracking-[1.2px] text-black px-3 outline-none cursor-pointer"
                      >
                        <option value="prefix">PREFIX</option>
                        <option value="suffix">SUFFIX</option>
                        <option value="anywhere">CONTAINS</option>
                      </select>

                      <input
                        type="text"
                        value={pat.text}
                        disabled={isRunning}
                        placeholder="e.g. SOL, PUMP"
                        onChange={(e) =>
                          handleUpdatePattern(pat.id, { text: e.target.value })
                        }
                        className={`flex-1 h-10 bg-white border px-3 text-[14px] font-mono text-black placeholder-[#555555]/40 outline-none ${
                          !validation.valid && pat.text.length > 0
                            ? 'border-black bg-[#EDEDED]'
                            : 'border-[#E5E7EB] focus:border-black'
                        }`}
                      />

                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() =>
                          handleUpdatePattern(pat.id, {
                            caseSensitive: !pat.caseSensitive,
                          })
                        }
                        className={`h-10 px-3 border text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0 ${
                          pat.caseSensitive
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-[#E5E7EB] hover:border-black'
                        }`}
                        title="Toggle case sensitivity"
                      >
                        {pat.caseSensitive ? 'EXACT CASE' : 'ANY CASE'}
                      </button>

                      {patterns.length > 1 && (
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => handleRemovePattern(pat.id)}
                          className="h-10 px-3 border border-[#E5E7EB] bg-white text-[#555555] hover:border-black hover:text-black font-mono text-[12px] transition-colors cursor-pointer shrink-0 disabled:opacity-30"
                          title="Remove pattern"
                        >
                          DEL
                        </button>
                      )}
                    </div>

                    {!validation.valid && pat.text.length > 0 && (
                      <div className="bg-black text-white px-3 py-2 font-mono text-[12px]">
                        INVALID: {validation.error}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Difficulty & Probability Estimator */}
          <div className="bg-white border border-black p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
                DIFFICULTY ESTIMATE
              </span>

              <span className="px-3 py-1 border border-black bg-white text-black text-[12px] font-bold uppercase tracking-[1.2px]">
                {difficultyEstimate.overallDifficultyTier}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border border-[#E5E7EB] bg-[#F7F7F7] p-4 space-y-1">
                <div className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
                  ODDS
                </div>
                <div className="font-mono text-[16px] text-black tabular-nums">
                  1 IN {formatNumber(Math.round(difficultyEstimate.totalExpectedAttempts))}
                </div>
              </div>

              <div className="border border-[#E5E7EB] bg-[#F7F7F7] p-4 space-y-1">
                <div className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
                  EST. TIME
                </div>
                <div className="font-mono text-[16px] text-black tabular-nums">
                  {formatEta(
                    difficultyEstimate.getEstimatedSecondsAtRate(
                      stats.hashRate > 0 ? stats.hashRate : 50000
                    )
                  )}
                </div>
              </div>

              <div className="border border-[#E5E7EB] bg-[#F7F7F7] p-4 space-y-1">
                <div className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
                  TARGETS
                </div>
                <div className="font-mono text-[16px] text-black tabular-nums">
                  {enabledPatterns.length}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Hardware Controls & Telemetry */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-black p-5 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
                SPEED SETTINGS
              </span>

              <span className="font-mono text-[12px] text-[#555555]">
                {capabilities?.webgpuSupported ? 'GPU READY' : 'CPU MODE'}
              </span>
            </div>

            <div className="grid grid-cols-3 border border-black">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setEngineMode('auto')}
                className={`h-10 text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer ${
                  engineMode === 'auto'
                    ? 'bg-black text-white'
                    : 'bg-white text-black hover:bg-[#F7F7F7]'
                }`}
              >
                AUTO
              </button>
              <button
                type="button"
                disabled={isRunning || !capabilities?.webgpuSupported}
                onClick={() => setEngineMode('webgpu')}
                className={`h-10 border-l border-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer disabled:opacity-30 ${
                  engineMode === 'webgpu'
                    ? 'bg-black text-white'
                    : 'bg-white text-black hover:bg-[#F7F7F7]'
                }`}
                title={!capabilities?.webgpuSupported ? 'GPU mode not supported on this browser' : 'Experimental GPU mode'}
              >
                GPU
              </button>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setEngineMode('cpu')}
                className={`h-10 border-l border-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer ${
                  engineMode === 'cpu'
                    ? 'bg-black text-white'
                    : 'bg-white text-black hover:bg-[#F7F7F7]'
                }`}
              >
                CPU
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold uppercase tracking-[1.2px] text-[#555555]">
                  CPU SPEED
                </span>
                <span className="font-mono text-black tabular-nums">
                  {threadCount} CORES
                </span>
              </div>
              <input
                type="range"
                min="1"
                max={Math.max(capabilities?.cpuCores || 8, 16)}
                value={threadCount}
                disabled={isRunning}
                onChange={(e) => setThreadCount(parseInt(e.target.value, 10))}
                className="w-full accent-black cursor-pointer"
              />
            </div>

            <div className="pt-1">
              {!isRunning ? (
                <button
                  onClick={handleStart}
                  className="w-full h-12 bg-black text-white border border-black hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                >
                  START SEARCH
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handlePauseResume}
                    className="h-12 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                  >
                    {isPaused ? 'RESUME' : 'PAUSE'}
                  </button>

                  <button
                    onClick={handleStop}
                    className="h-12 border border-black bg-black text-white hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                  >
                    STOP
                  </button>
                </div>
              )}
            </div>

            {/* Live Telemetry */}
            <div className="p-4 bg-[#F7F7F7] border border-[#E5E7EB] space-y-3 font-mono text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#555555] uppercase">SPEED</span>
                <span className="text-black font-bold tabular-nums">
                  {formatNumber(stats.hashRate)} / SEC
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#555555] uppercase">CHECKED</span>
                <span className="text-black tabular-nums">
                  {formatNumber(stats.totalAttempts)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#555555] uppercase">TIME</span>
                <span className="text-[#222222] tabular-nums">
                  {formatTime(stats.elapsedMs)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#555555] uppercase">MODE</span>
                <span className="text-black uppercase">
                  {stats.deviceType === 'webworker-cpu'
                    ? 'CPU'
                    : stats.deviceType === 'webgpu'
                    ? 'GPU'
                    : 'READY'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Matched Keypairs Feed */}
      <div className="bg-white border border-black p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h3 className="text-[18px] font-bold text-black">
                Found wallets
              </h3>
              <span className="px-2 py-0.5 border border-black font-mono text-[12px] text-black tabular-nums">
                {matches.length}
              </span>
            </div>
            <p className="text-sm text-[#555555]">
              Save or download any wallet you want to keep before closing this tab.
            </p>
          </div>

          {matches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleExportAllJson}
                className="h-10 px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
              >
                EXPORT JSON
              </button>
              <button
                onClick={handleExportCsv}
                className="h-10 px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
              >
                EXPORT CSV
              </button>
              <button
                onClick={() => setMatches([])}
                className="h-10 px-4 border border-black bg-black text-white hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
              >
                CLEAR
              </button>
            </div>
          )}
        </div>

        {matches.length === 0 ? (
          <div className="py-12 text-center font-mono text-[12px] text-[#555555] space-y-2">
            <p className="text-black font-bold uppercase tracking-[1.2px]">NO MATCHES YET</p>
            <p>Configure one or more patterns above and press START SEARCH.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((kp) => {
              const isRevealed = revealedSecrets[kp.publicKey] || false;
              return (
                <div
                  key={kp.publicKey}
                  className="p-4 bg-[#F7F7F7] border border-black space-y-3"
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 border border-black bg-white text-black font-mono text-[12px]">
                        {kp.matchedPattern || 'PATTERN'} ({kp.matchedPosition || 'prefix'})
                      </span>
                      <span className="font-mono text-[12px] text-[#555555] tabular-nums">
                        {new Date(kp.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    <a
                      href={`https://solscan.io/account/${kp.publicKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[12px] text-black underline hover:opacity-70"
                    >
                      SOLSCAN
                    </a>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex-1 bg-white border border-[#E5E7EB] p-3 font-mono text-[14px] break-all select-all">
                      {renderHighlightedPubkey(kp.publicKey, kp.matchedPattern, kp.matchedPosition)}
                    </div>
                    <button
                      onClick={() => handleCopy(kp.publicKey, `pub-${kp.publicKey}`)}
                      className="h-10 sm:h-auto px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedKey === `pub-${kp.publicKey}` ? 'COPIED' : 'COPY'}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <button
                        onClick={() => toggleSecret(kp.publicKey)}
                        className="h-8 px-3 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0"
                      >
                        {isRevealed ? 'HIDE' : 'REVEAL'}
                      </button>

                      <div
                        className={`font-mono text-[12px] truncate max-w-xs sm:max-w-md ${
                          isRevealed ? 'select-all text-black' : 'select-none text-[#555555]'
                        }`}
                      >
                        {isRevealed ? kp.secretKeyBase58 : '••••••••••••••••••••••••••••••••••••••••'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(kp.secretKeyBase58, `sec-${kp.publicKey}`)}
                        className="h-8 px-3 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                      >
                        {copiedKey === `sec-${kp.publicKey}` ? 'COPIED' : 'COPY SECRET'}
                      </button>

                      <button
                        onClick={() => handleDownloadSingle(kp)}
                        className="h-8 px-3 border border-black bg-black text-white hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                        title="Download backup file"
                      >
                        SAVE BACKUP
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
