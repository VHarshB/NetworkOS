import { clamp, geometry, projectScene } from './scene-geometry.js';

const fullTurn = Math.PI * 2;
const rotationSpeed = .115;
const frameInterval = 1000 / 30;

function rgb(color) {
  return 'rgb(' + color.join(',') + ')';
}

function metalPaint(ctx, face) {
  const [a, b, c, d] = face.points;
  const gradient = ctx.createLinearGradient(
    (a[0] + d[0]) / 2, (a[1] + d[1]) / 2,
    (b[0] + c[0]) / 2, (b[1] + c[1]) / 2
  );
  gradient.addColorStop(0, rgb(face.startColor));
  gradient.addColorStop(1, rgb(face.endColor));
  return gradient;
}

// A perpendicular gradient keeps a consistent profile as the ribbon turns.
function acrossRibbon(ctx, [a, b, c, d]) {
  const dx = b[0] + c[0] - a[0] - d[0], dy = b[1] + c[1] - a[1] - d[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length, ny = dx / length;
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  const width = ((c[0] + d[0]) / 2 - x) * nx + ((c[1] + d[1]) / 2 - y) * ny;
  return Math.abs(width) >= .25 ? ctx.createLinearGradient(x, y, x + nx * width, y + ny * width) : null;
}

function stripePaint(ctx, face) {
  const gradient = acrossRibbon(ctx, face.points);
  const glow = rgb(face.glowColor);
  if (!gradient) return glow;

  const ember = rgb(face.emberColor);
  gradient.addColorStop(0, rgb(face.startColor));
  gradient.addColorStop(.24, rgb(face.haloColor));
  gradient.addColorStop(.39, ember);
  gradient.addColorStop(.48, glow);
  gradient.addColorStop(.52, glow);
  gradient.addColorStop(.61, ember);
  gradient.addColorStop(.76, rgb(face.haloColor));
  gradient.addColorStop(1, rgb(face.endColor));
  return gradient;
}

function bevelPaint(ctx, face) {
  const gradient = acrossRibbon(ctx, face.points);
  if (!gradient) return rgb(face.color);

  const { bodyFirst, root, shoulder, edge } = face.bevel;
  gradient.addColorStop(bodyFirst ? 0 : 1, rgb(root));
  gradient.addColorStop(bodyFirst ? .57 : .43, rgb(shoulder));
  gradient.addColorStop(bodyFirst ? 1 : 0, rgb(edge));
  return gradient;
}

function reflectEdgeLight(ctx, face) {
  const gradient = acrossRibbon(ctx, face.points);
  if (!gradient) return;

  // Red reflections fade across the metal instead of ending at the bevel.
  const grazing = 1 - Math.abs(face.normal[2]);
  const bias = face.normal[0] * .13;
  const reflection = .20 + .23 * grazing;
  gradient.addColorStop(0, 'rgba(255,35,58,' + (reflection + bias) + ')');
  gradient.addColorStop(.12, 'rgba(228,37,65,' + ((reflection + bias) * .42) + ')');
  gradient.addColorStop(.36, 'rgba(228,37,65,0)');
  gradient.addColorStop(.64, 'rgba(228,37,65,0)');
  gradient.addColorStop(.88, 'rgba(228,37,65,' + ((reflection - bias) * .42) + ')');
  gradient.addColorStop(1, 'rgba(255,35,58,' + (reflection - bias) + ')');
  ctx.fillStyle = gradient;
  ctx.fill();
}

function shadeFog(densityField, lightField, output) {
  const { width, height, data: fog } = densityField;
  const light = lightField.data;
  const result = output.data;
  const row = width * 4;

  for (let y = 0; y < height; y++) {
    const up = Math.min(y, 2) * row;
    const down = Math.min(height - 1 - y, 2) * row;
    const towardTop = Math.min(y, 6) * row;
    const towardBottom = Math.min(height - 1 - y, 6) * row;
    for (let x = 0, i = y * row; x < width; x++, i += 4) {
      const a = i + 3;
      const density = fog[a];
      if (!density) {
        result[a] = 0;
        continue;
      }

      const left = Math.min(x, 2) * 4;
      const right = Math.min(width - 1 - x, 2) * 4;
      const slopeX = fog[a - left] - fog[a + right];
      const slopeY = fog[a - up] - fog[a + down];
      const lightX = light[a + right] - light[a - left];
      const lightY = light[a + down] - light[a - up];
      const horizontal = Math.abs(lightX);
      const vertical = Math.abs(lightY);
      const direction = horizontal + vertical + 5;
      const facing = (slopeX * lightX + slopeY * lightY) / direction;
      const rim = clamp(facing / 27, 0, 1);
      const lee = clamp(-facing / 32, 0, 1);
      const upstreamX = lightX < 0 ? -Math.min(x, 6) * 4 : Math.min(width - 1 - x, 6) * 4;
      const upstreamY = lightY < 0 ? -towardTop : towardBottom;
      const cover = (fog[a + upstreamX] * horizontal + fog[a + upstreamY] * vertical) / direction;
      // Approximate the light absorbed by fog between this pixel and the emitter.
      const transmission = 1 - .68 * clamp((cover - .3 * density) / 110, 0, 1);
      const incident = light[a] / 255;
      const scatter = clamp(incident * transmission * (.92 + 2.65 * rim - .44 * lee), 0, .86);
      const shadow = 1 - .32 * lee * incident;

      result[i] = fog[i] * shadow * (1 - scatter) + 255 * scatter;
      result[i + 1] = fog[i + 1] * shadow * (1 - scatter) + 10 * scatter;
      result[i + 2] = fog[i + 2] * shadow * (1 - scatter) + 27 * scatter;
      result[a] = density * (1 + .9 * scatter);
    }
  }
}

function createRibbonAtmosphere(cloudSource, invalidate) {
  const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const bloom = document.createElement('canvas').getContext('2d');
  const redLight = document.createElement('canvas').getContext('2d');
  const clouds = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cloudField = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const scatter = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!mask || !bloom || !redLight || !clouds || !cloudField || !scatter) return () => {};

  const texture = new Image();
  let cloudReady = false;
  let cloudsMeasured = false;
  let litFog, redPixels;
  texture.addEventListener('load', () => {
    cloudReady = true;
    invalidate();
  });
  texture.src = cloudSource;

  function measureClouds(width, height) {
    const scale = Math.max(width / texture.naturalWidth, height / texture.naturalHeight);
    const w = texture.naturalWidth * scale, h = texture.naturalHeight * scale;
    clouds.drawImage(texture, (width - w) / 2, (height - h) / 2, w, h);
    const image = clouds.getImageData(0, 0, width, height);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const density = clamp((pixels[i + 2] - 10) / 113, 0, 1);
      pixels[i] = 5 + density * 32;
      pixels[i + 1] = 11 + density * 45;
      pixels[i + 2] = 18 + density * 60;
      pixels[i + 3] = 255 * (1 - Math.exp(-.98 * density));
    }
    clouds.putImageData(image, 0, 0);
    cloudsMeasured = true;
  }

  function paintCloudField(width, height, time) {
    cloudField.clearRect(0, 0, width, height);

    // Two passes of the same density texture move on different arcs.
    const phase = time * .23;
    const drawLayer = (x, y, angle, zoom, opacity, flipY = 1) => {
      cloudField.save();
      cloudField.globalAlpha = opacity;
      cloudField.translate(width / 2 + x, height / 2 + y);
      cloudField.rotate(angle);
      cloudField.scale(zoom, zoom * flipY);
      cloudField.drawImage(clouds.canvas, -width / 2, -height / 2);
      cloudField.restore();
    };
    drawLayer(width * .068 * Math.sin(phase), height * .05 * Math.cos(phase * 1.12),
      .065 * Math.sin(phase * .82), 1.18, .48);
    // The inverted layer brings dense billows down over the top of the ribbon.
    drawLayer(-width * .10 * Math.sin(1.2 + phase * .79), -height * .03 + height * .071 * Math.sin(phase * 1.14),
      -.10 * Math.cos(1.2 + phase), 1.24, .26, -1);
  }

  return (ctx, width, height, time) => {
    const w = Math.max(1, Math.round(width * .28));
    const h = Math.max(1, Math.round(height * .28));
    if (mask.canvas.width !== w || mask.canvas.height !== h || (cloudReady && !cloudsMeasured)) {
      for (const layer of [mask, bloom, redLight, clouds, cloudField, scatter]) {
        layer.canvas.width = w;
        layer.canvas.height = h;
      }
      litFog = cloudField.createImageData(w, h);
      redPixels = redLight.createImageData(w, h);
      for (let i = 0; i < redPixels.data.length; i += 4) {
        redPixels.data[i] = 255;
        redPixels.data[i + 1] = 10;
        redPixels.data[i + 2] = 27;
      }
      if (cloudReady) measureClouds(w, h);
    }

    // Extract the visible neon and bevel highlights after depth sorting.
    mask.globalCompositeOperation = 'copy';
    mask.drawImage(ctx.canvas, 0, 0, w, h);
    const image = mask.getImageData(0, 0, w, h);
    const pixels = image.data;
    const redOnly = redPixels.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
      const warmth = red - Math.max(green, blue);
      if (warmth > 24) {
        const emission = clamp((warmth - 24) / 82, 0, 1) * clamp((red - 95) / 135, 0, 1);
        pixels[i] = 255;
        pixels[i + 1] = 3 + green * .10;
        pixels[i + 2] = 16 + blue * .15;
        pixels[i + 3] *= emission;
        redOnly[i + 3] = pixels[i + 3];
      } else {
        redOnly[i + 3] = 0;
        const emission = .56 * clamp((blue - 181) / 64, 0, 1) * clamp((green - red - 49) / 36, 0, 1);
        pixels[i] = 89;
        pixels[i + 1] = 179;
        pixels[i + 2] = 255;
        pixels[i + 3] *= emission;
      }
    }
    mask.putImageData(image, 0, 0);
    redLight.putImageData(redPixels, 0, 0);

    bloom.clearRect(0, 0, w, h);
    bloom.globalAlpha = .76;
    bloom.filter = 'blur(.85px)';
    bloom.drawImage(mask.canvas, 0, 0);
    bloom.globalAlpha = .78;
    bloom.filter = 'blur(3.6px)';
    bloom.drawImage(redLight.canvas, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(bloom.canvas, 0, 0, width, height);
    if (cloudsMeasured) {
      paintCloudField(w, h, time);
      // Keep the blue bevel bloom on the ribbon, and scatter only the red emission through the fog.
      scatter.globalCompositeOperation = 'copy';
      scatter.filter = 'blur(3.4px)';
      scatter.drawImage(redLight.canvas, 0, 0);
      scatter.globalCompositeOperation = 'lighter';
      scatter.globalAlpha = .72;
      scatter.filter = 'blur(8px)';
      scatter.drawImage(redLight.canvas, 0, 0);
      scatter.globalAlpha = 1;
      shadeFog(cloudField.getImageData(0, 0, w, h), scatter.getImageData(0, 0, w, h), litFog);
      cloudField.putImageData(litFog, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(cloudField.canvas, 0, 0, width, height);
      // A fraction of the direct light transmits through the front fog.
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = .30;
      ctx.drawImage(redLight.canvas, 0, 0, width, height);
    }
    ctx.restore();
  };
}

// One continuous 3D stage, mounted outside the router.
export function mountEnvironment(canvas, canHover = () => true, cloudSource = './assets/ribbon-clouds.webp') {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    canvas.hidden = true;
    return { setMode() {} };
  }

  const stage = canvas.parentElement;
  stage.classList.add('rendered');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'landing', layout = 0, atmosphereTime = 0;
  let yaw = .4, pitch = -.18, pendingYaw = 0, targetPitch = pitch;
  let width = 0, height = 0, faces = [];
  let pointer = null, frame = 0, last = null, invalid = true, drawable = true;
  const paintAtmosphere = createRibbonAtmosphere(cloudSource, () => {
    invalid = true;
    request();
  });

  function measure() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(3500000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    faces = geometry(width < 900 ? 144 : 232);
    invalid = true;
    request();
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    const mobile = width < 900;
    const blend = (landing, workspace) => landing + (workspace - landing) * layout;
    const scene = projectScene(faces, {
      width, height, yaw, pitch,
      scale: mobile ? blend(.91, .85) : blend(1.02, 1.28),
      cx: mobile ? blend(.57, .80) : blend(.77, .91),
      cy: mobile ? blend(.37, .43) : blend(.53, .43)
    });
    for (const face of scene) {
      const [a, b, c, d] = face.points;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.closePath();
      let paintStyle;
      if (face.glowColor) paintStyle = stripePaint(ctx, face);
      else if (face.bevel) paintStyle = bevelPaint(ctx, face);
      else paintStyle = metalPaint(ctx, face);
      ctx.fillStyle = ctx.strokeStyle = paintStyle;
      ctx.lineWidth = .48;
      ctx.fill();
      ctx.stroke();

      if (face.side === 0 || face.side === 4) reflectEdgeLight(ctx, face);
      if ((face.side === 1 || face.side === 5) && face.normal[2] > .04) {
        const light = .18 + .32 * (1 - face.normal[2]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.strokeStyle = 'rgba(129,203,255,' + light + ')';
        ctx.lineWidth = .70;
        ctx.stroke();
      }
    }
    paintAtmosphere(ctx, width, height, atmosphereTime);
  }

  function request() {
    if (!frame && drawable && !document.hidden && width && height) frame = requestAnimationFrame(tick);
  }

  function tick(time) {
    frame = 0;
    if (document.hidden || !drawable || !width || !height) return;

    const rotating = !motion.matches;
    const elapsed = last === null ? 0 : time - last;
    if (rotating && !invalid && elapsed < frameInterval - 2) {
      request();
      return;
    }
    last = time;
    if (mode !== 'landing' || !canHover()) pointer = null;
    const targetLayout = mode === 'landing' ? 0 : 1;
    if (rotating) {
      const seconds = Math.min(elapsed / 1000, .15);
      atmosphereTime += seconds;
      const ease = -Math.expm1(-6.5 * seconds);
      const steering = pendingYaw * ease;
      yaw = (yaw + rotationSpeed * seconds + steering) % fullTurn;
      pendingYaw -= steering;
      pitch += (targetPitch - pitch) * ease;
      layout += (targetLayout - layout) * ease;
    } else {
      layout = targetLayout;
    }
    if (rotating || invalid) paint();
    invalid = false;
    if (rotating) request();
  }

  window.addEventListener('pointermove', event => {
    if (mode !== 'landing' || !width || !height || !canHover() || motion.matches || event.pointerType === 'touch') return;
    if (pointer) {
      pendingYaw = clamp(pendingYaw + (event.clientX - pointer.x) / width * .85, -.55, .55);
      targetPitch = clamp(targetPitch + (event.clientY - pointer.y) / height * .60, -.46, .10);
    }
    pointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
  motion.addEventListener('change', () => {
    pointer = null;
    pendingYaw = 0;
    targetPitch = pitch;
    last = null;
    invalid = true;
    request();
  });
  document.addEventListener('visibilitychange', () => {
    last = null;
    pointer = null;
    if (!document.hidden) {
      invalid = true;
      request();
    }
  });
  canvas.addEventListener('contextlost', () => {
    drawable = false;
    canvas.hidden = true;
    stage.classList.remove('rendered');
  });
  canvas.addEventListener('contextrestored', () => {
    drawable = true;
    last = null;
    canvas.hidden = false;
    stage.classList.add('rendered');
    measure();
  });
  new ResizeObserver(measure).observe(canvas);
  measure();
  return {
    setMode(next) {
      if (mode === next) return;
      mode = next;
      pointer = null;
      invalid = true;
      request();
    }
  };
}
