{
  const skins = { night: SkinNight, day: SkinDay };
  const two = LINES.near[1];
  const arrived = (phone, extra) => {
    phone.anchor = { k: 10, i: two.stops.indexOf('성수') };
    return { line: two, led: '지난 역 뚝섬', pos: 10 * Motion.SPACING, ...extra };
  };
  const stills = [
    () => ({ screen: 'range' }),
    () => ({ screen: 'line', line: two, shown: two, train: 0.62, wash: 0.8 }),
    () => ({ screen: 'pass', line: two, wash: 1, train: 1, trainDoor: 1, hand: 0.5 }),
    (p) => arrived(p, { screen: 'ride', pos: 10 * Motion.SPACING - 64, v: 90, lean: 0.03 }),
    (p) => arrived(p, { screen: 'arrive', door: 1, cam: 1 }),
  ];

  const fit = () => document.documentElement.style.setProperty('--fit', Math.min(1, Math.min(innerWidth, screen.width) / 390));
  addEventListener('resize', fit);
  fit();

  window.phones = {};
  for (const el of document.querySelectorAll('[data-play]')) phones[el.dataset.play] = new Phone(el, skins[el.dataset.play]);
  for (const row of document.querySelectorAll('[data-stills]')) {
    for (const still of stills) new Phone(row.appendChild(document.createElement('div')), skins[row.dataset.stills], still);
  }
}
