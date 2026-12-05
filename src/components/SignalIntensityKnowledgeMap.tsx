import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  ArrowRight,
  Flame,
  GitBranch,
  Layers,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import type {
  KnowledgeCompanyNode,
  KnowledgeTreePayload,
  SignalRecord,
} from '../types/starace';
import { BM_MODULE_LABELS } from '../lib/knowledgeTree';
import {
  buildKnowledgeMapHierarchy,
  computeKnowledgeReconstructionDiagnostics,
  computeSignalIntensityMatrix,
  type DomainSummaryInput,
  type KnowledgeMapDomainDatum,
  type KnowledgeMapLeafDatum,
  type KnowledgeOverlayMetric,
  type SignalHeatCell,
  type SignalTypeFilter,
  type SignalWindowKey,
} from '../lib/signalIntensity';

export type SignalVizMode = 'heatmap' | 'treemap' | 'topology';

interface SignalIntensityKnowledgeMapProps {
  domains: DomainSummaryInput[];
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  tree?: KnowledgeTreePayload | null;
  defaultVizMode?: SignalVizMode;
  compactHeader?: boolean;
  initialSelectedDomain?: string;
  onSelectDomain?: (domainName: string) => void;
  onOpenCompany: (slug: string) => void;
  onJumpToTree?: (domainName?: string) => void;
  onJumpToRag?: (query: string, companySlug?: string, macroDomain?: string) => void;
  onCollectGap?: (companySlug: string, missingHint: string) => void;
}

const HEAT_INTERPOLATOR = d3.interpolateRgbBasis([
  '#f7f5f0',
  '#fde1d3',
  '#f69f7b',
  '#e3120b',
  '#7c0905',
]);

const COVERAGE_INTERPOLATOR = d3.interpolateRgbBasis([
  '#f7f5f0',
  '#d2ebe8',
  '#6dbdb5',
  '#0f6e6a',
  '#073c3a',
]);

const GAP_INTERPOLATOR = d3.interpolateRgbBasis([
  '#f7f5f0',
  '#fae6c3',
  '#e8a948',
  '#c25e08',
  '#8c1a0b',
]);

function getOverlayScale(metric: KnowledgeOverlayMetric) {
  if (metric === 'bm_coverage') {
    return d3.scaleSequential(COVERAGE_INTERPOLATOR).domain([0, 100]);
  }
  if (metric === 'evidence_gap') {
    return d3.scaleSequential(GAP_INTERPOLATOR).domain([0, 100]);
  }
  return d3.scaleSequential(HEAT_INTERPOLATOR).domain([0, 100]);
}

function getMetricValue(
  item: { intensityScore: number; avgBmCoveragePct: number; evidenceGapScore: number },
  metric: KnowledgeOverlayMetric,
): number {
  if (metric === 'bm_coverage') return item.avgBmCoveragePct;
  if (metric === 'evidence_gap') return item.evidenceGapScore;
  return item.intensityScore;
}

function truncateLabel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(2, maxChars - 1))}…`;
}

export const SignalIntensityKnowledgeMap: React.FC<SignalIntensityKnowledgeMapProps> = ({
  domains,
  companies,
  recentSignals,
  tree = null,
  defaultVizMode = 'heatmap',
  compactHeader = false,
  initialSelectedDomain,
  onSelectDomain,
  onOpenCompany,
  onJumpToTree,
  onJumpToRag,
  onCollectGap,
}) => {
  const [vizMode, setVizMode] = useState<SignalVizMode>(defaultVizMode);
  const [overlayMetric, setOverlayMetric] = useState<KnowledgeOverlayMetric>('signal_intensity');
  const [windowKey, setWindowKey] = useState<SignalWindowKey>('ALL');
  const [signalTypeFilter, setSignalTypeFilter] = useState<SignalTypeFilter>('ALL');
  const [sortByIntensity, setSortByIntensity] = useState<boolean>(true);
  const [selectedDomainName, setSelectedDomainName] = useState<string>(
    initialSelectedDomain || domains[0]?.name || '',
  );
  const [selectedSubSectorName, setSelectedSubSectorName] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<SignalHeatCell | null>(null);
  const [hoveredTile, setHoveredTile] = useState<{
    name: string;
    macroDomain: string;
    companyCount: number;
    metricVal: number;
    avgBmCoveragePct: number;
    signalCount: number;
  } | null>(null);

  const heatmapSvgRef = useRef<SVGSVGElement | null>(null);
  const treemapSvgRef = useRef<SVGSVGElement | null>(null);
  const topologySvgRef = useRef<SVGSVGElement | null>(null);

  const matrix = useMemo(
    () =>
      computeSignalIntensityMatrix({
        domains,
        companies,
        signals: recentSignals,
        windowKey,
        signalTypeFilter,
      }),
    [domains, companies, recentSignals, windowKey, signalTypeFilter],
  );

  const orderedRows = useMemo(() => {
    if (!sortByIntensity) return matrix.rows;
    return [...matrix.rows].sort(
      (a, b) =>
        b.intensityScore - a.intensityScore ||
        b.matchedRecentSignals - a.matchedRecentSignals ||
        b.corpusTotalSignals - a.corpusTotalSignals,
    );
  }, [matrix.rows, sortByIntensity]);

  const knowledgeRoot = useMemo(
    () => buildKnowledgeMapHierarchy({ matrix, tree }),
    [matrix, tree],
  );

  const diagnostics = useMemo(
    () => computeKnowledgeReconstructionDiagnostics({ matrix, tree }),
    [matrix, tree],
  );

  useEffect(() => {
    if (initialSelectedDomain && domains.some((d) => d.name === initialSelectedDomain)) {
      setSelectedDomainName(initialSelectedDomain);
      setSelectedSubSectorName(null);
    }
  }, [initialSelectedDomain, domains]);

  useEffect(() => {
    if (!orderedRows.some((r) => r.domainName === selectedDomainName) && orderedRows[0]) {
      setSelectedDomainName(orderedRows[0].domainName);
      setSelectedSubSectorName(null);
    }
  }, [orderedRows, selectedDomainName]);

  const activeDomainRow = useMemo(
    () => orderedRows.find((r) => r.domainName === selectedDomainName) ?? orderedRows[0] ?? null,
    [orderedRows, selectedDomainName],
  );

  const activeSubSector = useMemo(() => {
    if (!activeDomainRow || !selectedSubSectorName) return null;
    return activeDomainRow.subSectors.find((s) => s.subSector === selectedSubSectorName) ?? null;
  }, [activeDomainRow, selectedSubSectorName]);

  const handleDomainSelect = (domainName: string, subSector?: string | null) => {
    setSelectedDomainName(domainName);
    setSelectedSubSectorName(subSector ?? null);
    onSelectDomain?.(domainName);
  };

  // =========================================================================
  // D3 Visualization 1: Signal Intensity Heat Map Matrix
  // =========================================================================
  useEffect(() => {
    if (vizMode !== 'heatmap' || !heatmapSvgRef.current) return;
    const svg = d3.select(heatmapSvgRef.current);
    svg.selectAll('*').remove();

    const rows = orderedRows;
    const buckets = matrix.buckets;
    if (rows.length === 0) return;

    const width = 840;
    const margin = { top: 44, right: 122, bottom: 26, left: 215 };
    const rowHeight = 44;
    const height = margin.top + rows.length * rowHeight + margin.bottom;

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('role', 'img')
      .attr('aria-label', 'D3 宏观知识域信号热度热力矩阵');

    const innerW = width - margin.left - margin.right;
    const innerH = rows.length * rowHeight;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleBand<string>()
      .domain(buckets.map((b) => b.id))
      .range([0, innerW])
      .padding(0.08);

    const yScale = d3
      .scaleBand<string>()
      .domain(rows.map((r) => r.domainName))
      .range([0, innerH])
      .padding(0.14);

    const cellColor = d3.scaleSequential(HEAT_INTERPOLATOR).domain([0, 100]);

    // Column headers (recency buckets)
    g.selectAll('text.col-header')
      .data(buckets)
      .enter()
      .append('text')
      .attr('class', 'col-header')
      .attr('x', (b) => (xScale(b.id) ?? 0) + xScale.bandwidth() / 2)
      .attr('y', -16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#555555')
      .attr('font-size', 11)
      .attr('font-weight', 600)
      .text((b) => b.labelZh);

    // Intensity index header on right
    g.append('text')
      .attr('x', innerW + 14)
      .attr('y', -16)
      .attr('fill', '#121212')
      .attr('font-size', 11)
      .attr('font-weight', 700)
      .text('热度指数');

    // Top hairline rule
    g.append('line')
      .attr('x1', -margin.left + 8)
      .attr('x2', innerW + margin.right - 8)
      .attr('y1', -5)
      .attr('y2', -5)
      .attr('stroke', '#121212')
      .attr('stroke-width', 1.2);

    // Row groups
    const rowGroups = g
      .selectAll('g.domain-row')
      .data(rows, (r: unknown) => (r as { domainId: string }).domainId)
      .enter()
      .append('g')
      .attr('class', 'domain-row')
      .attr('transform', (r) => `translate(0,${yScale(r.domainName) ?? 0})`);

    // Selected row subtle background track
    rowGroups
      .append('rect')
      .attr('x', -margin.left + 6)
      .attr('y', -3)
      .attr('width', width - 12)
      .attr('height', yScale.bandwidth() + 6)
      .attr('fill', (r) => (r.domainName === selectedDomainName ? '#faf6ef' : 'transparent'))
      .attr('stroke', (r) => (r.domainName === selectedDomainName ? '#121212' : 'none'))
      .attr('stroke-width', 1);

    // Domain row label (clickable)
    const labelGroup = rowGroups
      .append('g')
      .style('cursor', 'pointer')
      .on('click', (_evt, r) => handleDomainSelect(r.domainName, null));

    labelGroup
      .append('text')
      .attr('x', -12)
      .attr('y', yScale.bandwidth() / 2 - 2)
      .attr('text-anchor', 'end')
      .attr('fill', (r) => (r.domainName === selectedDomainName ? '#e3120b' : '#121212'))
      .attr('font-size', 12)
      .attr('font-weight', (r) => (r.domainName === selectedDomainName ? 700 : 600))
      .text((r) => truncateLabel(r.domainName, 14));

    labelGroup
      .append('text')
      .attr('x', -12)
      .attr('y', yScale.bandwidth() / 2 + 12)
      .attr('text-anchor', 'end')
      .attr('fill', '#777777')
      .attr('font-size', 10)
      .text((r) => `${r.companyCount} 家 · BM ${r.avgBmCoveragePct}%`);

    // Heat cells
    rowGroups.each(function (rowData) {
      const rowSel = d3.select(this);
      const cellSel = rowSel
        .selectAll('g.heat-cell')
        .data(rowData.cells)
        .enter()
        .append('g')
        .attr('class', 'heat-cell')
        .attr('data-testid', (c) => `heatmap-cell-${c.domainId}-${c.bucketId}`)
        .attr('transform', (c) => `translate(${xScale(c.bucketId) ?? 0},0)`)
        .style('cursor', 'pointer')
        .on('mouseenter', (_evt, c) => setHoveredCell(c))
        .on('mouseleave', () => setHoveredCell(null))
        .on('click', (_evt, c) => handleDomainSelect(c.domainName, null));

      cellSel
        .append('rect')
        .attr('width', xScale.bandwidth())
        .attr('height', yScale.bandwidth())
        .attr('rx', 1)
        .attr('fill', (c) => (c.count === 0 ? '#f7f5f0' : cellColor(c.normalizedIntensity)))
        .attr('stroke', (c) => (c.count > 0 ? '#ffffff' : '#e6e2d8'))
        .attr('stroke-width', 1);

      cellSel
        .append('text')
        .attr('x', xScale.bandwidth() / 2)
        .attr('y', yScale.bandwidth() / 2 + 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', 11.5)
        .attr('font-weight', (c) => (c.count > 0 ? 700 : 400))
        .attr('fill', (c) =>
          c.count === 0 ? '#a8a296' : c.normalizedIntensity >= 58 ? '#ffffff' : '#121212',
        )
        .text((c) => (c.count > 0 ? String(c.count) : '·'));
    });

    // Right-hand Intensity Score Bar (0..100)
    const barMaxW = 68;
    const barG = rowGroups
      .append('g')
      .attr('transform', `translate(${innerW + 14}, ${yScale.bandwidth() / 2 - 5})`)
      .style('cursor', 'pointer')
      .on('click', (_evt, r) => handleDomainSelect(r.domainName, null));

    barG
      .append('rect')
      .attr('width', barMaxW)
      .attr('height', 10)
      .attr('fill', '#ece8df');

    barG
      .append('rect')
      .attr('width', (r) => Math.max(r.intensityScore > 0 ? 4 : 0, (r.intensityScore / 100) * barMaxW))
      .attr('height', 10)
      .attr('fill', (r) => cellColor(r.intensityScore));

    barG
      .append('text')
      .attr('x', barMaxW + 8)
      .attr('y', 9)
      .attr('font-size', 11.5)
      .attr('font-weight', 700)
      .attr('fill', (r) => (r.intensityScore >= 70 ? '#e3120b' : '#121212'))
      .text((r) => `${r.intensityScore}`);
  }, [vizMode, orderedRows, matrix.buckets, selectedDomainName]);

  // =========================================================================
  // D3 Visualization 2: Structural Knowledge Map Treemap + Signal Intensity Overlay
  // =========================================================================
  useEffect(() => {
    if (vizMode !== 'treemap' || !treemapSvgRef.current) return;
    const svg = d3.select(treemapSvgRef.current);
    svg.selectAll('*').remove();

    const width = 840;
    const height = 490;
    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('role', 'img')
      .attr('aria-label', 'D3 知识结构化体系重构全景图谱与信号热度叠加');

    if (knowledgeRoot.children.length === 0) return;

    type TreeNodeUnion =
      | typeof knowledgeRoot
      | KnowledgeMapDomainDatum
      | KnowledgeMapLeafDatum;

    const root = d3
      .hierarchy<TreeNodeUnion>(knowledgeRoot, (d) =>
        'children' in d ? (d.children as TreeNodeUnion[]) : undefined,
      )
      .sum((d) => ('children' in d ? 0 : Math.max(1, (d as KnowledgeMapLeafDatum).companyCount)))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const treemapRoot = d3
      .treemap<TreeNodeUnion>()
      .tile(d3.treemapSquarify.ratio(1.35))
      .size([width, height])
      .paddingTop(22)
      .paddingInner(2)
      .paddingOuter(4)(root);

    const colorScale = getOverlayScale(overlayMetric);

    // Render Macro Domain Chamber Frames (depth === 1)
    const domainNodes = treemapRoot.children ?? [];
    const domGroups = svg
      .selectAll('g.kmap-domain')
      .data(domainNodes)
      .enter()
      .append('g')
      .attr('class', 'kmap-domain')
      .attr('data-testid', (d) => `kmap-domain-${(d.data as KnowledgeMapDomainDatum).id}`);

    domGroups
      .append('rect')
      .attr('x', (d) => d.x0)
      .attr('y', (d) => d.y0)
      .attr('width', (d) => Math.max(0, d.x1 - d.x0))
      .attr('height', (d) => Math.max(0, d.y1 - d.y0))
      .attr('fill', '#faf9f6')
      .attr('stroke', (d) =>
        (d.data as KnowledgeMapDomainDatum).name === selectedDomainName ? '#e3120b' : '#121212',
      )
      .attr('stroke-width', (d) =>
        (d.data as KnowledgeMapDomainDatum).name === selectedDomainName ? 2.2 : 1.1,
      )
      .style('cursor', 'pointer')
      .on('click', (_evt, d) => {
        const dom = d.data as KnowledgeMapDomainDatum;
        handleDomainSelect(dom.name, null);
      });

    // Domain chamber header strip
    domGroups
      .append('rect')
      .attr('x', (d) => d.x0)
      .attr('y', (d) => d.y0)
      .attr('width', (d) => Math.max(0, d.x1 - d.x0))
      .attr('height', 21)
      .attr('fill', (d) =>
        (d.data as KnowledgeMapDomainDatum).name === selectedDomainName ? '#121212' : '#efece4',
      )
      .style('cursor', 'pointer')
      .on('click', (_evt, d) => {
        const dom = d.data as KnowledgeMapDomainDatum;
        handleDomainSelect(dom.name, null);
      });

    domGroups
      .append('text')
      .attr('x', (d) => d.x0 + 6)
      .attr('y', (d) => d.y0 + 14)
      .attr('font-size', 10.5)
      .attr('font-weight', 700)
      .attr('fill', (d) =>
        (d.data as KnowledgeMapDomainDatum).name === selectedDomainName ? '#ffffff' : '#121212',
      )
      .style('pointer-events', 'none')
      .text((d) => {
        const dom = d.data as KnowledgeMapDomainDatum;
        const availW = d.x1 - d.x0;
        if (availW < 64) return '';
        const metricVal = getMetricValue(dom, overlayMetric);
        const maxChars = Math.max(4, Math.floor((availW - 44) / 10));
        return `${truncateLabel(dom.name, maxChars)} · ${metricVal}`;
      });

    // Render Atomic Sub-Sector Leaves (depth === 2)
    const leafNodes = treemapRoot.leaves();
    const leafGroups = svg
      .selectAll('g.kmap-leaf')
      .data(leafNodes)
      .enter()
      .append('g')
      .attr('class', 'kmap-leaf')
      .attr('data-testid', (d) => `kmap-leaf-${(d.data as KnowledgeMapLeafDatum).id}`)
      .attr('transform', (d) => `translate(${d.x0},${d.y0})`)
      .style('cursor', 'pointer')
      .on('mouseenter', (_evt, d) => {
        const leaf = d.data as KnowledgeMapLeafDatum;
        setHoveredTile({
          name: leaf.name,
          macroDomain: leaf.macroDomain,
          companyCount: leaf.companyCount,
          metricVal: getMetricValue(leaf, overlayMetric),
          avgBmCoveragePct: leaf.avgBmCoveragePct,
          signalCount: leaf.signalCount,
        });
      })
      .on('mouseleave', () => setHoveredTile(null))
      .on('click', (_evt, d) => {
        const leaf = d.data as KnowledgeMapLeafDatum;
        handleDomainSelect(leaf.macroDomain, leaf.name);
      });

    leafGroups
      .append('rect')
      .attr('width', (d) => Math.max(0, d.x1 - d.x0))
      .attr('height', (d) => Math.max(0, d.y1 - d.y0))
      .attr('fill', (d) => {
        const leaf = d.data as KnowledgeMapLeafDatum;
        return colorScale(getMetricValue(leaf, overlayMetric));
      })
      .attr('stroke', (d) => {
        const leaf = d.data as KnowledgeMapLeafDatum;
        return leaf.name === selectedSubSectorName ? '#121212' : '#ffffff';
      })
      .attr('stroke-width', (d) =>
        (d.data as KnowledgeMapLeafDatum).name === selectedSubSectorName ? 2 : 1,
      );

    // Leaf text labels (only when tile is wide & tall enough)
    leafGroups.each(function (d) {
      const w = d.x1 - d.x0;
      const h = d.y1 - d.y0;
      if (w < 46 || h < 22) return;
      const leaf = d.data as KnowledgeMapLeafDatum;
      const val = getMetricValue(leaf, overlayMetric);
      const isDark = val >= 58;
      const gLeaf = d3.select(this);

      gLeaf
        .append('text')
        .attr('x', 5)
        .attr('y', 14)
        .attr('font-size', w >= 110 ? 11 : 9.5)
        .attr('font-weight', 600)
        .attr('fill', isDark ? '#ffffff' : '#121212')
        .style('pointer-events', 'none')
        .text(truncateLabel(leaf.name, Math.max(4, Math.floor((w - 10) / 10))));

      if (h >= 34 && w >= 66) {
        gLeaf
          .append('text')
          .attr('x', 5)
          .attr('y', 27)
          .attr('font-size', 9.5)
          .attr('fill', isDark ? 'rgba(255,255,255,0.88)' : '#444444')
          .style('pointer-events', 'none')
          .text(`${leaf.companyCount} 家 · ${val}`);
      }
    });
  }, [vizMode, knowledgeRoot, overlayMetric, selectedDomainName, selectedSubSectorName]);

  // =========================================================================
  // D3 Visualization 3: Hierarchical Structured Taxonomy Graph (d3.tree + linkHorizontal)
  // =========================================================================
  useEffect(() => {
    if (vizMode !== 'topology' || !topologySvgRef.current) return;
    const svg = d3.select(topologySvgRef.current);
    svg.selectAll('*').remove();

    const width = 840;
    const height = 490;
    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('role', 'img')
      .attr('aria-label', 'D3 知识结构化体系重构层级拓扑图谱');

    if (knowledgeRoot.children.length === 0) return;

    // Expand only the currently selected Macro Domain's sub-sectors to keep topology crisp
    interface TopoNode {
      id: string;
      name: string;
      kind: 'root' | 'domain' | 'subsector';
      macroDomain?: string;
      companyCount: number;
      metricVal: number;
      intensityScore: number;
      avgBmCoveragePct: number;
      children?: TopoNode[];
    }

    const topoData: TopoNode = {
      id: 'root',
      name: `知识体系 (${knowledgeRoot.totalCompanies.toLocaleString()})`,
      kind: 'root',
      companyCount: knowledgeRoot.totalCompanies,
      metricVal: 70,
      intensityScore: 70,
      avgBmCoveragePct: knowledgeRoot.avgBmCoveragePct,
      children: knowledgeRoot.children.map((dom) => {
        const isExpanded = dom.name === selectedDomainName;
        return {
          id: dom.id,
          name: dom.name,
          kind: 'domain' as const,
          macroDomain: dom.name,
          companyCount: dom.companyCount,
          metricVal: getMetricValue(dom, overlayMetric),
          intensityScore: dom.intensityScore,
          avgBmCoveragePct: dom.avgBmCoveragePct,
          children: isExpanded
            ? dom.children.slice(0, 10).map((sub) => ({
                id: sub.id,
                name: sub.name,
                kind: 'subsector' as const,
                macroDomain: dom.name,
                companyCount: sub.companyCount,
                metricVal: getMetricValue(sub, overlayMetric),
                intensityScore: sub.intensityScore,
                avgBmCoveragePct: sub.avgBmCoveragePct,
              }))
            : undefined,
        };
      }),
    };

    const margin = { top: 24, right: 200, bottom: 24, left: 132 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const rootHierarchy = d3.hierarchy<TopoNode>(topoData);
    const treeLayout = d3.tree<TopoNode>().size([innerH, innerW]);
    const treeRoot = treeLayout(rootHierarchy);

    const colorScale = getOverlayScale(overlayMetric);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const linkGen = d3
      .linkHorizontal<d3.HierarchyPointLink<TopoNode>, d3.HierarchyPointNode<TopoNode>>()
      .x((d) => d.y)
      .y((d) => d.x);

    // Curved links encoded by Signal Intensity / Overlay Metric
    g.selectAll('path.topo-link')
      .data(treeRoot.links())
      .enter()
      .append('path')
      .attr('class', 'topo-link')
      .attr('fill', 'none')
      .attr('d', (l) => linkGen(l) ?? '')
      .attr('stroke', (l) => {
        const target = l.target.data;
        if (target.kind === 'domain' && target.name === selectedDomainName) {
          return colorScale(Math.max(45, target.metricVal));
        }
        return target.metricVal >= 55 ? colorScale(target.metricVal) : '#cfc9bc';
      })
      .attr('stroke-width', (l) => {
        const val = l.target.data.metricVal;
        return l.target.data.name === selectedDomainName ? 2.6 : 1 + (val / 100) * 1.8;
      })
      .attr('stroke-opacity', (l) =>
        l.target.data.kind === 'domain' && l.target.data.name === selectedDomainName ? 0.95 : 0.72,
      );

    // Nodes
    const nodeGroups = g
      .selectAll('g.topo-node')
      .data(treeRoot.descendants())
      .enter()
      .append('g')
      .attr('class', 'topo-node')
      .attr('data-testid', (d) => `topo-node-${d.data.id}`)
      .attr('transform', (d) => `translate(${d.y},${d.x})`)
      .style('cursor', (d) => (d.data.kind === 'root' ? 'default' : 'pointer'))
      .on('click', (_evt, d) => {
        if (d.data.kind === 'domain') {
          handleDomainSelect(d.data.name, null);
        } else if (d.data.kind === 'subsector' && d.data.macroDomain) {
          handleDomainSelect(d.data.macroDomain, d.data.name);
        }
      });

    nodeGroups
      .append('circle')
      .attr('r', (d) => {
        if (d.data.kind === 'root') return 9;
        if (d.data.kind === 'domain') {
          return Math.max(6, Math.min(12, 5 + Math.sqrt(d.data.companyCount) * 0.2));
        }
        return Math.max(4.5, Math.min(8, 3.8 + Math.sqrt(d.data.companyCount) * 0.18));
      })
      .attr('fill', (d) =>
        d.data.kind === 'root' ? '#121212' : colorScale(d.data.metricVal),
      )
      .attr('stroke', (d) => {
        if (d.data.kind === 'domain' && d.data.name === selectedDomainName) return '#121212';
        if (d.data.kind === 'subsector' && d.data.name === selectedSubSectorName) return '#e3120b';
        return '#121212';
      })
      .attr('stroke-width', (d) =>
        d.data.name === selectedDomainName || d.data.name === selectedSubSectorName ? 2.2 : 1,
      );

    nodeGroups
      .append('text')
      .attr('x', (d) => (d.data.kind === 'root' ? -14 : d.children ? -13 : 12))
      .attr('y', 4)
      .attr('text-anchor', (d) => (d.data.kind === 'root' || d.children ? 'end' : 'start'))
      .attr('font-size', (d) => (d.data.kind === 'domain' ? 11.5 : 10.5))
      .attr('font-weight', (d) =>
        d.data.name === selectedDomainName || d.data.name === selectedSubSectorName ? 700 : 500,
      )
      .attr('fill', (d) =>
        d.data.name === selectedDomainName || d.data.name === selectedSubSectorName
          ? '#e3120b'
          : '#121212',
      )
      .text((d) => {
        if (d.data.kind === 'root') return d.data.name;
        const maxLen = d.data.kind === 'domain' ? 13 : 15;
        return `${truncateLabel(d.data.name, maxLen)} (${d.data.companyCount})`;
      });
  }, [vizMode, knowledgeRoot, overlayMetric, selectedDomainName, selectedSubSectorName]);

  const legendStops = useMemo(() => {
    const scale = getOverlayScale(overlayMetric);
    return [0, 25, 50, 75, 100].map((v) => ({ value: v, color: scale(v) }));
  }, [overlayMetric]);

  const metricLabel =
    overlayMetric === 'bm_coverage'
      ? 'BM-DNA 覆盖率 (%)'
      : overlayMetric === 'evidence_gap'
        ? '证据缺口压力 (0–100)'
        : '近期信号热度 (0–100)';

  const inspectorSignals = activeSubSector
    ? activeSubSector.recentSignals
    : activeDomainRow?.recentSignals ?? [];

  const inspectorCompanies = activeSubSector
    ? activeSubSector.topCompanies
    : (activeDomainRow?.subSectors ?? [])
        .flatMap((s) => s.topCompanies)
        .slice(0, 6);

  return (
    <section
      data-testid="d3-signal-knowledge-map"
      className="border border-[#121212] bg-white"
    >
      {/* Top Structural Diagnostics & Header Strip */}
      <div className="px-5 py-4 bg-[#faf9f6] border-b border-[#e5e2dc] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#e3120b]">
              D3 信号热度热力叠加与知识结构化体系重构
            </p>
            <h2
              className={`font-editorial font-bold text-[#121212] ${
                compactHeader ? 'text-xl' : 'text-2xl'
              }`}
            >
              宏观知识域信号强度热力图与结构化知识图谱
            </h2>
            <p className="text-xs text-[#555555] max-w-3xl leading-relaxed">
              基于指数时间衰减权重（21 天半衰期 × 信号优先级加权）实时计算 {diagnostics.totalMacroDomains} 大宏观域与 {diagnostics.totalAtomicSubSectors} 个原子赛道的最新研究信号热度，并支持叠加 BM-DNA 覆盖率与证据缺口压力诊断。
            </p>
          </div>

          {/* Primary D3 Viz Mode Switcher */}
          <div
            role="tablist"
            aria-label="可视化模式切换"
            className="inline-flex border border-[#121212] bg-white shrink-0 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={vizMode === 'heatmap'}
              data-testid="signal-viz-heatmap"
              onClick={() => setVizMode('heatmap')}
              className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                vizMode === 'heatmap'
                  ? 'bg-[#121212] text-white'
                  : 'text-[#121212] hover:bg-[#f5f3ee]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              信号热度矩阵
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={vizMode === 'treemap'}
              data-testid="signal-viz-treemap"
              onClick={() => setVizMode('treemap')}
              className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap border-l border-[#121212] cursor-pointer transition-colors ${
                vizMode === 'treemap'
                  ? 'bg-[#121212] text-white'
                  : 'text-[#121212] hover:bg-[#f5f3ee]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              知识全景图谱
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={vizMode === 'topology'}
              data-testid="signal-viz-topology"
              onClick={() => setVizMode('topology')}
              className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap border-l border-[#121212] cursor-pointer transition-colors ${
                vizMode === 'topology'
                  ? 'bg-[#121212] text-white'
                  : 'text-[#121212] hover:bg-[#f5f3ee]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              体系拓扑图
            </button>
          </div>
        </div>

        {/* 4-Column Structural Reconstruction Diagnostics Strip */}
        <div
          data-testid="knowledge-reconstruction-strip"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#e5e2dc]"
        >
          <div>
            <p className="text-[11px] text-[#666666]">知识体系拓扑收口</p>
            <p className="font-data tabular-nums text-lg font-bold text-[#121212]">
              {diagnostics.totalMacroDomains} 域 × {diagnostics.totalAtomicSubSectors} 赛道
            </p>
            <p className="text-[11px] text-[#666666]">
              结构平衡熵 <span className="font-data font-semibold text-[#0f6e6a]">{diagnostics.balanceEntropyPct}%</span> · 覆盖 {diagnostics.totalCompanies.toLocaleString()} 家
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[#666666]">最热信号宏观域</p>
            <p className="text-sm font-bold text-[#e3120b] truncate mt-0.5">
              {matrix.hottestDomainName ?? '当前窗口暂无信号'}
            </p>
            <p className="text-[11px] text-[#666666] font-data tabular-nums">
              热度指数 {matrix.hottestIntensityScore}/100 · 命中 {matrix.totalMatchedSignals} 条最新信号
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[#666666]">BM-DNA 结构完整度</p>
            <p className="font-data tabular-nums text-lg font-bold text-[#0f6e6a]">
              {diagnostics.structuralCoverageIndex}%
            </p>
            <p className="text-[11px] text-[#666666] font-data tabular-nums">
              RAG 重归类 {diagnostics.reclusteredCount} 家 · 手动重挂 {diagnostics.reparentedSubSectorCount} 项
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[#666666]">优先补采缺口赛道</p>
            {diagnostics.priorityGapSubSectors[0] ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleDomainSelect(
                      diagnostics.priorityGapSubSectors[0].macroDomain,
                      diagnostics.priorityGapSubSectors[0].subSector,
                    )
                  }
                  className="text-left text-sm font-bold text-[#b45f06] hover:underline truncate block w-full mt-0.5 cursor-pointer"
                >
                  {diagnostics.priorityGapSubSectors[0].subSector}
                </button>
                <p className="text-[11px] text-[#666666] font-data tabular-nums">
                  BM 覆盖 {diagnostics.priorityGapSubSectors[0].avgBmCoveragePct}% · 热度 {diagnostics.priorityGapSubSectors[0].intensityScore}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#666666] mt-1">暂无显著缺口</p>
            )}
          </div>
        </div>
      </div>

      {/* Controls Toolbar: Window, Signal Type, Overlay Layer & Legend */}
      <div className="px-5 py-3 border-b border-[#e5e2dc] bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Time Window Filter */}
          <div className="inline-flex items-center gap-1" role="group" aria-label="信号时间窗口">
            <span className="text-[11px] text-[#666666] mr-1">窗口</span>
            {(
              [
                { id: '30d', label: '近30天' },
                { id: '90d', label: '近90天' },
                { id: '180d', label: '近180天' },
                { id: 'ALL', label: '全量' },
              ] as Array<{ id: SignalWindowKey; label: string }>
            ).map((w) => (
              <button
                key={w.id}
                type="button"
                data-testid={`signal-window-${w.id}`}
                onClick={() => setWindowKey(w.id)}
                className={`px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  windowKey === w.id
                    ? 'bg-[#121212] text-white'
                    : 'bg-[#f5f3ee] text-[#444444] hover:text-[#121212]'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          {/* Signal Type Filter */}
          <div className="inline-flex items-center gap-1" role="group" aria-label="信号类型筛选">
            <span className="text-[11px] text-[#666666] mr-1">类型</span>
            {(
              [
                { id: 'ALL', label: '全部' },
                { id: 'FUNDING', label: '融资' },
                { id: 'PRODUCT_LAUNCH', label: '产品' },
                { id: 'PRICING_CHANGE', label: '定价' },
                { id: 'PARTNERSHIP', label: '合作' },
              ] as Array<{ id: SignalTypeFilter; label: string }>
            ).map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                data-testid={`signal-type-${tItem.id}`}
                onClick={() => setSignalTypeFilter(tItem.id)}
                className={`px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  signalTypeFilter === tItem.id
                    ? 'bg-[#e3120b] text-white'
                    : 'bg-[#f5f3ee] text-[#444444] hover:text-[#121212]'
                }`}
              >
                {tItem.label}
              </button>
            ))}
          </div>

          {/* Overlay Metric Switch (Treemap / Topology) */}
          {vizMode !== 'heatmap' && (
            <div className="inline-flex items-center gap-1" role="group" aria-label="图谱叠加图层">
              <span className="text-[11px] text-[#666666] mr-1">叠加层</span>
              {(
                [
                  { id: 'signal_intensity', label: '信号热度' },
                  { id: 'bm_coverage', label: 'BM 覆盖' },
                  { id: 'evidence_gap', label: '证据缺口' },
                ] as Array<{ id: KnowledgeOverlayMetric; label: string }>
              ).map((ov) => (
                <button
                  key={ov.id}
                  type="button"
                  data-testid={`overlay-metric-${ov.id}`}
                  onClick={() => setOverlayMetric(ov.id)}
                  className={`px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    overlayMetric === ov.id
                      ? 'bg-[#0f6e6a] text-white'
                      : 'bg-[#f5f3ee] text-[#444444] hover:text-[#121212]'
                  }`}
                >
                  {ov.label}
                </button>
              ))}
            </div>
          )}

          {vizMode === 'heatmap' && (
            <button
              type="button"
              onClick={() => setSortByIntensity((v) => !v)}
              className="px-2 py-1 text-xs font-medium border border-[#d8d5ce] text-[#444444] hover:border-[#121212] hover:text-[#121212] whitespace-nowrap cursor-pointer"
            >
              排序：{sortByIntensity ? '按信号热度降序' : '按标准行业序'}
            </button>
          )}
        </div>

        {/* D3 Continuous Heat Ramp Legend */}
        <div className="flex items-center gap-2 text-[11px] text-[#555555] font-data tabular-nums">
          <span>{vizMode === 'heatmap' ? '信号热度 (0–100)' : metricLabel}</span>
          <div className="flex items-center">
            {legendStops.map((st) => (
              <span
                key={st.value}
                title={`${st.value}`}
                className="inline-block w-5 h-2.5 border-y border-[#d8d5ce] first:border-l last:border-r"
                style={{ backgroundColor: st.color }}
              />
            ))}
          </div>
          <span>高</span>
        </div>
      </div>

      {/* Main Split Canvas: Left 8-Col D3 SVG + Right 4-Col Interactive Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-8 p-4 sm:p-5 border-b xl:border-b-0 xl:border-r border-[#e5e2dc] space-y-3">
          {/* Interactive Hover Readout Strip (Zero-jitter live tooltip) */}
          <div className="min-h-[24px] flex flex-wrap items-center justify-between gap-2 text-xs text-[#555555]">
            {vizMode === 'heatmap' && hoveredCell ? (
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-[#121212]">{hoveredCell.domainName}</strong>
                <span aria-hidden="true">·</span>
                <span>{hoveredCell.bucketLabelZh}</span>
                <span aria-hidden="true">·</span>
                <span className="font-data font-semibold text-[#e3120b]">
                  {hoveredCell.count} 条信号（加权 {hoveredCell.weightedScore}）
                </span>
                {hoveredCell.topSignals[0] && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="truncate max-w-[320px] text-[#333333]">
                      {hoveredCell.topSignals[0].companyName}：{hoveredCell.topSignals[0].title}
                    </span>
                  </>
                )}
              </div>
            ) : vizMode === 'treemap' && hoveredTile ? (
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-[#121212]">{hoveredTile.name}</strong>
                <span aria-hidden="true">/</span>
                <span>{hoveredTile.macroDomain}</span>
                <span aria-hidden="true">·</span>
                <span className="font-data tabular-nums text-[#121212]">
                  {hoveredTile.companyCount} 家企业
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-data font-semibold text-[#e3120b]">
                  {metricLabel.split(' ')[0]} {hoveredTile.metricVal}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-data text-[#0f6e6a]">
                  BM {hoveredTile.avgBmCoveragePct}%
                </span>
              </div>
            ) : (
              <span>
                {vizMode === 'heatmap'
                  ? `点击任意宏观域行或热力单元格，在右侧查看最新研究信号与结构化赛道拆解（基准日 ${matrix.referenceDateIso}）`
                  : vizMode === 'treemap'
                    ? '面积代表企业数量，热力颜色代表当前叠加维度；点击任意一级域或原子赛道下钻详情'
                    : '点击任意一级宏观域节点展开其下属原子赛道，连线粗细与着色编码信号强度'}
              </span>
            )}
          </div>

          {/* D3 Responsive SVG Stage */}
          <div className="w-full overflow-x-auto">
            {vizMode === 'heatmap' && (
              <svg
                ref={heatmapSvgRef}
                data-testid="d3-signal-heatmap-svg"
                className="w-full min-w-[660px] h-auto block"
              />
            )}
            {vizMode === 'treemap' && (
              <svg
                ref={treemapSvgRef}
                data-testid="d3-knowledge-treemap-svg"
                className="w-full min-w-[660px] h-auto block"
              />
            )}
            {vizMode === 'topology' && (
              <svg
                ref={topologySvgRef}
                data-testid="d3-knowledge-topology-svg"
                className="w-full min-w-[660px] h-auto block"
              />
            )}
          </div>
        </div>

        {/* Right 4-Col Structural Knowledge & Incoming Signals Inspector */}
        <aside
          data-testid="signal-map-inspector"
          className="xl:col-span-4 p-5 bg-[#fcfbf9] space-y-5"
        >
          {activeDomainRow ? (
            <>
              <div className="space-y-1.5 pb-3 border-b border-[#e5e2dc]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#e3120b]">
                    {activeSubSector ? '原子赛道结构节点' : '宏观知识域焦点'}
                  </span>
                  {activeSubSector && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubSectorName(null)}
                      className="text-[#555555] hover:text-[#121212] underline underline-offset-2 cursor-pointer"
                    >
                      返回宏观域
                    </button>
                  )}
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#121212] leading-snug">
                  {activeSubSector ? activeSubSector.subSector : activeDomainRow.domainName}
                </h3>
                <p className="text-xs text-[#666666] leading-relaxed">
                  {activeSubSector
                    ? `所属一级行业：${activeDomainRow.domainName}`
                    : activeDomainRow.description}
                </p>
              </div>

              {/* Tabular Node KPI Row */}
              <div className="grid grid-cols-3 gap-3 pb-3 border-b border-[#e5e2dc] font-data tabular-nums">
                <div>
                  <span className="text-[11px] text-[#666666] block">热度指数</span>
                  <span className="text-xl font-bold text-[#e3120b]">
                    {activeSubSector
                      ? activeSubSector.intensityScore
                      : activeDomainRow.intensityScore}
                  </span>
                  <span className="text-[10px] text-[#777777]"> /100</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">BM 覆盖</span>
                  <span className="text-xl font-bold text-[#0f6e6a]">
                    {activeSubSector
                      ? activeSubSector.avgBmCoveragePct
                      : activeDomainRow.avgBmCoveragePct}
                    %
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">覆盖公司</span>
                  <span className="text-xl font-bold text-[#121212]">
                    {(activeSubSector
                      ? activeSubSector.companyCount
                      : activeDomainRow.companyCount
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Sub-Sector Quick Selector inside Selected Domain */}
              {!activeSubSector && activeDomainRow.subSectors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#121212] inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#555555]" aria-hidden="true" />
                      域内高热原子赛道 ({activeDomainRow.subSectors.length})
                    </span>
                    <span className="font-data text-[11px] text-[#777777]">热度 / BM</span>
                  </div>
                  <div className="divide-y divide-[#ece8df] border border-[#e5e2dc] bg-white max-h-[168px] overflow-y-auto">
                    {activeDomainRow.subSectors.slice(0, 6).map((sub) => (
                      <button
                        key={sub.subSector}
                        type="button"
                        onClick={() => setSelectedSubSectorName(sub.subSector)}
                        className="w-full px-3 py-2 text-left hover:bg-[#faf8f4] flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="font-medium text-[#121212] truncate">
                          {sub.subSector}
                        </span>
                        <span className="font-data tabular-nums text-[11px] shrink-0 text-[#555555]">
                          <strong className="text-[#e3120b]">{sub.intensityScore}</strong>
                          {' / '}
                          <span className="text-[#0f6e6a]">{sub.avgBmCoveragePct}%</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Incoming Recent Research Signals */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#121212] inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#e3120b]" aria-hidden="true" />
                    近期入库研究信号
                  </span>
                  <span className="font-data text-[11px] text-[#777777]">
                    {inspectorSignals.length} 条精选
                  </span>
                </div>
                {inspectorSignals.length === 0 ? (
                  <p className="text-xs text-[#666666] py-3 border border-dashed border-[#dcd8cf] text-center bg-white">
                    当前筛选窗口内该节点暂无匹配信号，可切换至「全量」或调整类型筛选。
                  </p>
                ) : (
                  <div className="divide-y divide-[#ece8df] border border-[#e5e2dc] bg-white max-h-[195px] overflow-y-auto">
                    {inspectorSignals.slice(0, 5).map((sig) => (
                      <div key={sig.id} className="px-3 py-2 space-y-0.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#666666]">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(sig.companySlug)}
                            className="font-semibold text-[#121212] hover:text-[#e3120b] truncate cursor-pointer"
                          >
                            {sig.companyName || sig.companySlug}
                          </button>
                          <span className="font-data tabular-nums shrink-0">
                            {sig.signalType} · {sig.detectedAt.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-xs text-[#333333] line-clamp-2 leading-snug">
                          {sig.title}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Missing BM Modules / Priority Gap Trigger */}
              {activeSubSector && activeSubSector.topMissingModules.length > 0 && onCollectGap && (
                <div className="p-3 bg-white border border-[#e5e2dc] space-y-1.5">
                  <p className="text-xs font-semibold text-[#b45f06]">
                    高频缺失 BM-DNA 维度：
                    {activeSubSector.topMissingModules
                      .map((m) => BM_MODULE_LABELS[m] ?? m)
                      .join(' · ')}
                  </p>
                  {inspectorCompanies[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        onCollectGap(
                          inspectorCompanies[0].slug,
                          `补采 ${activeSubSector.subSector} 代表企业 ${inspectorCompanies[0].name} 缺失的 ${activeSubSector.topMissingModules
                            .map((m) => BM_MODULE_LABELS[m] ?? m)
                            .join('、')} 证据`,
                        )
                      }
                      className="text-xs font-semibold text-[#e3120b] hover:underline underline-offset-4 cursor-pointer"
                    >
                      定向派发补采至采集入库 →
                    </button>
                  )}
                </div>
              )}

              {/* Cross-Module Drilldown CTAs */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                {onJumpToTree && (
                  <button
                    type="button"
                    data-testid="signal-inspector-jump-tree"
                    onClick={() => onJumpToTree(activeDomainRow.domainName)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#121212] text-white hover:bg-[#e3120b] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    在知识树中展开
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                {onJumpToRag && (
                  <button
                    type="button"
                    data-testid="signal-inspector-jump-rag"
                    onClick={() =>
                      onJumpToRag(
                        `梳理「${
                          activeSubSector ? activeSubSector.subSector : activeDomainRow.domainName
                        }」近期最新融资与产品信号背后的商业模式演进与投资机会`,
                        undefined,
                        activeDomainRow.domainName,
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    发起 RAG 专题研究
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-[#666666]">请选择左侧图谱节点查看详情。</p>
          )}
        </aside>
      </div>
    </section>
  );
};
