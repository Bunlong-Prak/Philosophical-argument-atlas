"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { solveGraphWasm } from "@/lib/wasmSolver";
import type { ArgumentHypergraph, GradualSemantics, PropositionNode, SolverReport } from "@/lib/types";

interface SensitivityCurveProps {
  graph: ArgumentHypergraph;
  report: SolverReport;
  adjustableNodes: PropositionNode[];
  activeNodeId: string | null;
  tNorm: "godel" | "product";
  semantics: GradualSemantics;
}

interface CurvePoint {
  x: number;
  y: number;
}

const SWEEP_STEPS = [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

export function SensitivityCurve({
  graph,
  report,
  adjustableNodes,
  activeNodeId,
  tNorm,
  semantics,
}: SensitivityCurveProps) {
  const titleId = useId();
  const [manualNodeId, setManualNodeId] = useState<string>("");
  const [points, setPoints] = useState<CurvePoint[]>([]);

  const thesisId = report.thesis_id;
  const adjustableIds = useMemo(
    () => new Set(adjustableNodes.map((n) => n.id)),
    [adjustableNodes],
  );

  const defaultSweepId = useMemo(() => {
    const firstKo = report.minimal_knockouts[0]?.removed_node_ids[0];
    if (firstKo && adjustableIds.has(firstKo)) return firstKo;
    return adjustableNodes[0]?.id ?? "";
  }, [report.minimal_knockouts, adjustableIds, adjustableNodes]);

  const sweepNodeId = useMemo(() => {
    if (activeNodeId && adjustableIds.has(activeNodeId)) return activeNodeId;
    if (manualNodeId && adjustableIds.has(manualNodeId)) return manualNodeId;
    return defaultSweepId;
  }, [activeNodeId, manualNodeId, adjustableIds, defaultSweepId]);

  const sweepNode = useMemo(
    () => adjustableNodes.find((n) => n.id === sweepNodeId) ?? null,
    [adjustableNodes, sweepNodeId],
  );

  useEffect(() => {
    if (!thesisId || !sweepNodeId) {
      setPoints([]);
      return;
    }
    let cancelled = false;

    async function computeSweep() {
      const nextPoints: CurvePoint[] = [];
      for (const x of SWEEP_STEPS) {
        const probe: ArgumentHypergraph = {
          ...graph,
          nodes: graph.nodes.map((n) =>
            n.id === sweepNodeId ? { ...n, base_credence: x } : n,
          ),
        };
        try {
          const rep = await solveGraphWasm(probe, {
            strictSpans: false,
            threshold: 0.5,
            tNorm,
            semantics,
          });
          const y = rep.gradual_df_quad.node_acceptability[thesisId!] ?? 0;
          nextPoints.push({ x, y });
        } catch {
          return;
        }
      }
      if (!cancelled) {
        setPoints(nextPoints);
      }
    }

    computeSweep();
    return () => {
      cancelled = true;
    };
  }, [graph, thesisId, sweepNodeId, tNorm, semantics]);

  if (!thesisId || !sweepNode || adjustableNodes.length === 0) {
    return null;
  }

  const currentX = sweepNode.base_credence;
  const currentY = report.gradual_df_quad.node_acceptability[thesisId] ?? 0;

  // Plot coordinate helpers inside viewBox="0 0 260 108"
  const padLeft = 28;
  const padRight = 10;
  const padTop = 10;
  const padBottom = 22;
  const plotW = 260 - padLeft - padRight;
  const plotH = 108 - padTop - padBottom;

  const toSvgX = (x: number) => padLeft + x * plotW;
  const toSvgY = (y: number) => padTop + (1 - y) * plotH;

  const polyPoints = points.map((pt) => `${toSvgX(pt.x).toFixed(1)},${toSvgY(pt.y).toFixed(1)}`).join(" ");
  const areaPoints =
    points.length > 0
      ? `${toSvgX(points[0].x).toFixed(1)},${toSvgY(0).toFixed(1)} ${polyPoints} ${toSvgX(points[points.length - 1].x).toFixed(1)},${toSvgY(0).toFixed(1)}`
      : "";

  // Estimate linear crossing point of y = 0.50 if present.
  let crossingX: number | null = null;
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    if ((p0.y <= 0.5 && p1.y >= 0.5) || (p0.y >= 0.5 && p1.y <= 0.5)) {
      const dy = p1.y - p0.y;
      crossingX = Math.abs(dy) < 1e-6 ? p0.x : p0.x + ((0.5 - p0.y) / dy) * (p1.x - p0.x);
      break;
    }
  }

  const minY = points.length > 0 ? Math.min(...points.map((p) => p.y)) : currentY;
  const maxY = points.length > 0 ? Math.max(...points.map((p) => p.y)) : currentY;
  const strokeColor = currentY <= 0.5 ? "var(--crimson)" : "var(--cobalt)";

  const captionSummary =
    points.length === 0
      ? `Loading Wasm sensitivity sweep for [${sweepNode.id}].`
      : crossingX !== null
        ? `[${sweepNode.id}] crosses 0.50 near ${crossingX.toFixed(2)}; thesis [${thesisId}] spans ${minY.toFixed(2)} to ${maxY.toFixed(2)}.`
        : `[${thesisId}] spans ${minY.toFixed(2)} to ${maxY.toFixed(2)} across [${sweepNode.id}] = 0.00 to 1.00.`;

  return (
    <figure className="sensitivity-figure">
      <div className="sensitivity-header">
        <label htmlFor="sensitivity-node-select" className="sensitivity-label">
          Tipping Curve
        </label>
        <select
          id="sensitivity-node-select"
          className="atlas-select sensitivity-select"
          value={sweepNodeId}
          onChange={(e) => setManualNodeId(e.target.value)}
        >
          {adjustableNodes.map((n) => (
            <option key={n.id} value={n.id}>
              [{n.id}] ({n.base_credence.toFixed(2)})
            </option>
          ))}
        </select>
      </div>

      <svg
        role="img"
        viewBox="0 0 260 108"
        className="sensitivity-svg"
        aria-labelledby={titleId}
      >
        <title id={titleId}>
          {`Sensitivity curve of thesis ${thesisId} as assumption ${sweepNode.id} varies from 0 to 1. ${captionSummary}`}
        </title>

        {/* Subtle baseline grid */}
        <line
          x1={padLeft}
          y1={toSvgY(1)}
          x2={260 - padRight}
          y2={toSvgY(1)}
          stroke="var(--rule-hairline)"
          strokeWidth="1"
        />
        <line
          x1={padLeft}
          y1={toSvgY(0)}
          x2={260 - padRight}
          y2={toSvgY(0)}
          stroke="var(--rule-strong)"
          strokeWidth="1"
        />
        <line
          x1={padLeft}
          y1={toSvgY(0.5)}
          x2={260 - padRight}
          y2={toSvgY(0.5)}
          stroke="var(--crimson-border)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Y axis labels */}
        <text x={padLeft - 4} y={toSvgY(1) + 3} textAnchor="end" className="sensitivity-axis-text">
          1.0
        </text>
        <text x={padLeft - 4} y={toSvgY(0.5) + 3} textAnchor="end" className="sensitivity-axis-text">
          0.5
        </text>
        <text x={padLeft - 4} y={toSvgY(0) + 3} textAnchor="end" className="sensitivity-axis-text">
          0.0
        </text>

        {/* X axis labels */}
        <text x={toSvgX(0)} y={104} textAnchor="start" className="sensitivity-axis-text">
          0.0
        </text>
        <text x={toSvgX(0.5)} y={104} textAnchor="middle" className="sensitivity-axis-text">
          [{sweepNode.id}]
        </text>
        <text x={toSvgX(1)} y={104} textAnchor="end" className="sensitivity-axis-text">
          1.0
        </text>

        {/* Area and curve */}
        {areaPoints && (
          <polygon
            points={areaPoints}
            fill={currentY <= 0.5 ? "var(--crimson-soft)" : "var(--cobalt-soft)"}
            opacity="0.7"
          />
        )}
        {polyPoints && (
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyPoints}
          />
        )}

        {/* Current slider marker */}
        <line
          x1={toSvgX(currentX)}
          y1={padTop}
          x2={toSvgX(currentX)}
          y2={toSvgY(0)}
          stroke={strokeColor}
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.65"
        />
        <circle
          cx={toSvgX(currentX)}
          cy={toSvgY(currentY)}
          r="4"
          fill="#ffffff"
          stroke={strokeColor}
          strokeWidth="2"
        />
      </svg>

      <figcaption className="sensitivity-caption tabular-data">{captionSummary}</figcaption>
    </figure>
  );
}
