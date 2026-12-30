// ყოველი კომპონენტი ცვლილებას ითხოვს მოვლენის გაგზავნით.
// მხოლოდ ეს მოდული ცვლის მდგომარეობას და ახალ არჩევანს ყველას ატყობინებს.
window.Cinema = (() => {
  'use strict';
  const { places, events, photos, sources, types } = CinemaData;
  const $ = (selector) => document.querySelector(selector);
  const index = (rows) => new Map(rows.map((row) => [row.id, row]));
  const placeById = index(places),
    eventById = index(events),
    photoById = index(photos);
  const decadeOf = (event) => Math.floor(event.year / 10) * 10;
  const imagePath = (photo) => 'assets/images/' + photo.file;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (number) => String(number).padStart(2, '0');
  const bus = new EventTarget();
  let state;

  function send(name, detail) {
    bus.dispatchEvent(new CustomEvent(name, { detail }));
  }
  function on(name, callback) {
    bus.addEventListener(name, (e) => callback(e.detail));
  }
  function select(kind, id, origin) {
    send('archive:select', { kind, id, origin });
  }

  on('archive:select', ({ kind, id, origin }) => {
    let event,
      photo,
      highlight = state?.highlight ?? null;
    switch (kind) {
      case 'event':
        event = eventById.get(id);
        break;
      case 'place':
        // ვირჩევთ იმავე ათწლეულის ამბავს, თუ ასეთი არსებობს.
        const related = events.filter((item) => item.place === id);
        event =
          related.find((item) => item === state.event) ||
          related.find((item) => decadeOf(item) === state.decade) ||
          related[0];
        break;
      case 'photo':
        photo = photoById.get(id);
        event = eventById.get(photo?.event);
        break;
      case 'decade':
        event = events.find((item) => decadeOf(item) === id);
        highlight = id;
        break;
      case 'clear':
        ({ event, photo } = state);
        highlight = null;
        break;
    }
    if (!event) return;
    const decade = decadeOf(event);
    if (highlight !== decade) highlight = null;
    state = Object.freeze({
      event,
      decade,
      highlight,
      origin,
      place: placeById.get(event.place),
      photo: photo || photoById.get(event.photo),
      related: events.filter((item) => decadeOf(item) === decade),
    });
    send('archive:change', state);
  });

  function centerItem(container, item) {
    const offset = item.getBoundingClientRect().left - container.getBoundingClientRect().left;
    container.scrollTo({
      left: container.scrollLeft + offset - (container.clientWidth - item.offsetWidth) / 2,
      behavior: reduced.matches ? 'instant' : 'smooth',
    });
  }
  function animate(element) {
    if (!reduced.matches && element.animate) {
      element.animate([{ opacity: 0.32 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }
  }
  function credit(element, key) {
    element.href = sources[key].url;
    element.textContent = sources[key].title;
  }
  function swipe(element, step) {
    let start;
    element.addEventListener(
      'touchstart',
      (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true },
    );
    element.addEventListener(
      'touchend',
      (e) => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
        start = null;
      },
      { passive: true },
    );
  }
  return {
    $,
    places,
    events,
    photos,
    sources,
    types,
    placeById,
    eventById,
    photoById,
    decadeOf,
    imagePath,
    pad,
    reduced,
    on,
    send,
    select,
    current: () => state,
    centerItem,
    animate,
    credit,
    swipe,
  };
})();
