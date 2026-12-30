(() => {
  'use strict';
  const { $, photos, current, select, on, imagePath, centerItem, animate, credit, swipe, pad } = Cinema;
  const viewer = $('#viewer');
  const thumbs = $('#thumbs');
  const strip = photos.map((photo, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', i + 1 + '. ' + photo.title);
    button.title = photo.title;
    button.innerHTML = `<img loading="lazy" src="${imagePath(photo)}" alt="">`;
    button.onclick = () => select('photo', photo.id, 'gallery');
    thumbs.append(button);
    return button;
  });
  function step(delta) {
    const i = (photos.indexOf(current().photo) + delta + photos.length) % photos.length;
    select('photo', photos[i].id, 'gallery');
  }
  function displayFull() {
    const { photo } = current();
    $('#full-image').src = imagePath(photo);
    $('#full-image').alt = photo.title;
    $('#full-caption').innerHTML = `<strong>${photo.title}</strong>${photo.caption}`;
    animate($('#full-image'));
  }
  function openViewer(compare) {
    $('#full').hidden = compare;
    $('#comparison').hidden = !compare;
    viewer.setAttribute('aria-label', compare ? 'აპოლო მაშინ და ახლა' : current().photo.title);
    if (compare) {
      $('#full-caption').innerHTML =
        '<strong>„აპოლო“ მაშინ და ახლა</strong>გადაადგილე გამყოფი. ფოტოები სხვადასხვა კუთხიდანაა გადაღებული. ძველი ხედი აჩვენებს მიხეილის პროსპექტს, თანამედროვე კი აღმაშენებლის გამზირს. <br>AT.ge · Scan Tbilisi';
      $('#wipe').value = 50;
      $('#wipe').oninput();
    } else displayFull();
    viewer.showModal();
    if (compare) $('#wipe').focus();
  }
  $('#wipe').oninput = () => $('.pair').style.setProperty('--split', $('#wipe').value + '%');
  $('#compare').onclick = () => openViewer(true);
  $('#photo-stage').onclick = () => openViewer(false);
  on('archive:zoom', () => openViewer(false));
  for (const prefix of ['gallery', 'full']) {
    $('#' + prefix + '-prev').onclick = () => step(-1);
    $('#' + prefix + '-next').onclick = () => step(1);
  }
  swipe($('#photo-stage'), step);
  swipe($('#full-image'), step);
  function key(e) {
    if (
      (viewer.open && !$('#comparison').hidden) ||
      e.target.type === 'range' ||
      !['ArrowLeft', 'ArrowRight'].includes(e.key)
    )
      return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
    if (thumbs.contains(e.target)) strip[photos.indexOf(current().photo)].focus({ preventScroll: true });
  }
  $('#gallery').onkeydown = key;
  viewer.onkeydown = key;
  on('archive:change', ({ event, photo, place, origin }) => {
    const i = photos.indexOf(photo);
    strip.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
    centerItem(thumbs, strip[i]);
    $('#photo').src = imagePath(photo);
    $('#photo').alt = photo.title;
    $('#photo-title').textContent = photo.title;
    $('#photo-caption').textContent = photo.caption;
    $('#photo-place').textContent = place.name;
    $('#photo-time').textContent = 'ქრონიკა · ' + event.year;
    $('#photo-count').textContent = pad(i + 1) + ' / ' + photos.length;
    credit($('#photo-source'), photo.source);
    if (origin !== 'init') animate($('#photo'));
    if (viewer.open && !$('#full').hidden) displayFull();
    $('#viewer').setAttribute('aria-label', photo.title);
  });
})();
