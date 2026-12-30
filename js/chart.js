(() => {
  'use strict';
  const { $, events, types, places, placeById, sources, decadeOf, on, select, current } = Cinema;
  const keys = Object.keys(types);
  const groups = d3.group(events, decadeOf);
  // შუალედურ ცარიელ ათწლეულებსაც ვაჩვენებთ, რომ ღერძზე დრო არ შევკუმშოთ.
  const decades = d3.range(d3.min(events, decadeOf), d3.max(events, decadeOf) + 10, 10);
  const rows = decades.map((year) => {
    const items = groups.get(year) || [];
    const counts = d3.rollup(
      items,
      (group) => group.length,
      (e) => e.type,
    );
    return {
      year,
      items,
      total: items.length,
      ...Object.fromEntries(keys.map((k) => [k, counts.get(k) || 0])),
    };
  });
  const summary = (d) => keys.map((k) => types[k].title + ' · ' + d[k]).join(' / ');
  const tip = $('#tip');
  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('role', 'group')
    .attr('aria-label', 'ქრონიკაში შეტანილი მოვლენების რაოდენობა ათწლეულების მიხედვით');
  const height = 330,
    top = 34,
    bottom = height - 48;
  function draw() {
    const width = Math.max(730, $('#chart').clientWidth);
    svg.attr('viewBox', [0, 0, width, height]);
    svg.selectAll('*').remove();
    const x = d3
      .scaleBand()
      .domain(decades)
      .range([36, width - 8])
      .padding(0.24);
    const y = d3
      .scaleLinear()
      .domain([0, d3.max(rows, (d) => d.total)])
      .range([bottom, top]);
    const grid = svg.append('g');
    for (const n of y.ticks(6).filter(Number.isInteger)) {
      grid
        .append('line')
        .attr('x1', 31)
        .attr('x2', width - 5)
        .attr('y1', y(n))
        .attr('y2', y(n))
        .attr('stroke', n === 0 ? '#aaa7a0' : '#ffffff21');
      grid
        .append('text')
        .attr('x', 2)
        .attr('y', y(n) + 5)
        .text(n);
    }
    const stack = d3.stack().keys(keys)(rows);
    for (const layer of stack) {
      svg
        .append('g')
        .attr('fill', types[layer.key].color)
        .selectAll('rect')
        .data(layer)
        .join('rect')
        .attr('x', (d) => x(d.data.year))
        .attr('width', x.bandwidth())
        .attr('y', (d) => y(d[1]))
        .attr('height', (d) => Math.max(0, y(d[0]) - y(d[1]) - 0.9));
    }
    const bars = svg
      .selectAll('.bar')
      .data(rows)
      .join('g')
      .attr('transform', (d) => 'translate(' + (x(d.year) + x.bandwidth() / 2) + ',0)')
      .attr('class', (d) => (d.total ? 'bar' : 'zero'))
      .attr('tabindex', (d) => (d.total ? 0 : null))
      .attr('role', (d) => (d.total ? 'button' : 'img'))
      .attr('aria-label', (d) => d.year + '-იანი წლები · ' + d.total + ' მოვლენა. ' + summary(d));
    bars
      .append('text')
      .attr('class', 'tick')
      .attr('text-anchor', 'middle')
      .attr('y', bottom + 27)
      .text((d) => d.year);
    bars
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', (d) => y(d.total) - 9)
      .text((d) => d.total);
    bars
      .append('rect')
      .attr('class', 'hit')
      .attr('y', 3)
      .attr('height', height - 8)
      .attr('fill', 'transparent')
      .attr('width', x.step() - 3)
      .attr('x', -(x.step() - 3) / 2);
    function show(e, d) {
      tip.innerHTML =
        '<b>' +
        d.year +
        '-იანი წლები</b><br>' +
        (d.total ? summary(d).split(' / ').join('<br>') : 'შერჩევაში ჩანაწერი არ არის');
      tip.hidden = false;
      const mid = x(d.year) + x.bandwidth() / 2;
      tip.style.top = '8px';
      tip.style.left = Math.max(3, Math.min(width - tip.offsetWidth - 3, mid - tip.offsetWidth / 2)) + 'px';
    }
    const hide = () => {
      tip.hidden = true;
    };
    function choose(e, d) {
      hide();
      if (d.total) select('decade', d.year, 'chart');
    }
    bars
      .on('mouseenter focus', show)
      .on('mouseleave blur', hide)
      .on('click', choose)
      .on('keydown', (e, d) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          choose(e, d);
        }
        if (e.key === 'Escape') hide();
      });
    if (current()) update(current());
  }
  function update({ decade, related, event, origin }) {
    svg.selectAll('.bar').attr('aria-pressed', (d) => d.year === decade);
    const n = new Set(related.map((e) => e.place)).size;
    $('#decade-label').textContent = decade + '-იანი წლები';
    $('#decade-summary').textContent = related.length + ' მოვლენა · ' + n + ' ადგილი';
    $('#decade-events').replaceChildren(
      ...related.map((e) => {
        const row = document.createElement('button');
        row.innerHTML = `<i class="dot ${e.type}" style="--tone:${types[e.type].color}"></i><b>${e.year}</b>
        <span>${e.title}<br><small>${placeById.get(e.place).name}</small></span>`;
        row.setAttribute('aria-pressed', e === event);
        row.onclick = () => {
          select('event', e.id, 'results');
          location.hash = 'timeline';
        };
        return row;
      }),
    );
    if (origin !== 'chart') {
      const bar = svg
        .selectAll('.bar')
        .filter((d) => d.year === decade)
        .node();
      const area = $('.chartbox');
      area.scrollLeft +=
        bar.getBoundingClientRect().left - area.getBoundingClientRect().left - area.clientWidth / 2;
    }
  }
  on('archive:change', update);
  draw();
  new ResizeObserver(draw).observe($('#chart'));
  $('#csv').onclick = () => {
    const data = events.map((e) => {
      const p = placeById.get(e.place);
      return {
        წელი: e.year,
        დრო: e.date || '',
        კატეგორია: types[e.type].title,
        მოვლენა: e.title,
        ადგილი: p.name,
        მისამართი: p.address,
        განედი: p.lat,
        გრძედი: p.lng,
        'მიახლოებითი მდებარეობა': p.approx || '',
        'ფუნქცია ან ბოლო ცნობა': p.status,
        წყარო: sources[e.source].url,
      };
    });
    const url = URL.createObjectURL(
      new Blob(['\ufeff' + d3.csvFormat(data)], { type: 'text/csv;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tbilisi-cinema.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
})();
