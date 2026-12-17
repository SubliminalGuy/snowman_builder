(() => {
  'use strict';

  // Logical size of the building area. The stage is scaled to fit the screen.
  const STAGE_W = 800;
  const STAGE_H = 700;
  // Points (from the PDF) to stage pixels, so the parts keep their printed proportions.
  const S = 1.15;

  // All parts come from the DIY_Schneemann_Bastelset.pdf cut-out sheet.
  const PARTS = {
    body:     { label: 'Schneekugel',  src: 'assets/body.jpg',      w: 536 * S, h: 483 * S, z: 0, max: 1 },
    armLeft:  { label: 'Arm',        src: 'assets/arm-left.png',  w: 131.6 * S, h: 106 * S, z: 1, max: 1 },
    armRight: { label: 'Arm',       src: 'assets/arm-right.png', w: 134.1 * S, h: 98.8 * S, z: 1, max: 1 },
    head:     { label: 'Kopf',      src: 'assets/head.svg',      w: 160 * S, h: 160 * S, z: 2, max: 1 },
    eye:      { label: 'Augen',      src: 'assets/eye.svg',       w: 16 * S,  h: 16 * S,  z: 3, max: 2 },
    carrot:   { label: 'Karotte',    src: 'assets/carrot.svg',    w: 46.5 * S, h: 19 * S, z: 3, max: 1 },
  };
  const TRAY_ORDER = ['body', 'head', 'armLeft', 'armRight', 'carrot', 'eye'];

  // Layout used by "Build it for me", based on the finished snowman in the PDF.
  const HX = 385, HY = 372;
  const AUTO = [
    { type: 'body', x: 400, y: 350, rot: 0 },
    { type: 'armLeft', x: HX - 118, y: HY + 74, rot: -8 },
    { type: 'armRight', x: HX + 128, y: HY - 66, rot: 0 },
    { type: 'head', x: HX, y: HY, rot: 0 },
    { type: 'eye', x: HX - 22, y: HY + 12, rot: 0 },
    { type: 'eye', x: HX + 24, y: HY - 2, rot: 0 },
    { type: 'carrot', x: HX + 18, y: HY + 42, rot: 62 },
  ];

  const STORAGE_KEY = 'snowman-builder-v1';

  const stage = document.getElementById('stage');
  const wrap = document.getElementById('stage-wrap');
  const tray = document.getElementById('tray');
  const trayItems = document.getElementById('tray-items');
  const doneBanner = document.getElementById('done');
  const example = document.getElementById('example');

  let pieces = [];      // { id, type, x, y, rot, el }
  let nextId = 1;
  let selected = null;
  let scale = 1;

  /* ---------- Layout ---------- */

  function fitStage() {
    const avail = Math.min(wrap.clientWidth, STAGE_W);
    scale = avail / STAGE_W;
    stage.style.transform = `scale(${scale})`;
    wrap.style.height = `${STAGE_H * scale}px`;
  }

  function toStage(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
  }

  function insideRect(el, clientX, clientY) {
    const r = el.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }

  /* ---------- Tray ---------- */

  const trayEls = {};

  function buildTray() {
    for (const type of TRAY_ORDER) {
      const p = PARTS[type];
      const item = document.createElement('div');
      item.className = 'tray-item';
      item.dataset.type = type;
      item.title = `${p.label} in den Schnee ziehen`;
      item.innerHTML = `<img src="${p.src}" alt="${p.label}"><span class="label">${p.label}</span><span class="count"></span>`;
      if (type === 'eye') item.querySelector('img').style.width = '30%';
      if (type === 'carrot') item.querySelector('img').style.width = '60%';
      item.addEventListener('pointerdown', (e) => startFromTray(e, type));
      trayItems.appendChild(item);
      trayEls[type] = item;
    }
  }

  function countOf(type) {
    return pieces.filter((p) => p.type === type).length;
  }

  function refresh() {
    for (const type of TRAY_ORDER) {
      const left = PARTS[type].max - countOf(type);
      const el = trayEls[type];
      el.classList.toggle('used-up', left <= 0);
      el.querySelector('.count').textContent = PARTS[type].max > 1 ? `×${left}` : '';
    }
    const complete = TRAY_ORDER.every((t) => countOf(t) >= PARTS[t].max);
    doneBanner.hidden = !complete;
    save();
  }

  /* ---------- Pieces ---------- */

  function createPiece(type, x, y, rot = 0) {
    const p = PARTS[type];
    const el = document.createElement('div');
    el.className = 'piece';
    el.style.width = `${p.w}px`;
    el.style.height = `${p.h}px`;
    el.innerHTML = `<img src="${p.src}" alt="${p.label}"><div class="rotate-handle" title="Ziehen zum Drehen">⟳</div>`;
    const piece = { id: nextId++, type, x, y, rot, el };
    el.addEventListener('pointerdown', (e) => {
      if (e.target.classList.contains('rotate-handle')) startRotate(e, piece);
      else startMove(e, piece);
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      select(piece);
      piece.rot += (e.deltaY > 0 ? 1 : -1) * (e.shiftKey ? 1 : 6);
      place(piece);
      save();
    }, { passive: false });
    pieces.push(piece);
    stage.appendChild(el);
    place(piece);
    restack();
    return piece;
  }

  function place(piece) {
    const p = PARTS[piece.type];
    piece.el.style.transform =
      `translate(${piece.x - p.w / 2}px, ${piece.y - p.h / 2}px) rotate(${piece.rot}deg)`;
  }

  function restack() {
    // Body at the bottom, arms tucked under the head, face on top.
    pieces.forEach((piece, i) => {
      piece.el.style.zIndex = String(PARTS[piece.type].z * 100 + i + 1);
    });
  }

  function removePiece(piece) {
    piece.el.remove();
    pieces = pieces.filter((p) => p !== piece);
    if (selected === piece) selected = null;
    refresh();
  }

  function select(piece) {
    if (selected && selected !== piece) selected.el.classList.remove('selected');
    selected = piece;
    if (piece) piece.el.classList.add('selected');
  }

  function bringToFront(piece) {
    pieces = pieces.filter((p) => p !== piece).concat(piece);
    restack();
  }

  /* ---------- Dragging ---------- */

  function trackPointer(e, onMove, onUp) {
    const id = e.pointerId;
    const move = (ev) => { if (ev.pointerId === id) onMove(ev); };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      onUp(ev);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  function startFromTray(e, type) {
    if (e.button !== 0 || countOf(type) >= PARTS[type].max) return;
    e.preventDefault();
    const pt = toStage(e.clientX, e.clientY);
    const piece = createPiece(type, pt.x, pt.y);
    select(piece);
    refresh();
    dragPiece(e, piece, 0, 0);
  }

  function startMove(e, piece) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    select(piece);
    bringToFront(piece);
    const pt = toStage(e.clientX, e.clientY);
    dragPiece(e, piece, piece.x - pt.x, piece.y - pt.y);
  }

  function dragPiece(e, piece, dx, dy) {
    piece.el.classList.add('dragging');
    trackPointer(e, (ev) => {
      const pt = toStage(ev.clientX, ev.clientY);
      piece.x = pt.x + dx;
      piece.y = pt.y + dy;
      place(piece);
      tray.classList.toggle('drop-target', insideRect(tray, ev.clientX, ev.clientY));
    }, (ev) => {
      piece.el.classList.remove('dragging');
      tray.classList.remove('drop-target');
      const onStage = insideRect(stage, ev.clientX, ev.clientY);
      if (insideRect(tray, ev.clientX, ev.clientY) || !onStage) {
        removePiece(piece);
      } else {
        refresh();
      }
    });
  }

  function startRotate(e, piece) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    select(piece);
    const angleAt = (ev) => {
      const pt = toStage(ev.clientX, ev.clientY);
      return Math.atan2(pt.y - piece.y, pt.x - piece.x) * 180 / Math.PI;
    };
    const startAngle = angleAt(e);
    const startRot = piece.rot;
    trackPointer(e, (ev) => {
      let rot = startRot + angleAt(ev) - startAngle;
      if (ev.shiftKey) rot = Math.round(rot / 15) * 15;
      piece.rot = rot;
      place(piece);
    }, () => save());
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.target === stage) select(null);
  });

  window.addEventListener('keydown', (e) => {
    if (!selected) return;
    const step = e.shiftKey ? 10 : 2;
    let handled = true;
    switch (e.key) {
      case 'Delete': case 'Backspace': removePiece(selected); break;
      case 'r': case 'R': selected.rot += e.shiftKey ? -15 : 15; break;
      case 'ArrowLeft': selected.x -= step; break;
      case 'ArrowRight': selected.x += step; break;
      case 'ArrowUp': selected.y -= step; break;
      case 'ArrowDown': selected.y += step; break;
      case 'Escape': select(null); break;
      default: handled = false;
    }
    if (handled) {
      e.preventDefault();
      if (selected) { place(selected); save(); }
    }
  });

  /* ---------- Buttons ---------- */

  function clearAll() {
    pieces.forEach((p) => p.el.remove());
    pieces = [];
    selected = null;
  }

  document.getElementById('btn-reset').addEventListener('click', () => {
    clearAll();
    refresh();
  });

  document.getElementById('btn-auto').addEventListener('click', () => {
    clearAll();
    AUTO.forEach((a) => createPiece(a.type, a.x, a.y, a.rot));
    refresh();
  });

  const exampleBtn = document.getElementById('btn-example');
  exampleBtn.addEventListener('click', () => {
    example.hidden = !example.hidden;
    exampleBtn.textContent = example.hidden ? 'Beispiel zeigen' : 'Beispiel ausblenden';
  });

  document.getElementById('btn-save').addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = STAGE_W * 2;
    canvas.height = STAGE_H * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    const ordered = [...pieces].sort((a, b) => Number(a.el.style.zIndex) - Number(b.el.style.zIndex));
    for (const piece of ordered) {
      const p = PARTS[piece.type];
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.rot * Math.PI / 180);
      ctx.drawImage(piece.el.querySelector('img'), -p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mein-schneemann.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  });

  /* ---------- Persistence ---------- */

  function save() {
    try {
      const data = pieces.map(({ type, x, y, rot }) => ({ type, x, y, rot }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) { /* storage unavailable */ }
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      for (const d of data) {
        if (PARTS[d.type] && countOf(d.type) < PARTS[d.type].max) {
          createPiece(d.type, +d.x || 0, +d.y || 0, +d.rot || 0);
        }
      }
    } catch (_) { /* ignore broken data */ }
  }

  /* ---------- Start ---------- */

  buildTray();
  fitStage();
  window.addEventListener('resize', fitStage);
  load();
  refresh();
})();
