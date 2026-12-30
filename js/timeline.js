(() => {
  'use strict';
  const {
    $,
    events,
    types,
    placeById,
    imagePath,
    select,
    on,
    send,
    current,
    centerItem,
    animate,
    pad,
    credit,
  } = Cinema;
  const rail = $('#rail');
  const buttons = events.map((event, i) => {
    const button = document.createElement('button');
    const place = placeById.get(event.place);
    button.innerHTML = `<b>${event.year}</b><i class="dot ${event.type}" style="--tone:${types[event.type].color}"></i>
      <small>${place.name.replace('კავეა · ', '').replace('სათავადაზნაურო თეატრი', 'თეატრი')}</small>`;
    button.title = event.title;
    button.setAttribute(
      'aria-label',
      [event.year, place.name, event.title, types[event.type].title].join(' · '),
    );
    button.onclick = () => select('event', event.id, 'timeline');
    button.onkeydown = (e) => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: events.length - 1 }[e.key];
      if (buttons[next]) {
        e.preventDefault();
        buttons[next].focus({ preventScroll: true });
        buttons[next].click();
      }
    };
    rail.append(button);
    return button;
  });

  function step(delta) {
    const event = events[events.indexOf(current().event) + delta];
    if (event) select('event', event.id, 'timeline');
  }
  $('#time-prev').onclick = () => step(-1);
  $('#time-next').onclick = () => step(1);
  $('#highlight button').onclick = () => select('clear', null, 'timeline');
  $('.story-img').onclick = () => send('archive:zoom');
  on('archive:change', ({ event, place, photo, highlight, related, origin }) => {
    const i = events.indexOf(event);
    buttons.forEach((button, index) => {
      button.classList.toggle('marked', highlight !== null && related.includes(events[index]));
      button.setAttribute('aria-pressed', index === i);
    });
    $('#time-count').textContent = pad(i + 1) + ' / ' + events.length;
    $('#time-prev').disabled = i === 0;
    $('#time-next').disabled = i === events.length - 1;
    $('#highlight').hidden = highlight === null;
    $('#highlight span').textContent = highlight + '-იანი წლები · ' + related.length + ' მოვლენა';
    centerItem(rail, buttons[i]);
    $('#year').textContent = event.year;
    $('#date').textContent = event.date || types[event.type].title;
    $('#event-name').textContent = event.title;
    $('#event-text').textContent = event.text;
    $('#story-map span').textContent = place.name + ' რუკაზე';
    $('#story-image').src = imagePath(photo);
    $('#story-image').alt = photo.title;
    $('#story-image').classList.toggle(
      'crop',
      !['ticket', 'poster', 'october', 'hotel', 'city', 'galleria'].includes(photo.id),
    );
    credit($('#event-source'), event.source);
    if (origin !== 'init') {
      animate($('#story-copy'));
      animate($('#story-image'));
    }
  });
})();
