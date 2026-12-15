import React, { useEffect, useRef } from "react";

import mobileArtwork from "./assets/landscape-mobile.webp";
import desktopArtwork from "./assets/landscape.webp";

// The desktop artwork is a lossless 1326 × 452 viewport.
const originX = 130;
const originY = 82;
const stripHeight = 8;
const frameInterval = 1 / 30;

// Crown bounds in the original artwork. Keep the roots and roof stationary.
const crowns = [
  [206, 284, 45, 144],
  [252, 374, 22, 76],
  [322, 352, 33, 99],
  [384, 398, 17, 67],
  [491, 400, 30, 80],
  [610, 437, 18, 58],
  [960, 330, 33, 100],
  [1005, 318, 24, 94],
  [1045, 262, 29, 91],
  [1348, 85, 88, 235],
].map(([x, top, radius, height]) => {
  const strips = Array.from(
    { length: Math.ceil(height / stripHeight) },
    (_, i) => {
      const y = i * stripHeight;
      const depth = y / height;
      const radiusAtY = Math.round(radius * (0.32 + depth * 0.8));
      return {
        left: x - radiusAtY,
        row: top + y,
        width: 2 * radiusAtY,
        rows: Math.min(stripHeight, height - y),
        bend: (1 - depth) ** 1.6,
        lag: y / 23,
      };
    }
  );
  return { x, height, strips };
});

const sway = (ctx, image, time, gust) => {
  for (const { x, height, strips } of crowns) {
    // A shared gust travels across the ridge. Tall crowns respond more slowly.
    const phase = time - x / 360;
    const wind =
      0.64 * Math.sin(phase * 1.12) +
      0.32 * Math.sin(phase * 0.49) +
      0.18 * Math.sin(time * (2.3 - height / 300) + x) +
      gust;
    for (const { left, row, width, rows, bend, lag } of strips) {
      const flutter = 0.55 * Math.sin(phase * 2.7 + lag);
      const shift = ((wind * height) / 39 + flutter) * bend;
      ctx.drawImage(
        image,
        left - originX - shift,
        row - originY,
        width,
        rows,
        left,
        row,
        width,
        rows
      );
    }
  }
};

// Sample the copper pixels and dithered edges of a cloud, leaving sky transparent.
const cloudSprite = (image, x, width) => {
  const sprite = document.createElement("canvas");
  sprite.width = width;
  sprite.height = 21;
  const ctx = sprite.getContext("2d");
  ctx.drawImage(image, originX - x, originY - 229);
  const pixels = ctx.getImageData(0, 0, width, 21);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] - data[i + 2] < 48) {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return sprite;
};

const drawClouds = (ctx, clouds, time, horizon) => {
  ctx.save();
  ctx.clip(horizon);
  for (const [sprite, y, scale, speed, start] of clouds) {
    const drift = time * speed + 6 * Math.sin(time * 0.13 + start);
    const x = ((start + drift) % 1180) - 160;
    const fade = Math.max(0, Math.min(1, (x + 140) / 190, (940 - x) / 240));
    ctx.globalAlpha = fade * fade * (3 - 2 * fade);
    ctx.drawImage(
      sprite,
      x,
      y + 2.5 * Math.sin(time * 0.19 + start),
      Math.round(sprite.width * scale),
      Math.round(21 * scale)
    );
  }
  ctx.restore();
};

const animate = (canvas, image, playback) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.setTransform(1, 0, 0, 1, -originX, -originY);
  const scene = canvas.parentElement;
  const long = cloudSprite(image, 277, 154);
  const short = cloudSprite(image, 752, 96);
  const clouds = [
    [long, 184, 1.42, 8.6, 312],
    [short, 197, 1.22, 7.4, 855],
    [short, 214, 1.54, 5.8, 124],
    [long, 241, 1.16, 4.5, 657],
  ];
  const horizon = new Path2D(
    "M130 150H1020V196L910 228 853 263 785 295 510 295 425 278 358 253 270 278 130 264Z"
  );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  let last = 0;
  let gust = 0;
  let impulse = 0;
  let elapsed = 0;
  let visible = false;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const interval = (now - last) / 1000;
    if (interval < frameInterval - 0.001) {
      return;
    }
    const delta = Math.min(interval, 0.06);
    last = now;
    elapsed += delta;
    gust += (impulse - gust) * (1 - Math.exp(-4 * delta));
    impulse *= Math.exp(-1.6 * delta);
    ctx.clearRect(originX, originY, canvas.width, canvas.height);
    sway(ctx, image, elapsed, gust);
    drawClouds(ctx, clouds, elapsed, horizon);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (reduced.matches) {
      ctx.clearRect(originX, originY, canvas.width, canvas.height);
    } else if (visible && !playback.paused) {
      frame = requestAnimationFrame(tick);
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scene.toggleAttribute("data-offscreen", !visible);
    update();
  });
  const breeze = (event) => {
    if (playback.paused || reduced.matches) {
      return;
    }
    impulse = Math.max(-1, Math.min(1, impulse + event.movementX / 180));
  };
  playback.update = update;
  scene.addEventListener("pointermove", breeze);
  observer.observe(canvas);
  reduced.addEventListener("change", update);
  return () => {
    playback.update = null;
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener("change", update);
    scene.removeEventListener("pointermove", breeze);
  };
};

const Breeze = ({ paused }) => {
  const ref = useRef(null);
  const playback = useRef({ paused, update: null });
  useEffect(() => {
    playback.current.paused = paused;
    playback.current.update?.();
  }, [paused]);
  useEffect(() => {
    const image = new Image();
    const mobile = matchMedia("(max-width: 650px)");
    const selectArtwork = () => {
      image.src = mobile.matches ? mobileArtwork : desktopArtwork;
    };
    let stop;
    const start = () => {
      stop?.();
      stop = animate(ref.current, image, playback.current);
    };
    image.addEventListener("load", start);
    mobile.addEventListener("change", selectArtwork);
    selectArtwork();
    return () => {
      mobile.removeEventListener("change", selectArtwork);
      image.removeEventListener("load", start);
      stop?.();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="sky"
      aria-hidden="true"
      width="1326"
      height="452"
    />
  );
};

export default Breeze;
