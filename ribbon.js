// Hero ribbon: many single lines twisting together. Typing or saving a line makes it surge.
(() => {
  const canvas = document.getElementById("ribbon");
  const ctx = canvas.getContext("2d");
  const input = document.getElementById("entry");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const STRANDS = 64;

  let width = 0;
  let height = 0;
  let color = null;
  let time = 4;
  let energy = 0;
  let last = 0;
  let frame = 0;
  let visible = true;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    color = ctx.createLinearGradient(0, 0, width, 0);
    ["#00b2ff", "#0b57ff", "#6a2bff", "#ff2d87", "#ff5a1f", "#ffb300"].forEach((c, i, all) =>
      color.addColorStop(i / (all.length - 1), c)
    );
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    const step = Math.max(6, width / 150);
    for (let s = 0; s < STRANDS; s++) {
      const across = s / (STRANDS - 1) - 0.5;
      ctx.globalAlpha = 0.35 + 0.6 * (across + 0.5);
      ctx.beginPath();
      for (let x = -step; x <= width + step; x += step) {
        const u = x / width;
        const middle = 0.5 + 0.17 * Math.sin(u * 5 + time * 0.5) + 0.05 * Math.sin(u * 11 - time * 0.8);
        const twist = Math.cos(u * 6.5 - time * 0.45 + across * 1.6);
        const spread = 0.46 + 0.1 * energy;
        ctx.lineTo(x, height * (middle + across * spread * twist));
      }
      ctx.stroke();
    }
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt * (1 + 4 * energy);
    energy *= Math.exp(-1.8 * dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
  }

  input.addEventListener("input", () => { energy = Math.min(1, energy + 0.12); });
  document.getElementById("entry-form").addEventListener("submit", () => {
    if (input.value.trim()) energy = 1;
  });
  reduced.addEventListener("change", update);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
})();
