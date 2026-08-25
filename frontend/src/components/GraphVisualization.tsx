"use client";

import React, { useState, useEffect } from "react";
import { Share2, BookOpen, AlertCircle } from "lucide-react";

interface Node {
  id: string;
  label: string;
  group: string;
  x?: number;
  y?: number;
}

interface Link {
  source: string;
  target: string;
  type: string;
}

export default function GraphVisualization() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    // Fetch from backend
    fetch("http://localhost:8000/api/graph")
      .then((res) => res.json())
      .then((data) => {
        // Lay out nodes in a neat double-ring structure to prevent overlapping
        const numNodes = data.nodes.length;
        const width = 360;
        const height = 260;
        const cx = width / 2;
        const cy = height / 2;

        const laidOutNodes = data.nodes.map((node: Node, idx: number) => {
          // Inner vs outer rings
          const r = node.group === "herb" || node.group === "herb_formulation" ? 50 : 100;
          const angle = (idx / numNodes) * 2 * Math.PI;
          return {
            ...node,
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
          };
        });

        setNodes(laidOutNodes);
        setLinks(data.links);
      })
      .catch((err) => {
        console.warn("Backend graph fetch error, using fallback data");
        setError(true);
      });
  }, []);

  // Determine which links/nodes should be highlighted
  const getConnectedNodes = (nodeId: string) => {
    const connected = new Set<string>([nodeId]);
    links.forEach((link) => {
      if (link.source === nodeId) connected.add(link.target);
      if (link.target === nodeId) connected.add(link.source);
    });
    return connected;
  };

  const activeHighlights = selectedNode ? getConnectedNodes(selectedNode) : null;

  // Helper for node coloring
  const getNodeColor = (group: string, isHighlighted: boolean) => {
    if (selectedNode && !isHighlighted) return "#E2E8F0"; // Dimmed
    
    switch (group) {
      case "herb_formulation":
        return "#D4AF37"; // Gold
      case "herb":
        return "#1E3F20"; // Deep Green
      case "act":
        return "#0F172A"; // Navy
      case "rule":
        return "#EF4444"; // Red / Alert
      case "registry":
        return "#0D9488"; // Teal
      case "treaty":
        return "#6366F1"; // Indigo
      default:
        return "#8B5CF6"; // Purple
    }
  };

  return (
    <div className="bg-white/80 p-4 rounded-xl border border-[#1e3f20]/10 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Share2 className="w-4.5 h-4.5 text-[#1e3f20]" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1e3f20]">Knowledge Relationship Graph</h4>
        </div>
        <span className="text-[10px] bg-[#1e3f20]/5 px-2 py-0.5 rounded-full font-bold text-[#1e3f20]">Neo4j Aura API</span>
      </div>

      <p className="text-[10px] text-[#0f172a]/60 mb-2">
        Click a node (e.g. <b>Ashwagandha</b> or <b>Section 3(p)</b>) to show the legal compliance mappings.
      </p>

      {/* SVG Canvas */}
      <div className="relative bg-[#faf6f0] rounded-lg border border-[#1e3f20]/5 overflow-hidden flex-grow min-h-[220px]">
        <svg className="w-full h-full min-h-[220px]" viewBox="0 0 360 260">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="15" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#1e3f20" opacity="0.3" />
            </marker>
          </defs>

          {/* Render Connections */}
          {links.map((link, idx) => {
            const sourceNode = nodes.find((n) => n.id === link.source);
            const targetNode = nodes.find((n) => n.id === link.target);
            if (!sourceNode || !targetNode) return null;

            const isSourceSelected = selectedNode === link.source;
            const isTargetSelected = selectedNode === link.target;
            const isActive = !selectedNode || (isSourceSelected || isTargetSelected);

            return (
              <g key={idx}>
                <line
                  x1={sourceNode.x}
                  y1={sourceNode.y}
                  x2={targetNode.x}
                  y2={targetNode.y}
                  stroke={isActive ? "#1e3f20" : "#E2E8F0"}
                  strokeWidth={isActive ? 1.5 : 0.5}
                  strokeOpacity={isActive ? 0.6 : 0.2}
                  strokeDasharray={link.type === "REQUIRES" ? "4,4" : undefined}
                  markerEnd="url(#arrow)"
                />
                {isActive && (isSourceSelected || isTargetSelected) && (
                  <text
                    x={((sourceNode.x || 0) + (targetNode.x || 0)) / 2}
                    y={((sourceNode.y || 0) + (targetNode.y || 0)) / 2 - 4}
                    fill="#a1811e"
                    fontSize="7"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="bg-white px-1"
                  >
                    {link.type}
                  </text>
                )}
              </g>
            );
          })}

          {/* Render Nodes */}
          {nodes.map((node) => {
            const isHighlighted = activeHighlights ? activeHighlights.has(node.id) : true;
            const isSelected = selectedNode === node.id;
            const radius = node.group === "herb_formulation" ? 9 : 7;

            return (
              <g
                key={node.id}
                className="cursor-pointer transition-all"
                onClick={() => setSelectedNode(isSelected ? null : node.id)}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                {/* Node Ring outer glow */}
                {(isSelected || hoveredNode === node.id) && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius + 4}
                    fill="none"
                    stroke="#d4af37"
                    strokeWidth="1.5"
                    className="animate-pulse"
                  />
                )}
                
                {/* Core Circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius}
                  fill={getNodeColor(node.group, isHighlighted)}
                  className="transition-colors duration-200"
                />

                {/* Node Text Label */}
                <text
                  x={node.x}
                  y={(node.y || 0) + radius + 10}
                  fill={isSelected ? "#1e3f20" : "#0f172a"}
                  fontSize={isSelected ? "9" : "8"}
                  fontWeight={isSelected ? "bold" : "medium"}
                  textAnchor="middle"
                  className="pointer-events-none select-none"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Selected Node Details Box overlay */}
        {selectedNode && (
          <div className="absolute bottom-2 left-2 right-2 bg-[#1e3f20] text-[#faf6f0] p-2 rounded-lg text-[10px] border border-[#d4af37]/35 flex flex-col gap-1">
            <div className="flex justify-between items-center font-bold">
              <span className="text-[#d4af37]">{selectedNode}</span>
              <button onClick={() => setSelectedNode(null)} className="text-[#faf6f0]/70 hover:text-white">✕</button>
            </div>
            <p className="opacity-90 leading-tight">
              {selectedNode === "Triphala" && "Classical formulation. Non-patentable under Sec 3(p) prior art rules unless synergism is proven."}
              {selectedNode === "Ashwagandha" && "Listed in FSSAI and AYUSH P&P registries. References mapped in TKDL: AY/904."}
              {selectedNode === "Sarpagandha" && "Rauvolfia serpentina. Access requires NBA Form I / KSBB Section 7 prior intimation for commercial usage."}
              {selectedNode === "Section 3(p)" && "Excludes traditional knowledge and duplications of known traits from Indian patent eligibility."}
              {selectedNode === "WIPO GRATK Treaty" && "Requires international patent filers to disclose the source origin of herbs and traditional knowledge."}
              {!["Triphala", "Ashwagandha", "Sarpagandha", "Section 3(p)", "WIPO GRATK Treaty"].includes(selectedNode) && 
                `Node connected to: ${Array.from(getConnectedNodes(selectedNode)).filter(x => x !== selectedNode).join(", ")}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
