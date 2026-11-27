/* SHIELD — Graph Visualization (D3.js) */
'use strict';

function initGraph(containerId, data, onNodeClick) {
  const container = document.getElementById(containerId);
  if (!container || typeof d3 === 'undefined') return;

  container.innerHTML = '';
  const W = container.clientWidth || 900;
  const H = container.clientHeight || 600;

  const svg = d3.select(`#${containerId}`)
    .append('svg')
    .attr('width', W).attr('height', H);

  // defs: glow filter
  const defs = svg.append('defs');
  ['cyan','red','green','amber','violet'].forEach(c => {
    const f = defs.append('filter').attr('id', `glow-${c}`);
    f.append('feGaussianBlur').attr('stdDeviation', 4).attr('result', 'blur');
    const fM = f.append('feMerge');
    fM.append('feMergeNode').attr('in', 'blur');
    fM.append('feMergeNode').attr('in', 'SourceGraphic');
  });

  const colorMap = {
    clean: '#10b981', fraud: '#ef4444', suspect: '#f59e0b',
    cluster: '#ef4444', device: '#7c3aed'
  };

  const simulation = d3.forceSimulation(data.nodes)
    .force('link', d3.forceLink(data.links).id(d => d.id).distance(d => 110 - d.strength * 40))
    .force('charge', d3.forceManyBody().strength(-280))
    .force('center', d3.forceCenter(W / 2, H / 2))
    .force('collision', d3.forceCollide(32));

  // Links
  const link = svg.append('g').selectAll('line')
    .data(data.links).join('line')
    .attr('stroke', d => d.strength > 0.8 ? 'rgba(239,68,68,0.5)' : 'rgba(100,120,180,0.3)')
    .attr('stroke-width', d => Math.max(1, d.strength * 3))
    .attr('stroke-dasharray', d => d.strength < 0.6 ? '4,4' : null);

  // Link labels
  const linkLabel = svg.append('g').selectAll('text')
    .data(data.links).join('text')
    .attr('fill', 'rgba(148,163,184,0.6)')
    .attr('font-size', '9px')
    .attr('font-family', 'JetBrains Mono, monospace')
    .attr('text-anchor', 'middle')
    .text(d => d.label);

  // Node groups
  const node = svg.append('g').selectAll('g')
    .data(data.nodes).join('g')
    .attr('cursor', 'pointer')
    .call(d3.drag()
      .on('start', (event, d) => { if (!event.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
      .on('end', (event, d) => { if (!event.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
    )
    .on('click', (event, d) => { if (onNodeClick) onNodeClick(d); });

  // Outer ring for fraud/cluster
  node.filter(d => d.group === 'fraud' || d.group === 'cluster')
    .append('circle')
    .attr('r', d => d.group === 'cluster' ? 32 : 22)
    .attr('fill', 'none')
    .attr('stroke', 'rgba(239,68,68,0.3)')
    .attr('stroke-width', 1)
    .attr('stroke-dasharray', '4,3')
    .style('animation', 'spin-slow 8s linear infinite');

  // Main circle
  node.append('circle')
    .attr('r', d => d.group === 'cluster' ? 26 : d.group === 'device' ? 20 : 18)
    .attr('fill', d => {
      const c = colorMap[d.group] || '#94a3b8';
      return `${c}22`;
    })
    .attr('stroke', d => colorMap[d.group] || '#94a3b8')
    .attr('stroke-width', d => d.group === 'cluster' ? 3 : 2)
    .attr('filter', d => d.group === 'fraud' || d.group === 'cluster' ? 'url(#glow-red)' : d.group === 'clean' ? 'url(#glow-green)' : '');

  // Icon text
  const iconMap = { clean: '✓', fraud: '⚠', suspect: '?', cluster: '☠', device: '📱' };
  node.append('text')
    .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
    .attr('font-size', d => d.group === 'cluster' ? '16px' : '12px')
    .text(d => iconMap[d.group] || '●');

  // Label
  node.append('text')
    .attr('text-anchor', 'middle').attr('dy', d => (d.group === 'cluster' ? 36 : 28))
    .attr('fill', d => colorMap[d.group] || '#94a3b8')
    .attr('font-size', '10px')
    .attr('font-family', 'JetBrains Mono, monospace')
    .attr('font-weight', '600')
    .text(d => d.label.length > 14 ? d.label.slice(0, 13) + '…' : d.label);

  // Risk score badge
  node.filter(d => d.group !== 'cluster' && d.group !== 'device')
    .append('text')
    .attr('text-anchor', 'middle').attr('dy', d => 42)
    .attr('fill', 'rgba(148,163,184,0.7)')
    .attr('font-size', '9px')
    .attr('font-family', 'JetBrains Mono, monospace')
    .text(d => `risk: ${d.risk}`);

  // Tick
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    linkLabel
      .attr('x', d => (d.source.x + d.target.x) / 2)
      .attr('y', d => (d.source.y + d.target.y) / 2);
    node.attr('transform', d => `translate(${Math.max(30, Math.min(W-30, d.x))},${Math.max(30, Math.min(H-30, d.y))})`);
  });

  // Zoom
  svg.call(d3.zoom()
    .scaleExtent([0.4, 3])
    .on('zoom', (event) => {
      svg.selectAll('g').attr('transform', event.transform);
    }));

  return simulation;
}

window.initGraph = initGraph;
