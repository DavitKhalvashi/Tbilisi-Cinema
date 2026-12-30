(() => {
  'use strict';
  const { $, places, imagePath, on, select, current } = Cinema;
  // ლოკალური SVG მოიცავს Web Mercator-ის ერთ უწყვეტ მართკუთხედს.
  const bounds = [
    [41.57436130598913, 44.560546875],
    [41.902277040963696, 45],
  ];
  const map = L.map('leaf', {
    minZoom: 10,
    maxZoom: 17,
    zoomSnap: 0.5,
    scrollWheelZoom: false,
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    zoomControl: false,
    zoomAnimation: false,
    attributionControl: false,
    markerZoomAnimation: false,
  });
  L.control.zoom({ zoomInTitle: 'მიახლოება', zoomOutTitle: 'დაშორება' }).addTo(map);
  L.control
    .attribution({ prefix: false })
    .addTo(map)
    .addAttribution(
      '<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · ' +
        '<a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · ' +
        '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>',
    );
  L.imageOverlay('assets/map/tbilisi.svg', bounds, { interactive: false }).addTo(map);
  const pins = L.layerGroup().addTo(map);
  const names = L.layerGroup().addTo(map);
  const point = (p) => [p.lat, p.lng];
  const list = $('#place-list');
  const rows = places.map((p) => {
    const button = document.createElement('button');
    button.innerHTML = `${p.name}<small>${p.address}</small>`;
    button.onclick = () => {
      select('place', p.id, 'map');
      if (matchMedia('(max-width:900px)').matches) $('#leaf').scrollIntoView({ block: 'center' });
    };
    list.append(button);
    return button;
  });
  const empty = document.createElement('p');
  empty.textContent = 'ასეთი ადგილი ვერ მოიძებნა.';
  list.append(empty);
  function search() {
    const query = $('#place-search').value.trim().toLowerCase();
    let count = 0;
    places.forEach((p, i) => {
      rows[i].hidden = ![p.name, p.address, p.story].join(' ').toLowerCase().includes(query);
      if (!rows[i].hidden) count++;
    });
    empty.hidden = count > 0;
    $('#place-count').textContent = count + ' / ' + places.length;
  }
  $('#place-search').oninput = search;
  search();

  function fit() {
    map.closePopup();
    map.fitBounds(places.map(point), { padding: [42, 47], animate: false });
  }
  $('#fit').onclick = () => {
    $('#place-search').value = '';
    search();
    fit();
    draw();
  };
  fit();
  function draw() {
    const state = current();
    if (!state) return;
    pins.clearLayers();
    names.clearLayers();
    for (const [label, lat, lng, min] of CinemaData.districts) {
      if (map.getZoom() >= min)
        L.marker([lat, lng], {
          interactive: false,
          keyboard: false,
          zIndexOffset: -1000,
          icon: L.divIcon({ className: 'district', html: label, iconSize: [120, 20] }),
        }).addTo(names);
    }
    // ერთმანეთთან ახლოს მყოფი პინები ეკრანის პიქსელების მიხედვით ერთიანდება.
    const groups = [];
    for (const p of places) {
      const xy = map.latLngToLayerPoint(point(p));
      const group = groups.find((g) => g.xy.distanceTo(xy) < 38);
      if (group) group.members.push(p);
      else groups.push({ xy, members: [p] });
    }
    for (const { members } of groups) {
      const n = members.length;
      const selected = members.includes(state.place);
      const period = members.some((p) => state.related.some((e) => e.place === p.id));
      const style = selected ? 'selected' : period ? 'period' : '';
      const size = n > 1 ? 34 : selected ? 26 : 21;
      const label = n > 1 ? n + ' ადგილი · მიახლოება' : members[0].name;
      const bounds = L.latLngBounds(members.map(point));
      const marker = L.marker(n > 1 ? bounds.getCenter() : point(members[0]), {
        icon: L.divIcon({
          className: 'spot ' + style + (n > 1 ? '' : ' single'),
          iconSize: [size, size],
          html: n > 1 ? String(n) : '',
        }),
        title: label,
        alt: label,
        zIndexOffset: selected ? 800 : 0,
      }).addTo(pins);
      marker.getElement().setAttribute('aria-label', label);
      marker.bindTooltip(label, { direction: 'top', offset: [0, -14] });
      marker.on('click', () => {
        if (n > 1) {
          map.closePopup();
          map.fitBounds(bounds, { padding: [65, 65], maxZoom: 17, animate: false });
        } else select('place', members[0].id, 'map');
      });
    }
  }
  function focusPlace(state) {
    const { place: p, photo, event } = state;
    map.closePopup();
    const zoom = ['galleria', 'nobility'].includes(p.id) ? 17 : 15.5;
    map.setView(point(p), zoom, { animate: false });
    const info = document.createElement('div');
    info.innerHTML = `
      <img alt="${photo.title}" src="${imagePath(photo)}">
      <h4>${p.name}</h4><small>${p.address} · ${p.status}</small>
      <p>${p.story}</p>
      ${p.approx ? '<small>მიახლოებით · ' + p.approx + '</small>' : ''}
      <a class="coord" target="_blank" rel="noopener" href="${p.locationSource}">${p.lat}° N · ${p.lng}° E</a>
      <div class="popup-links"><a href="#gallery">ფოტოარქივი</a><a href="#timeline">${event.year} · ქრონიკა</a></div>`;
    L.popup({
      maxWidth: Math.min(275, $('#leaf').clientWidth - 66),
      minWidth: 180,
      maxHeight: 355,
      offset: [0, -10],
      autoPanPadding: [15, 20],
      className: 'place-popup',
    })
      .setLatLng(point(p))
      .setContent(info)
      .openOn(map);
    map.getContainer().querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', 'დახურვა');
  }
  map.on('zoomend', draw);
  map.on('resize', draw);
  on('archive:change', (state) => {
    const i = places.indexOf(state.place);
    rows.forEach((button, index) => button.setAttribute('aria-pressed', index === i));
    if (rows[i].hidden) {
      $('#place-search').value = '';
      search();
    }
    const pos = rows[i].getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (pos < 0 || pos + rows[i].offsetHeight > list.clientHeight) list.scrollTop += pos - 40;
    if (state.origin === 'chart' && state.highlight !== null) {
      const period = places.filter((p) => state.related.some((e) => e.place === p.id));
      map.closePopup();
      map.fitBounds(period.map(point), { padding: [48, 48], maxZoom: 15.5, animate: false });
    } else if (state.origin !== 'init') focusPlace(state);
    draw();
  });
  // პირველი მოვლენის არჩევის გარეშეც შესაძლებელია მისი მდებარეობის გახსნა.
  document.querySelectorAll('main a[href="#map"]').forEach((link) => {
    link.addEventListener('click', () => focusPlace(current()));
  });
})();
