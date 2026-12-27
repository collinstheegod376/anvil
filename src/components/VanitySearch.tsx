import React, { useState, useEffect } from 'react';
import {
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
  ExternalLink,
  Sparkles,
  Cpu,
  Zap,
  SlidersHorizontal,
  FileJson,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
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
  DifficultyTier,
} from '../core/types';
import type { IVanityEngine, EngineMode, HardwareCapabilities } from '../engine/types';
import { VANITY_PRESETS, type PresetDefinition } from './presets';

function formatNumber(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '0';
  return n.toLocaleString();
}

function getTierBadgeStyle(tier: DifficultyTier): { bg: string; label: string } {
  switch (tier) {
    case 'Instant':
      return { bg: 'var(--mint)', label: 'Instant' };
    case 'Easy':
      return { bg: 'var(--acid)', label: 'Easy' };
    case 'Medium':
      return { bg: 'var(--yellow)', label: 'Medium' };
    case 'Hard':
      return { bg: 'var(--orange)', label: 'Hard' };
    case 'Extreme':
      return { bg: 'var(--coral)', label: 'Extreme' };
    case 'Legendary':
      return { bg: 'var(--pink)', label: 'Legendary' };
  }
}

interface VanitySearchProps {
  engine: IVanityEngine;
  capabilities: HardwareCapabilities | null;
  isRunning: boolean;
  setIsRunning: (running: boolean) => void;
  onMatchCountChange?: (count: number) => void;
  patterns: VanityPattern[];
  setPatterns: React.Dispatch<React.SetStateAction<VanityPattern[]>>;
}

export const VanitySearch: React.FC<VanitySearchProps> = ({
  engine,
  capabilities,
  isRunning,
  setIsRunning,
  onMatchCountChange,
  patterns,
  setPatterns,
}) => {
  const [selectedMode, setSelectedMode] = useState<EngineMode | null>(null);
  const engineMode: EngineMode =
    selectedMode ?? (capabilities?.recommendedMode === 'webgpu' ? 'auto' : 'cpu');

  const [threadCount, setThreadCount] = useState<number>(() => {
    return typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  });

  const [isPaused, setIsPaused] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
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
  const maxThreads = Math.max(capabilities?.cpuCores || 8, 16);
  const threadPercent = ((threadCount - 1) / Math.max(maxThreads - 1, 1)) * 100;

  useEffect(() => {
    onMatchCountChange?.(matches.length);
  }, [matches.length, onMatchCountChange]);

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
    setErrorBanner(null);
    setPatterns((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const handleApplyPreset = (preset: PresetDefinition) => {
    if (isRunning) return;
    const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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
    if (enabledPatterns.length === 0) {
      setErrorBanner('Add at least one non-empty pattern before starting a search.');
      return;
    }

    for (const pat of enabledPatterns) {
      const validation = validatePattern(pat);
      if (!validation.valid) {
        setErrorBanner(`Invalid pattern "${pat.text}": ${validation.error}`);
        return;
      }
    }

    setErrorBanner(null);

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
      setErrorBanner('Engine error: ' + (err instanceof Error ? err.message : String(err)));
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
    setTimeout(() => {
      setCopiedKey((curr) => (curr === id ? null : curr));
    }, 1800);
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
    a.download = `anvil-keypair-${kp.publicKey.slice(0, 8)}.json`;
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
    a.download = `anvil-matches-${Date.now()}.json`;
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
    a.download = `anvil-matches-${Date.now()}.csv`;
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

  const renderHighlightedPubkey = (
    pubkey: string,
    matchedPattern?: string,
    position?: PatternPosition
  ) => {
    if (!matchedPattern) return <span>{pubkey}</span>;

    const patLen = matchedPattern.length;
    if (position === 'prefix' || pubkey.toLowerCase().startsWith(matchedPattern.toLowerCase())) {
      return (
        <span>
          <span className="bg-[var(--yellow)] text-[#111111] font-extrabold px-1 rounded-[4px]">
            {pubkey.slice(0, patLen)}
          </span>
          <span>{pubkey.slice(patLen)}</span>
        </span>
      );
    } else if (
      position === 'suffix' ||
      pubkey.toLowerCase().endsWith(matchedPattern.toLowerCase())
    ) {
      return (
        <span>
          <span>{pubkey.slice(0, pubkey.length - patLen)}</span>
          <span className="bg-[var(--yellow)] text-[#111111] font-extrabold px-1 rounded-[4px]">
            {pubkey.slice(pubkey.length - patLen)}
          </span>
        </span>
      );
    } else {
      const idx = pubkey.toLowerCase().indexOf(matchedPattern.toLowerCase());
      if (idx !== -1) {
        return (
          <span>
            <span>{pubkey.slice(0, idx)}</span>
            <span className="bg-[var(--yellow)] text-[#111111] font-extrabold px-1 rounded-[4px]">
              {pubkey.slice(idx, idx + patLen)}
            </span>
            <span>{pubkey.slice(idx + patLen)}</span>
          </span>
        );
      }
    }

    return <span>{pubkey}</span>;
  };

  const tierStyle = getTierBadgeStyle(difficultyEstimate.overallDifficultyTier);

  return (
    <div className="space-y-5" data-cat="vanity">
      {/* Live Engine Banner Card (Jellykit yellow pastel accent card) */}
      <section className="card-accent p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#111111]/75">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isRunning
                  ? isPaused
                    ? 'Search Paused'
                    : 'Mining Live'
                  : 'Vanity Engine Ready'}
              </span>
              <span className="rounded-full bg-[#fffdf8] border border-[#11111129] px-2 py-0.5 font-mono text-[10.5px] text-[#111111]">
                {stats.deviceType === 'webgpu'
                  ? 'WebGPU'
                  : stats.deviceType === 'webworker-cpu'
                  ? `CPU · ${threadCount} threads`
                  : capabilities?.webgpuSupported
                  ? 'GPU + CPU ready'
                  : `CPU · ${threadCount} threads`}
              </span>
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-mono text-[24px] sm:text-[30px] font-black tracking-[-0.03em] text-[#111111] tabular-nums leading-none">
                {formatNumber(stats.hashRate)}
              </span>
              <span className="text-[13px] font-bold text-[#111111]/75">keys / sec</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStart}
                className="btn btn-lg bg-[#111111] text-[#fdfcf9] border-[#111111] shadow-[3px_3px_0_#ffffff80] hover:shadow-[4px_4px_0_#ffffffb0]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start search</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handlePauseResume}
                  className="btn btn-lg bg-[#fffdf8] text-[#111111] border-[#11111138]"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="btn btn-lg bg-[#111111] text-[#fdfcf9] border-[#111111]"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-[var(--r)] bg-[#fffdf8]/85 border border-[#11111124] px-3.5 py-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#111111]/60">
              Checked
            </div>
            <div className="font-mono text-[15px] font-extrabold text-[#111111] tabular-nums mt-0.5">
              {formatNumber(stats.totalAttempts)}
            </div>
          </div>

          <div className="rounded-[var(--r)] bg-[#fffdf8]/85 border border-[#11111124] px-3.5 py-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#111111]/60">
              Elapsed
            </div>
            <div className="font-mono text-[15px] font-extrabold text-[#111111] tabular-nums mt-0.5">
              {formatTime(stats.elapsedMs)}
            </div>
          </div>

          <div className="rounded-[var(--r)] bg-[#fffdf8]/85 border border-[#11111124] px-3.5 py-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#111111]/60">
              Matches
            </div>
            <div className="font-mono text-[15px] font-extrabold text-[#111111] tabular-nums mt-0.5">
              {matches.length}
            </div>
          </div>
        </div>
      </section>

      {errorBanner && (
        <div className="card-flat p-3.5 border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center gap-2.5 text-[13px] font-semibold anim-pop">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Target Patterns + Difficulty */}
        <div className="lg:col-span-7 space-y-5">
          {/* Target Patterns Card */}
          <section className="card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                  Target patterns
                </h2>
                <p className="text-[12.5px] text-[var(--ink-3)]">
                  Search multiple Base58 prefixes, suffixes, or substrings at once.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddPattern}
                disabled={isRunning}
                className="btn btn-secondary btn-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add pattern</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {patterns.map((pat) => {
                const validation = validatePattern(pat);
                const hasError = !validation.valid && pat.text.length > 0;
                return (
                  <div
                    key={pat.id}
                    className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-3 space-y-2"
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
                        className="field h-9 px-2.5 text-[12.5px] font-bold text-[var(--ink)] cursor-pointer disabled:opacity-50"
                        aria-label="Match position"
                      >
                        <option value="prefix">Starts with</option>
                        <option value="suffix">Ends with</option>
                        <option value="anywhere">Contains</option>
                      </select>

                      <input
                        type="text"
                        value={pat.text}
                        disabled={isRunning}
                        placeholder="e.g. SOL, PUMP"
                        aria-invalid={hasError || undefined}
                        onChange={(e) =>
                          handleUpdatePattern(pat.id, { text: e.target.value })
                        }
                        className="field flex-1 h-9 px-3 font-mono text-[13.5px] font-semibold placeholder:text-[var(--ink-4)] disabled:opacity-50"
                      />

                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() =>
                          handleUpdatePattern(pat.id, {
                            caseSensitive: !pat.caseSensitive,
                          })
                        }
                        className={`chip h-9 px-3 justify-center shrink-0 ${
                          pat.caseSensitive ? 'chip-on' : ''
                        }`}
                        title="Toggle exact case matching"
                      >
                        {pat.caseSensitive ? 'Exact case' : 'Any case'}
                      </button>

                      {patterns.length > 1 && (
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => handleRemovePattern(pat.id)}
                          className="btn btn-secondary w-9 h-9 p-0 shrink-0 text-[var(--ink-3)] hover:text-[var(--danger)]"
                          title="Remove pattern"
                          aria-label="Remove pattern"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {hasError && (
                      <div className="rounded-[var(--r-sm)] bg-[var(--danger-soft)] border border-[var(--danger)]/40 px-2.5 py-1.5 font-mono text-[11.5px] font-semibold text-[var(--danger)]">
                        {validation.error}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Inline Quick Presets */}
            <div className="pt-2 border-t border-[var(--edge)] flex items-center gap-2 flex-wrap">
              <span className="text-[11.5px] font-bold text-[var(--ink-3)] mr-1">
                Presets:
              </span>
              {VANITY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleApplyPreset(preset)}
                  className="chip font-mono text-[11.5px] min-h-[26px] px-2.5 disabled:opacity-40"
                >
                  +{preset.label}
                </button>
              ))}
            </div>
          </section>

          {/* Difficulty Estimator Card */}
          <section className="card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] font-extrabold text-[var(--ink)]">
                Difficulty estimate
              </span>
              <span
                className="inline-flex items-center rounded-full border border-[var(--edge)] px-2.5 py-0.5 text-[11.5px] font-bold text-[#111111]"
                style={{ backgroundColor: tierStyle.bg }}
              >
                {tierStyle.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-3.5 space-y-0.5">
                <div className="label">Odds</div>
                <div className="font-mono text-[14px] font-extrabold text-[var(--ink)] tabular-nums">
                  1 in {formatNumber(Math.round(difficultyEstimate.totalExpectedAttempts))}
                </div>
              </div>

              <div className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-3.5 space-y-0.5">
                <div className="label">Estimated ETA</div>
                <div className="font-mono text-[14px] font-extrabold text-[var(--ink)] tabular-nums">
                  {formatEta(
                    difficultyEstimate.getEstimatedSecondsAtRate(
                      stats.hashRate > 0 ? stats.hashRate : 50000
                    )
                  )}
                </div>
              </div>

              <div className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-3.5 space-y-0.5">
                <div className="label">Active targets</div>
                <div className="font-mono text-[14px] font-extrabold text-[var(--ink)] tabular-nums">
                  {enabledPatterns.length}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Compute Engine Controls */}
        <div className="lg:col-span-5">
          <section className="card p-5 space-y-5 h-full flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[var(--ink-3)]" />
                  <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                    Compute settings
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--edge)] bg-[var(--paper-2)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink-2)]">
                  {capabilities?.webgpuSupported ? (
                    <>
                      <Zap className="w-3 h-3" />
                      <span>WebGPU</span>
                    </>
                  ) : (
                    <>
                      <Cpu className="w-3 h-3" />
                      <span>CPU Pool</span>
                    </>
                  )}
                </span>
              </div>

              {/* Engine Mode Segmented Selector */}
              <div className="space-y-2">
                <div className="label">Compute backend</div>
                <div className="segmented">
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => setSelectedMode('auto')}
                    className={`segmented-item h-8 text-[12px] ${
                      engineMode === 'auto' ? 'segmented-item-active' : ''
                    }`}
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    disabled={isRunning || !capabilities?.webgpuSupported}
                    onClick={() => setSelectedMode('webgpu')}
                    className={`segmented-item h-8 text-[12px] ${
                      engineMode === 'webgpu' ? 'segmented-item-active' : ''
                    }`}
                    title={
                      !capabilities?.webgpuSupported
                        ? 'WebGPU is not available in this browser'
                        : 'Use WebGPU compute shaders'
                    }
                  >
                    GPU
                  </button>
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => setSelectedMode('cpu')}
                    className={`segmented-item h-8 text-[12px] ${
                      engineMode === 'cpu' ? 'segmented-item-active' : ''
                    }`}
                  >
                    CPU
                  </button>
                </div>
              </div>

              {/* Jellykit-styled CPU Threads Range Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-[var(--ink-2)]">Worker threads</span>
                  <span className="font-mono font-extrabold text-[var(--ink)] tabular-nums">
                    {threadCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={maxThreads}
                  value={threadCount}
                  disabled={isRunning}
                  onChange={(e) => setThreadCount(parseInt(e.target.value, 10))}
                  className="range"
                  style={{ ['--to' as string]: `${threadPercent}%` }}
                  aria-label="CPU worker threads"
                />
                <div className="flex justify-between font-mono text-[11px] text-[var(--ink-4)]">
                  <span>1 thread</span>
                  <span>{maxThreads} max</span>
                </div>
              </div>
            </div>

            {/* Subtle explanatory box */}
            <div className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-3.5 space-y-1">
              <div className="text-[12px] font-bold text-[var(--ink)]">Performance tip</div>
              <p className="text-[12px] text-[var(--ink-3)] leading-relaxed">
                3–4 character case-insensitive patterns usually match in seconds. Use fewer threads
                if you want to keep other browser tabs responsive during longer hunts.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Found Wallets Feed */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--edge)]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                Found wallets
              </h2>
              <span className="px-2 py-0.5 rounded-full border border-[var(--edge)] bg-[var(--yellow)] font-mono text-[11.5px] font-extrabold text-[#111111] tabular-nums">
                {matches.length}
              </span>
            </div>
            <p className="text-[12.5px] text-[var(--ink-3)]">
              Download or copy any match you want to keep before closing this tab.
            </p>
          </div>

          {matches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleExportAllJson}
                className="btn btn-secondary btn-sm"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="btn btn-secondary btn-sm"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setMatches([])}
                className="btn btn-danger btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {matches.length === 0 ? (
          <div className="rounded-[var(--r)] border border-dashed border-[var(--edge-strong)] bg-[var(--paper)] stripes py-10 px-4 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface)] shadow-[var(--sh)] grid place-items-center -rotate-6">
              <Sparkles className="w-5 h-5 text-[var(--ink)]" />
            </div>
            <div className="space-y-1">
              <p className="text-[14px] font-extrabold text-[var(--ink)]">No matches yet</p>
              <p className="text-[12.5px] text-[var(--ink-3)]">
                Configure your target patterns above and hit{' '}
                <strong className="text-[var(--ink)]">Start search</strong>.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((kp) => {
              const isRevealed = revealedSecrets[kp.publicKey] || false;
              return (
                <div
                  key={kp.publicKey}
                  className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] p-4 space-y-3 anim-pop"
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-[var(--edge)] bg-[var(--yellow)] px-2.5 py-0.5 font-mono text-[11.5px] font-bold text-[#111111]">
                        {kp.matchedPattern || 'PATTERN'} · {kp.matchedPosition || 'prefix'}
                      </span>
                      <span className="font-mono text-[11.5px] text-[var(--ink-3)] tabular-nums">
                        {new Date(kp.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    <a
                      href={`https://solscan.io/account/${kp.publicKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[var(--ink-2)] underline decoration-[var(--edge-strong)] underline-offset-2 hover:text-[var(--ink)]"
                    >
                      <span>Solscan</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex-1 rounded-[var(--r-sm)] border border-[var(--edge)] bg-[var(--surface)] px-3.5 py-2.5 font-mono text-[13.5px] text-[var(--ink)] break-all select-all">
                      {renderHighlightedPubkey(
                        kp.publicKey,
                        kp.matchedPattern,
                        kp.matchedPosition
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(kp.publicKey, `pub-${kp.publicKey}`)}
                      className="btn btn-secondary sm:h-auto shrink-0"
                    >
                      {copiedKey === `pub-${kp.publicKey}` ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSecret(kp.publicKey)}
                        className="btn btn-secondary btn-sm shrink-0"
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Reveal</span>
                          </>
                        )}
                      </button>

                      <div
                        className={`font-mono text-[12px] truncate max-w-xs sm:max-w-md ${
                          isRevealed
                            ? 'select-all text-[var(--ink)]'
                            : 'select-none text-[var(--ink-4)]'
                        }`}
                      >
                        {isRevealed
                          ? kp.secretKeyBase58
                          : '••••••••••••••••••••••••••••••••••••••••'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(kp.secretKeyBase58, `sec-${kp.publicKey}`)}
                        className="btn btn-secondary btn-sm"
                      >
                        {copiedKey === `sec-${kp.publicKey}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy secret</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(kp)}
                        className="btn btn-primary btn-sm"
                        title="Download keypair.json"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save .json</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
