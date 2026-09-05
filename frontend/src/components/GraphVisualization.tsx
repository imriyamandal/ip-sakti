"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Share2, BookOpen, AlertCircle, Search, Filter, ZoomIn, ZoomOut, RotateCcw, ExternalLink } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Node {
  id: string;
  label: string;
  group: "act" | "rule" | "authority" | "herb" | "formulation" | "treaty" | "traditional_knowledge";
  jurisdiction: "India" | "International" | "Both";
  details?: string;
  description?: string;
  x?: number;
  y?: number;
}

interface Link {
  source: string;
  target: string;
  label?: string;
  type?: string;
}

interface GraphVisualizationProps {
  initialJurisdiction?: string;
  onSelectEntity?: (entityName: string) => void;
}

export default function GraphVisualization({ initialJurisdiction = "All", onSelectEntity }: GraphVisualizationProps) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterJur, setFilterJur] = useState(initialJurisdiction);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchGraphData = useCallback((jur?: string, search?: string) => {
    setIsLoading(true);
    let url = "/api/graph";
    const params = new URLSearchParams();
    if (jur && jur !== "All") params.append("jurisdiction", jur);
    if (search && search.trim()) params.append("search", search.trim());
    if (params.toString()) url += `?${params.toString()}`;

    apiFetch(url)
      .then((res) => res.json())
      .then((data) => {
        const rawNodes: Node[] = data.nodes || [];
        const rawLinks: Link[] = data.links || [];
        const numNodes = rawNodes.length;
        const width = 600;
        const height = 400;
        const cx = width / 2;
        const cy = height / 2;

        const laidOut = rawNodes.map((node, idx) => {
          let r = 140;
          if (["herb", "formulation"].includes(node.group)) r = 80;
          if (["rule", "traditional_knowledge"].includes(node.group)) r = 130;
          if (["act", "authority", "treaty"].includes(node.group)) r = 180;
          
          const angle = (idx / Math.max(1, numNodes)) * 2 * Math.PI;
          return {
            ...node,
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
          };
        });

        setNodes(laidOut);
        setLinks(rawLinks);
        setIsLoading(false);
      })
      .catch(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchGraphData(filterJur, searchTerm);
  }, [filterJur, searchTerm, fetchGraphData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchGraphData(filterJur, searchTerm);
  };

  const getConnectedNodeIds = (nodeId: string) => {
    const connected = new Set<string>([nodeId]);
    links.forEach((l) => {
      if (l.source === nodeId) connected.add(l.target);
      if (l.target === nodeId) connected.add(l.source);
    });
    return connected;
  };

  const activeHighlights = selectedNode ? getConnectedNodeIds(selectedNode.id) : null;

  const getNodeColor = (group: string, isHighlighted: boolean) => {
    if (selectedNode && !isHighlighted) return "#DCE8DF"; // Dimmed
    switch (group) {
      case "herb":
        return "#123B2A"; // Deep Forest Green
      case "formulation":
        return "#C6A15B"; // Ayurvedic Gold
      case "traditional_knowledge":
        return "#0D9488"; // Teal
      case "act":
        return "#0B281C"; // Dark Forest
      case "rule":
        return "#B54708"; // Warm Rust
      case "authority":
        return "#1E3A8A"; // Navy
      case "treaty":
        return "#6B21A8"; // Purple
      default:
        return "#526359";
    }
  };

  return (
    <div className="bg-[#FFFFFF] rounded-3xl border border-[#DCE8DF] shadow-xs overflow-hidden flex flex-col h-full">
      
      {/* Graph Toolbar */}
      <div className="p-4 border-b border-[#DCE8DF] flex flex-wrap items-center justify-between gap-3 bg-[#FCFBF7]">
        <div className="flex items-center gap-2.5">
          <div className="bg-[#123B2A] text-[#C6A15B] p-2 rounded-xl border border-[#C6A15B]/30">
            <Share2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold text-[#123B2A]">
              Statutory Knowledge Relationship Graph
            </h4>
            <p className="text-[11px] text-[#718078]">
              Relational ontology mapping Herbs, Samhitas, Acts, Rules, Authorities &amp; Treaties
            </p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="flex items-center gap-2 flex-wrap">
          
          {/* Jurisdiction Filter */}
          <div className="flex bg-[#F7F5EE] p-0.5 rounded-xl border border-[#DCE8DF] text-xs font-semibold">
            {["All", "India", "International"].map((jur) => (
              <button
                key={jur}
                type="button"
                onClick={() => setFilterJur(jur)}
                className={`px-2.5 py-1 rounded-lg text-xs transition-all ${
                  filterJur === jur
                    ? "bg-[#123B2A] text-[#F7F3E9] font-bold shadow-xs"
                    : "text-[#526359] hover:text-[#123B2A]"
                }`}
              >
                {jur}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              placeholder="Search herb / section..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs bg-white border border-[#DCE8DF] rounded-xl pl-7 pr-3 py-1.5 focus:outline-none focus:border-[#123B2A] w-40 text-[#141E18]"
            />
            <Search className="w-3.5 h-3.5 text-[#8E9E94] absolute left-2" />
          </form>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-[#F7F5EE] p-1 rounded-xl border border-[#DCE8DF]">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(1.6, z + 0.15))}
              className="p-1 text-[#526359] hover:text-[#123B2A]"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.15))}
              className="p-1 text-[#526359] hover:text-[#123B2A]"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => { setZoomLevel(1.0); setSelectedNode(null); setSearchTerm(""); fetchGraphData(filterJur, ""); }}
              className="p-1 text-[#526359] hover:text-[#123B2A]"
              title="Reset View"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main SVG Graph Canvas */}
      <div className="relative bg-[#FAF8F2] flex-grow min-h-[420px] overflow-hidden flex items-center justify-center">
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10 backdrop-blur-2xs">
            <div className="text-xs font-extrabold text-[#123B2A] animate-pulse flex items-center gap-2">
              <Share2 className="w-4 h-4 animate-spin text-[#C6A15B]" />
              <span>Querying Knowledge Graph Ontology...</span>
            </div>
          </div>
        )}

        <svg
          className="w-full h-full min-h-[420px] cursor-grab active:cursor-grabbing transition-transform duration-300"
          viewBox="0 0 600 400"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <defs>
            <marker id="arrowhead" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#123B2A" opacity="0.5" />
            </marker>
          </defs>

          {/* Links */}
          {links.map((link, idx) => {
            const src = nodes.find((n) => n.id === link.source);
            const tgt = nodes.find((n) => n.id === link.target);
            if (!src || !tgt) return null;

            const isHighlighted = !selectedNode || (selectedNode.id === link.source || selectedNode.id === link.target);

            return (
              <g key={idx}>
                <line
                  x1={src.x}
                  y1={src.y}
                  x2={tgt.x}
                  y2={tgt.y}
                  stroke={isHighlighted ? "#123B2A" : "#DCE8DF"}
                  strokeWidth={isHighlighted ? (selectedNode ? 2 : 1.2) : 0.6}
                  strokeOpacity={isHighlighted ? 0.75 : 0.25}
                  markerEnd="url(#arrowhead)"
                />
                {isHighlighted && selectedNode && (
                  <text
                    x={((src.x || 0) + (tgt.x || 0)) / 2}
                    y={((src.y || 0) + (tgt.y || 0)) / 2 - 4}
                    fill="#8C6D23"
                    fontSize="8"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="select-none bg-white px-1 font-mono"
                  >
                    {link.type}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isHighlighted = activeHighlights ? activeHighlights.has(node.id) : true;
            const isSelected = selectedNode?.id === node.id;
            const radius = isSelected ? 13 : (["act", "treaty"].includes(node.group) ? 10 : 8);

            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onClick={() => {
                  const nextNode = isSelected ? null : node;
                  setSelectedNode(nextNode);
                  if (nextNode && onSelectEntity) onSelectEntity(nextNode.id);
                }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                {(isSelected || hoveredNode === node.id) && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius + 6}
                    fill="none"
                    stroke="#C6A15B"
                    strokeWidth="2.5"
                    className="animate-pulse"
                  />
                )}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius}
                  fill={getNodeColor(node.group, isHighlighted)}
                  className="transition-colors duration-200 shadow-sm"
                />

                <text
                  x={node.x}
                  y={(node.y || 0) + radius + 11}
                  fill={isSelected ? "#123B2A" : "#141E18"}
                  fontSize={isSelected ? "10" : "8.5"}
                  fontWeight={isSelected ? "bold" : "600"}
                  textAnchor="middle"
                  className="pointer-events-none select-none drop-shadow-2xs font-medium"
                >
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Selected Entity Details Drawer */}
        {selectedNode && (
          <div className="absolute bottom-3 left-3 right-3 bg-[#0B281C] text-[#F7F3E9] p-4 rounded-2xl border border-[#C6A15B]/40 shadow-xl flex flex-col gap-1.5 z-20 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold text-[#C6A15B] uppercase tracking-wider bg-white/10 px-2.5 py-0.5 rounded-full">
                  {selectedNode.group}
                </span>
                <span className="text-[10px] bg-white/10 text-white px-2 py-0.5 rounded-full font-bold">
                  {selectedNode.jurisdiction || "India"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="text-white/70 hover:text-white text-xs font-bold px-1.5 py-0.5"
              >
                ✕
              </button>
            </div>

            <h5 className="font-extrabold text-sm text-white">
              {selectedNode.label || selectedNode.id}
            </h5>
            <p className="text-xs text-white/90 leading-relaxed">
              {selectedNode.description || "Statutory entity mapped in the IP-SAKTI knowledge graph."}
            </p>

            <div className="text-[11px] text-[#C6A15B] pt-1.5 border-t border-white/10 flex items-center justify-between font-semibold">
              <span>Connected Relationships: {Array.from(getConnectedNodeIds(selectedNode.id)).filter((x) => x !== selectedNode.id).join(", ") || "None"}</span>
            </div>
          </div>
        )}
      </div>

      {/* Graph Legend */}
      <div className="p-3 bg-[#FCFBF7] border-t border-[#DCE8DF] flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#2C3A33] font-semibold">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#123B2A]"></span>Herb</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C6A15B]"></span>Formulation</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]"></span>Traditional Knowledge</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#0B281C]"></span>Statutory Act</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#B54708]"></span>Rule 158-B</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#1E3A8A]"></span>Authority</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#6B21A8]"></span>International Treaty</span>
      </div>
    </div>
  );
}
