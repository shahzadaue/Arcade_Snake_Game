import React, { useState, useMemo } from 'react';
import { StatusChartPoint, PastRunSummary, SessionStats } from '../types/game';
import { Activity, BarChart3, Flame, Ruler, Star, Trash2, TrendingUp } from 'lucide-react';

interface GameStatusChartProps {
  chartPoints: StatusChartPoint[];
  runHistory: PastRunSummary[];
  highScore: number;
  sessionStats: SessionStats;
  currentCombo: number;
  onClearHistory: () => void;
  embedded?: boolean;
}

export const GameStatusChart: React.FC<GameStatusChartProps> = ({
  chartPoints,
  runHistory,
  highScore,
  sessionStats,
  currentCombo,
  onClearHistory,
  embedded = false,
}) => {
  const [activeTab, setActiveTab] = useState<'LIVE' | 'HISTORY'>('LIVE');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 165;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 24;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  // Build SVG paths for live session curve
  const liveChart = useMemo(() => {
    const pts = chartPoints.length > 0 ? chartPoints : [{ step: 0, timeSec: 0, score: 0, length: 3, combo: 1, level: 1 }];
    const maxScore = Math.max(50, ...pts.map((p) => p.score));
    const maxCombo = Math.max(4, ...pts.map((p) => p.combo));
    const maxTime = Math.max(5, pts[pts.length - 1].timeSec);

    const coords = pts.map((p, idx) => {
      const xRatio = pts.length === 1 ? 0 : idx / (pts.length - 1);
      const x = padLeft + xRatio * innerW;
      const yScore = padTop + innerH - (p.score / maxScore) * innerH;
      const yCombo = padTop + innerH - ((p.combo - 1) / (maxCombo - 1)) * (innerH * 0.75);
      return { ...p, x, yScore, yCombo };
    });

    const scorePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yScore.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${scorePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    const comboPath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yCombo.toFixed(1)}`)
      .join(' ');

    return { coords, scorePath, areaPath, comboPath, maxScore, maxTime };
  }, [chartPoints, innerH, innerW]);

  // History summary stats
  const historyStats = useMemo(() => {
    if (runHistory.length === 0) {
      return { avgScore: 0, bestCombo: 1, bestLength: 3, totalSpecials: 0 };
    }
    const totalScore = runHistory.reduce((acc, r) => acc + r.score, 0);
    const bestCombo = Math.max(1, ...runHistory.map((r) => r.maxCombo));
    const bestLength = Math.max(3, ...runHistory.map((r) => r.length));
    const totalSpecials = runHistory.reduce((acc, r) => acc + r.specialFoods, 0);
    return {
      avgScore: Math.round(totalScore / runHistory.length),
      bestCombo,
      bestLength,
      totalSpecials,
    };
  }, [runHistory]);

  const orderedHistory = useMemo(() => [...runHistory].reverse(), [runHistory]);

  const inspectedPoint =
    hoveredIdx !== null && liveChart.coords[hoveredIdx]
      ? liveChart.coords[hoveredIdx]
      : liveChart.coords[liveChart.coords.length - 1];

  return (
    <section
      className={
        embedded
          ? 'w-full select-none'
          : 'w-full max-w-[620px] mx-auto p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 shadow-lg select-none'
      }
    >
      {/* Header + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Activity size={17} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 tracking-wide flex items-center gap-2">
              Game Status Chart
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 tabular-nums">
                {activeTab === 'LIVE' ? `${chartPoints.length} pts` : `${runHistory.length} runs`}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              {activeTab === 'LIVE'
                ? 'Score growth, combo streaks & milestone telemetry'
                : 'Recent runs compared against your high score'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab('LIVE');
              setHoveredIdx(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeTab === 'LIVE'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp size={12} />
            <span>Session Curve</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('HISTORY');
              setHoveredIdx(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 size={12} />
            <span>Run History</span>
          </button>
        </div>
      </div>

      {/* Live Telemetry KPIs */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2 text-center">
          <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
            <Ruler size={10} className="text-emerald-400" /> Length
          </div>
          <div className="text-sm font-black text-emerald-300 tabular-nums mt-0.5">
            {sessionStats.snakeLength}
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2 text-center">
          <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
            <Flame size={10} className="text-amber-400" /> Best Combo
          </div>
          <div className="text-sm font-black text-amber-300 tabular-nums mt-0.5">
            x{Math.max(1, sessionStats.maxCombo, currentCombo)}
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2 text-center">
          <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
            <Star size={10} className="text-cyan-400" /> Specials
          </div>
          <div className="text-sm font-black text-cyan-300 tabular-nums mt-0.5">
            {sessionStats.specialFoodsEaten}
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2 text-center">
          <div className="text-[10px] text-slate-400 font-medium">Avg Score</div>
          <div className="text-sm font-black text-purple-300 tabular-nums mt-0.5">
            {historyStats.avgScore}
          </div>
        </div>
      </div>

      {/* Chart Area */}
      {activeTab === 'LIVE' ? (
        <div className="bg-slate-950/75 border border-slate-800/80 rounded-xl p-2.5">
          {/* Legend & Inspected Point */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 px-1 mb-1">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-1 rounded-full bg-emerald-400 inline-block" /> Score
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 border-t border-dashed border-amber-400 inline-block" /> Combo
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Special
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" /> Level Up
              </span>
            </div>
            {inspectedPoint && (
              <div className="font-mono text-slate-300 tabular-nums">
                {inspectedPoint.timeSec}s · <strong className="text-emerald-400">{inspectedPoint.score} pts</strong> ·{' '}
                <strong className="text-amber-300">x{inspectedPoint.combo}</strong> · Len {inspectedPoint.length}
              </div>
            )}
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-40 overflow-visible"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padTop + innerH * (1 - t);
              const val = Math.round(liveChart.maxScore * t);
              return (
                <g key={t}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="rgba(51, 65, 85, 0.5)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* X-axis baseline & time labels */}
            <text x={padLeft} y={height - 6} fill="#64748b" fontSize="9" fontFamily="monospace">
              0s
            </text>
            <text
              x={width - padRight}
              y={height - 6}
              textAnchor="end"
              fill="#64748b"
              fontSize="9"
              fontFamily="monospace"
            >
              {liveChart.maxTime}s
            </text>

            {/* Score Area & Line */}
            {liveChart.areaPath && <path d={liveChart.areaPath} fill="url(#scoreAreaGrad)" />}
            {liveChart.coords.length > 1 && (
              <path
                d={liveChart.scorePath}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Combo Dashed Line */}
            {liveChart.coords.length > 1 && (
              <path
                d={liveChart.comboPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.85"
              />
            )}

            {/* Milestone Markers & Interactive Hover Targets */}
            {liveChart.coords.map((pt, idx) => {
              const isSpecial = pt.event === 'SPECIAL';
              const isLevelUp = pt.event === 'LEVEL_UP';
              const isHovered = hoveredIdx === idx;

              return (
                <g key={idx}>
                  {(isSpecial || isLevelUp || isHovered || idx === liveChart.coords.length - 1) && (
                    <circle
                      cx={pt.x}
                      cy={pt.yScore}
                      r={isHovered ? 5 : isSpecial || isLevelUp ? 4 : 3}
                      fill={isSpecial ? '#fbbf24' : isLevelUp ? '#38bdf8' : '#10b981'}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.yScore}
                    r={12}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="bg-slate-950/75 border border-slate-800/80 rounded-xl p-2.5">
          {orderedHistory.length === 0 ? (
            <div className="h-40 flex flex-col items-center justify-center text-slate-500 text-xs gap-1">
              <BarChart3 size={24} className="text-slate-600" />
              <span>Finish a game session to record your Run History chart!</span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 mb-1">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" /> Run Score
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-0.5 border-t border-dashed border-amber-400 inline-block" /> High Score ({highScore})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-slate-500 hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={11} /> Clear
                </button>
              </div>

              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible">
                {(() => {
                  const maxVal = Math.max(50, highScore, ...orderedHistory.map((r) => r.score));
                  const barCount = orderedHistory.length;
                  const slotW = innerW / Math.max(1, barCount);
                  const barW = Math.min(34, slotW * 0.62);
                  const highY = padTop + innerH - (highScore / maxVal) * innerH;

                  return (
                    <>
                      {/* Horizontal grid */}
                      {[0, 0.5, 1].map((t) => {
                        const y = padTop + innerH * (1 - t);
                        return (
                          <g key={t}>
                            <line
                              x1={padLeft}
                              y1={y}
                              x2={width - padRight}
                              y2={y}
                              stroke="rgba(51, 65, 85, 0.5)"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={padLeft - 6}
                              y={y + 3}
                              textAnchor="end"
                              fill="#64748b"
                              fontSize="9"
                              fontFamily="monospace"
                            >
                              {Math.round(maxVal * t)}
                            </text>
                          </g>
                        );
                      })}

                      {/* High Score dashed line */}
                      {highScore > 0 && (
                        <line
                          x1={padLeft}
                          y1={highY}
                          x2={width - padRight}
                          y2={highY}
                          stroke="#fbbf24"
                          strokeWidth="1.2"
                          strokeDasharray="4 4"
                          opacity="0.7"
                        />
                      )}

                      {/* Run Bars */}
                      {orderedHistory.map((run, idx) => {
                        const barH = Math.max(4, (run.score / maxVal) * innerH);
                        const bx = padLeft + idx * slotW + (slotW - barW) / 2;
                        const by = padTop + innerH - barH;
                        const isBest = run.score >= highScore && highScore > 0;

                        return (
                          <g key={run.id}>
                            <rect
                              x={bx}
                              y={by}
                              width={barW}
                              height={barH}
                              rx="4"
                              fill={isBest ? '#f59e0b' : '#06b6d4'}
                              opacity="0.88"
                            />
                            <text
                              x={bx + barW / 2}
                              y={by - 4}
                              textAnchor="middle"
                              fill={isBest ? '#fcd34d' : '#cbd5e1'}
                              fontSize="9"
                              fontWeight="bold"
                              fontFamily="monospace"
                            >
                              {run.score}
                            </text>
                            <text
                              x={bx + barW / 2}
                              y={height - 6}
                              textAnchor="middle"
                              fill="#64748b"
                              fontSize="9"
                              fontFamily="monospace"
                            >
                              #{idx + 1}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </>
          )}
        </div>
      )}
    </section>
  );
};
