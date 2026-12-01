import type { ArgumentHypergraph } from "./types";

function escapeArgdownString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
}

function formatScheme(scheme: string | Record<string, string> | null): string | null {
  if (!scheme) return null;
  if (typeof scheme === "string") return scheme;
  if (typeof scheme === "object" && "other" in scheme && typeof scheme.other === "string") {
    return scheme.other;
  }
  const firstKey = Object.keys(scheme)[0];
  return firstKey ? String(scheme[firstKey]) : null;
}

/**
 * Serializes an `ArgumentHypergraph` (including live slider edits) to lossless `.argdown` text
 * matching `crates/atlas-core/src/argdown.rs`.
 */
export function serializeGraphToArgdown(graph: ArgumentHypergraph): string {
  const lines: string[] = [];
  lines.push("---");
  lines.push(`passage_id: ${graph.passage_id}`);
  if (graph.source_text !== null && graph.source_text !== undefined) {
    lines.push(`source_text: "${escapeArgdownString(graph.source_text)}"`);
  }
  lines.push("---");
  lines.push("");

  lines.push("# Propositions");
  for (const node of graph.nodes) {
    const attrs: string[] = [
      `type: ${node.node_type}`,
      `credence: ${node.base_credence.toFixed(4)}`,
    ];
    if (node.speaker) {
      attrs.push(`speaker: "${escapeArgdownString(node.speaker)}"`);
    }
    if (node.span) {
      attrs.push(`span: ${node.span.start_char}..${node.span.end_char}`);
      attrs.push(`quote: "${escapeArgdownString(node.span.verbatim_quote)}"`);
    }
    lines.push(`[${node.id}]: ${node.proposition} {${attrs.join(", ")}}`);
  }

  if (graph.support_hyperedges.length > 0) {
    lines.push("");
    lines.push("# Support Hyperedges");
    for (const edge of graph.support_hyperedges) {
      const lhs = edge.premises.map((p) => `[${p}]`).join(" & ");
      const attrs = [`weight: ${edge.weight.toFixed(4)}`];
      const scheme = formatScheme(edge.scheme);
      if (scheme) attrs.push(`scheme: ${scheme}`);
      lines.push(`<${edge.id}>: ${lhs} +> [${edge.conclusion}] {${attrs.join(", ")}}`);
    }
  }

  if (graph.rebutting_attacks.length > 0) {
    lines.push("");
    lines.push("# Rebutting Attacks");
    for (const att of graph.rebutting_attacks) {
      lines.push(
        `<${att.id}>: [${att.attacker}] -> [${att.target}] {weight: ${att.weight.toFixed(4)}}`,
      );
    }
  }

  if (graph.undercutting_attacks.length > 0) {
    lines.push("");
    lines.push("# Undercutting Attacks");
    for (const und of graph.undercutting_attacks) {
      lines.push(
        `<${und.id}>: [${und.attacker}] _> <${und.target_hyperedge}> {weight: ${und.weight.toFixed(4)}}`,
      );
    }
  }

  lines.push("");
  return lines.join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
