(() => {
  'use strict';
  const root = document.querySelector('.art-viewer');
  if (!root || !window.HTMLDialogElement) return;
  const find = selector => root.querySelector(selector);
  const fallback = find('.av-stage');
  const stage = document.createElement('button');
  stage.type = 'button';
  stage.className = 'av-stage';
  stage.setAttribute('aria-haspopup','dialog');
  stage.append(...fallback.children);
  fallback.replaceWith(stage);
  const lens = find('.av-lens');
  const original = stage.querySelector('img');
  const originalRatio = Number(original.getAttribute('width')) / Number(original.getAttribute('height'));
  root.classList.toggle('av-portrait', originalRatio < 1);
  const thumbs = [...find('.av-thumbs').children];
  const {width, height} = root.dataset;
  const dimensions = width + '″ W × ' + height + '″ H';
  const slides = thumbs.map((button, i) => {
    const scene = document.createElement('span');
    scene.className = 'av-scene';
    const image = button.querySelector('img');
    scene.append(image);
    const {label, span, inches, center, reference} = button.dataset;
    if (span) {
      // Reference span is the furniture width in the 1448 px wide scene.
      // Keep the photograph intact inside a canvas of the measured proportions.
      const mounted = original.cloneNode();
      mounted.alt = '';
      mounted.className = 'av-mounted';
      const [x, y] = center.split(',');
      const unit = span / inches / 1448 * 100;
      Object.assign(mounted.style, {
        left: x + '%', top: y + '%', width: width * unit + '%',
        height: height * unit * 4 / 3 + '%'
      });
      scene.append(mounted);
    }
    button.append(scene);
    button.title = label;
    const main = scene.cloneNode(true);
    if (!i) {
      main.replaceChildren(original);
      main.style.aspectRatio = String(originalRatio);
    }
    return {scene: main, label, reference};
  });

  const modal = document.createElement('dialog');
  modal.className = 'av-dialog';
  modal.setAttribute('aria-label', 'Enlarged artwork photos');
  modal.innerHTML = '<div class="av-top"><span></span><button type="button" aria-label="Close viewer" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg></button></div>' +
    '<div class="av-canvas" tabindex="0" aria-label="Click to zoom. Drag or use the arrow keys to pan."></div>' +
    '<div class="av-tools"><div class="av-status" role="status" aria-atomic="true"></div>' +
    '<div class="av-zoom"><button type="button" aria-label="Zoom out">−</button><span aria-live="polite"></span><button type="button" aria-label="Zoom in">+</button></div></div>';
  const canvas = modal.querySelector('.av-canvas');
  const tools = modal.querySelector('.av-tools');
  const [minus, plus] = tools.querySelectorAll('button');
  const zoomTools = tools.querySelector('.av-zoom');
  const level = zoomTools.querySelector('span');
  modal.querySelector('.av-top span').textContent = document.querySelector('h1').textContent;
  modal.querySelector('.av-top button').onclick = () => modal.close();
  tools.append(find('.av-arrows').cloneNode(true));
  document.body.append(modal);

  const clamp = (v, limit) => Math.min(limit, Math.max(-limit, v));
  let index = 0, zoom = 1, panX = 0, panY = 0;
  function render() {
    if (!modal.open) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = index === 0 ? originalRatio : 4 / 3;
    const fit = Math.min(w, h * ratio);
    panX = clamp(panX, Math.max(0, (fit * zoom - w) / 2));
    panY = clamp(panY, Math.max(0, (fit / ratio * zoom - h) / 2));
    Object.assign(canvas.firstElementChild.style, {
      width: fit + 'px', height: fit / ratio + 'px',
      transform: 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')'
    });
    canvas.classList.toggle('zoomed', zoom > 1);
    level.textContent = Math.round(100 * zoom) + '%';
    minus.disabled = zoom <= 1;
    plus.disabled = zoom >= 4;
  }
  function magnify(value, x = 0, y = 0) {
    const next = index === 0 ? Math.max(1, Math.min(4, value)) : 1;
    panX = x + (panX - x) * next / zoom;
    panY = y + (panY - y) * next / zoom;
    zoom = next;
    render();
  }
  minus.onclick = () => magnify(zoom - .5);
  plus.onclick = () => magnify(zoom + .5);
  window.addEventListener('resize', render);

  function show(n) {
    index = (n + slides.length) % slides.length;
    const {scene, label, reference} = slides[index];
    stage.querySelector(':scope > .av-scene')?.remove();
    stage.prepend(scene);
    const isOriginal = index === 0;
    stage.classList.toggle('room', !isOriginal);
    stage.setAttribute('aria-label', isOriginal ? 'Enlarge original painting' : 'View full scene: ' + label);
    canvas.classList.toggle('room', !isOriginal);
    canvas.setAttribute('aria-label', isOriginal ? 'Click to zoom. Drag or use the arrow keys to pan.' : label + ' simulation');
    zoomTools.hidden = !isOriginal;
    lens.classList.remove('active');
    lens.replaceChildren();
    if (isOriginal) lens.append(scene.cloneNode(true));
    thumbs.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
    for (const status of [find('.av-status'),tools.querySelector('.av-status')]) {
      const number = document.createElement('span');
      number.className = 'av-number';
      number.textContent = (index + 1) + ' / ' + slides.length;
      const text = document.createElement('span');
      text.textContent = label;
      const info = document.createElement('small');
      info.textContent = reference ? 'Simulated view · ' + reference : dimensions;
      text.append(info);
      if (reference) text.append(Object.assign(document.createElement('small'),{textContent: dimensions + ' · Approx. scale'}));
      status.replaceChildren(number,text);
    }
    if (modal.open) {
      canvas.replaceChildren(scene.cloneNode(true));
      magnify(1);
    }
  }
  thumbs.forEach((button, i) => button.onclick = () => show(i));
  for (const parent of [root,modal]) {
    parent.querySelectorAll('[data-step]').forEach(btn => btn.onclick = () => show(index + Number(btn.dataset.step)));
    parent.addEventListener('keydown', e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const {key} = e;
      if (modal.open && index === 0 && ['+','=','-','0'].includes(key)) magnify(key === '0' ? 1 : zoom + (key === '-' ? -.5 : .5));
      else if (modal.open && e.target === canvas && zoom > 1 && key.startsWith('Arrow')) {
        panX += key === 'ArrowRight' ? -60 : key === 'ArrowLeft' ? 60 : 0;
        panY += key === 'ArrowDown' ? -60 : key === 'ArrowUp' ? 60 : 0;
        render();
      } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        show(index + (key === 'ArrowRight' ? 1 : -1));
        if (thumbs.includes(e.target)) thumbs[index].focus();
      } else return;
      e.preventDefault();
    });
  }

  // A glass follows the pointer, with its center clamped at the edges.
  stage.onpointermove = e => {
    if (index !== 0 || e.pointerType !== 'mouse' || e.buttons || modal.open) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    lens.classList.add('active');
    const r = lens.offsetWidth / 2;
    const left = Math.max(0, Math.min(x-r, rect.width-2*r));
    const top = Math.max(0, Math.min(y-r, rect.height-2*r));
    lens.style.left = left + 'px';
    lens.style.top = top + 'px';
    Object.assign(lens.firstElementChild.style, {
      width: rect.width * 2 + 'px', height: rect.height * 2 + 'px',
      left: -x - left - lens.clientLeft + 'px', top: -y - top - lens.clientTop + 'px'
    });
  };
  stage.onpointerleave = () => lens.classList.remove('active');
  let swiped = false;
  stage.onclick = e => {
    if (swiped && e.detail) return;
    modal.showModal();
    show(index);
  };
  for (const surface of [stage,canvas]) {
    let start;
    surface.ondragstart = e => e.preventDefault();
    surface.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      swiped = false;
      start = {x:e.clientX, y:e.clientY, px:panX, py:panY};
      surface.setPointerCapture(e.pointerId);
    };
    surface.addEventListener('pointermove', e => {
      if (!start || !e.isPrimary || surface !== canvas || zoom === 1) return;
      panX = start.px + e.clientX - start.x;
      panY = start.py + e.clientY - start.y;
      render();
    });
    surface.onpointercancel = () => {start = null;};
    surface.onpointerup = e => {
      if (!start || !e.isPrimary) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      swiped = Math.hypot(dx,dy) > 8;
      if ((surface === stage || zoom === 1) && Math.abs(dx) > Math.max(36, Math.abs(dy)*1.4)) show(index + (dx < 0 ? 1 : -1));
      else if (surface === canvas && index === 0 && !swiped) {
        const rect = surface.getBoundingClientRect();
        magnify(zoom > 1 ? 1 : 2, e.clientX-rect.left-rect.width/2, e.clientY-rect.top-rect.height/2);
      }
    };
  }
  show(0);
  root.classList.add('ready');
  find('.av-thumbs').hidden = false;
  find('.av-bar').hidden = false;
})();
