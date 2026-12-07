// Senja Liga — keyboard and mouse input, one shared object.
// Keys are read per frame; edge-triggered actions (pass, shoot, pause)
// are consumed once by the game loop through pressed().

const keys = new Set();
const justPressed = new Set();

export const input = {
  mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  axis() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  },
  sprint() {
    return keys.has('shift');
  },
  pressed(name) {
    return justPressed.has(name);
  },
  held(name) {
    return keys.has(name);
  },
  endFrame() {
    justPressed.clear();
    this.mouse.clicked = false;
  },
};

function keyName(e) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  return k === ' ' ? 'space' : k;
}

export function attachInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase()) || e.key === ' ') {
      e.preventDefault();
    }
    if (!e.repeat) justPressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouse.x = input.mouse.clickX;
    input.mouse.y = input.mouse.clickY;
    input.mouse.clicked = true;
  });
}
