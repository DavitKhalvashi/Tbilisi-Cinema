(() => {
  'use strict';
  const { $, places, events, photos, types, sources, photoById, pad, imagePath, select, swipe } = Cinema;
  const covers = CinemaData.covers;
  const header = $('#header');
  const menu = $('#menu');
  const navLinks = [...document.querySelectorAll('#nav a')];
  const sections = navLinks.map((link) => $(link.hash));
  function closeMenu() {
    header.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
  menu.onclick = () => menu.setAttribute('aria-expanded', header.classList.toggle('open'));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
  function updateHeader() {
    header.classList.toggle('solid', scrollY > 40);
    const active = sections.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight * 0.33);
    navLinks.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  document.querySelectorAll('.legend').forEach((legend) => {
    legend.innerHTML = Object.entries(types)
      .map(([id, t]) => `<span><i class="dot ${id}" style="--tone:${t.color}"></i>${t.title}</span>`)
      .join('');
  });
  let slide = 0;
  $('#cover-total').textContent = pad(covers.length);
  const backgrounds = covers.map(([id], i) => {
    if (i === 0) return $('.cover');
    const img = new Image();
    img.className = 'cover';
    img.src = imagePath(photoById.get(id));
    img.alt = photoById.get(id).title;
    $('#backdrop').append(img);
    return img;
  });
  function move(delta) {
    slide = (slide + delta + covers.length) % covers.length;
    const [, title, desc] = covers[slide];
    backgrounds.forEach((image, i) => {
      image.classList.toggle('active', slide === i);
      image.setAttribute('aria-hidden', slide !== i);
    });
    $('#cover-text').innerHTML = title + '<small>' + desc + '</small>';
    $('#cover-page').textContent = pad(slide + 1);
    $('.meter i').style.width = ((slide + 1) / covers.length) * 100 + '%';
    $('#credit').setAttribute('aria-label', title + ' · ფოტოარქივში ნახვა');
  }
  $('#cover-prev').onclick = () => move(-1);
  $('#cover-next').onclick = () => move(1);
  $('#home').onkeydown = (e) => {
    if (e.key === 'ArrowLeft') move(-1);
    if (e.key === 'ArrowRight') move(1);
  };
  swipe($('#home'), move);
  move(0);
  $('#credit').onclick = () => {
    select('photo', covers[slide][0], 'cover');
    location.hash = 'gallery';
  };
  $('#start').onclick = () => select('event', events[0].id, 'start');
  document.querySelectorAll('.open-info').forEach(
    (button) =>
      (button.onclick = () => {
        $('#about').showModal();
        $('#about').scrollTop = 0;
      }),
  );
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  });
  $('#about-count').textContent =
    `შერჩეულია ${places.length} ადგილი, ${events.length} მოვლენა და ${photos.length} ვიზუალური მასალა. ქრონიკა 1896–2026 წლებს მოიცავს. გრაფიკზე დათვლილია ამ შერჩევის ამბები.`;
  for (const { url, title } of Object.values(sources)) {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${url}" target="_blank" rel="noopener">${title}</a>`;
    $('#references').append(li);
  }

  // ხანმოკლე მექანიკური დარტყმები და დაბალი ხმაური, მუსიკის გარეშე.
  // აუდიო მხოლოდ მომხმარებლის დაჭერის შემდეგ იქმნება.
  let audio;
  function projector() {
    const ctx = new AudioContext();
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    let motor = 0;
    for (let i = 0; i < length; i++) {
      const t = i / ctx.sampleRate;
      const noise = Math.random() * 2 - 1;
      const phase = (t * 24) % 1;
      motor = motor * 0.965 + noise * 0.035;
      const click = Math.exp(-phase * 38) + 0.5 * Math.exp(-Math.abs(phase - 0.34) * 55);
      channel[i] = motor * 0.22 + noise * (0.008 + click * 0.075);
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3400;
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter).connect(ctx.destination);
    source.start();
    return ctx;
  }
  const sound = $('#audio');
  if (!window.AudioContext) sound.hidden = true;
  sound.onclick = async () => {
    try {
      audio ??= projector();
      const enable = sound.getAttribute('aria-pressed') !== 'true';
      if (enable) await audio.resume();
      else await audio.suspend();
      sound.setAttribute('aria-pressed', enable);
      sound.title = enable ? 'ხმის გამორთვა' : 'პროექტორის ხმის ჩართვა';
    } catch {
      sound.hidden = true;
    }
  };
  select('event', events[0].id, 'init');
})();
