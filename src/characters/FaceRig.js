import * as THREE from 'three';

// Shared swappable emotion presets for the procedural chibi FaceRig.
// Zero extra draw calls: draws flush onto the curved head sphere CanvasTexture
// so eyes NEVER bulge out like discs in side view!
export const EXPRESSIONS = {
  angry: {
    browAngle: 0.34,   // ~20 deg tilted down toward the nose
    browHeight: -16,
    lidSquash: 0.0,
    mouth: 'frown',
  },
  happy: {
    browAngle: -0.10,
    browHeight: -21,
    lidSquash: 0.14,
    mouth: 'grin',
  },
  sad: {
    browAngle: -0.28,
    browHeight: -19,
    lidSquash: 0.10,
    mouth: 'sad',
  },
  shout: {
    browAngle: 0.38,
    browHeight: -17,
    lidSquash: 0.0,
    mouth: 'shout',
  },
};

function drawMouth(ctx, shape, strokeColor, fangMode = null) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // UV-aspect correction note:
  // On a 256x256 equirectangular SphereGeometry, horizontal angle is 2x vertical angle per pixel
  // (360 deg wide vs 180 deg tall). Drawing X widths/offsets at ~0.52x makes circles and eyes
  // render naturally round and forward-facing on the 3D head instead of stretched toward the ears!
  if (shape === 'grin') {
    ctx.beginPath();
    ctx.ellipse(128, 168, 12, 16, 0, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(117, 171);
    ctx.lineTo(139, 171);
    ctx.ellipse(128, 168, 11.5, 15, 0, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'shout') {
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(128, 176, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(128, 183, 6.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'sad') {
    ctx.beginPath();
    ctx.moveTo(117, 184);
    ctx.quadraticCurveTo(128, 168, 139, 184);
    ctx.stroke();
  } else {
    // Default flat/determined frown
    ctx.beginPath();
    ctx.moveTo(116, 178);
    ctx.quadraticCurveTo(128, 170, 140, 178);
    ctx.stroke();
  }

  // Optional fangs drawn cleanly relative to mouth
  if (fangMode === 'down') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.2;
    [120, 136].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 3.2, 173);
      ctx.lineTo(fx, 188);
      ctx.lineTo(fx + 3.2, 173);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (fangMode === 'up') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.4;
    [118, 138].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 3.8, 180);
      ctx.lineTo(fx, 163);
      ctx.lineTo(fx + 3.8, 180);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }
  ctx.restore();
}

function drawOverlays(ctx, { sweat = false, angerVein = false, blush = false }) {
  if (blush) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
    ctx.beginPath();
    ctx.ellipse(98, 158, 7.5, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(158, 158, 7.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sweat) {
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(162, 92);
    ctx.quadraticCurveTo(168, 108, 162, 114);
    ctx.quadraticCurveTo(156, 108, 162, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (angerVein) {
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(154, 88); ctx.quadraticCurveTo(158, 92, 157, 99);
    ctx.moveTo(164, 88); ctx.quadraticCurveTo(160, 92, 161, 99);
    ctx.moveTo(154, 106); ctx.quadraticCurveTo(158, 102, 157, 95);
    ctx.moveTo(164, 106); ctx.quadraticCurveTo(160, 102, 161, 95);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStandardEye(ctx, cx, cy, slant, {
  sclera = '#ffffff',
  iris = '#1e293b',
  pupil = '#09090b',
  browColor = '#18181b',
  eyelashes = false,
  browAngle = 0.34,
  browHeight = -16,
  lidSquash = 0,
}) {
  ctx.save();
  ctx.translate(cx, cy);

  // Larger bright white sclera — UV-corrected (~0.52x horizontal) so it renders ROUND on the sphere!
  const rx = 11.2;
  const ry = Math.max(10, 18.5 * (1 - lidSquash));
  ctx.fillStyle = sclera;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.ellipse(0, 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big forward-looking dark pupil + colored iris ring + crisp highlight dot (all 1:2 aspect-corrected!)
  const px = slant * -1.2;
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(px, 3, 5.8, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pupil;
  ctx.beginPath();
  ctx.ellipse(px, 3, 4.0, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(px - 1.9, -1.8, 2.0, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (eyelashes) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(slant * -9.5, -5);
    ctx.lineTo(slant * -14, -11);
    ctx.stroke();
  }

  // Separate thick angled brow wedge tilted down toward the nose (~18–22 deg)
  ctx.save();
  ctx.translate(0, browHeight - 2);
  // Pre-compensate horizontal scale so rotation on sphere looks like a crisp ~20° brow wedge
  ctx.scale(0.55, 1);
  ctx.rotate(slant * browAngle);
  ctx.fillStyle = browColor;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-24 * slant, -6.5);
  ctx.lineTo(22 * slant, -5);
  ctx.lineTo(20 * slant, 5.5);
  ctx.lineTo(-21 * slant, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function renderFaceToCanvas(canvas, profile, opts = {}) {
  const ctx = canvas.getContext('2d');
  const expr = typeof opts === 'string'
    ? { ...(EXPRESSIONS[opts] || EXPRESSIONS.angry) }
    : { ...EXPRESSIONS.angry, ...opts };

  const skinColor = '#' + profile.skin.toString(16).padStart(6, '0');
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  if (profile.headType === 'skull') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(109, 130, 11.5, 18, 0.12, 0, Math.PI * 2);
    ctx.ellipse(147, 130, 11.5, 18, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.ellipse(111, 130, 3.0, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(145, 130, 3.0, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(128, 146); ctx.lineTo(124, 162); ctx.lineTo(132, 162);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(115, 174, 26, 18);
    ctx.fillStyle = '#f8fafc';
    for (let x = 117; x < 140; x += 5.5) ctx.fillRect(x, 176, 4, 14);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(140, 72); ctx.lineTo(137, 92); ctx.lineTo(142, 102);
    ctx.stroke();
  } else if (profile.headType === 'panther') {
    // Werewolf: glowing golden eyes + separate angled brow wedges tilted toward snout
    [108, 148].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      drawStandardEye(ctx, ex, 128, slant, {
        sclera: '#fbbf24',
        iris: '#fef08a',
        pupil: '#111827',
        browColor: '#111827',
        browAngle: expr.browAngle,
        browHeight: expr.browHeight - 1,
        lidSquash: expr.lidSquash,
      });
    });
    drawMouth(ctx, expr.mouth, '#111827');
  } else if (profile.headType === 'maskara') {
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(80, 48, 96, 168, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(128, 58); ctx.lineTo(138, 76); ctx.lineTo(128, 92); ctx.lineTo(118, 76);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(88, 102); ctx.lineTo(128, 86); ctx.lineTo(168, 102);
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(89, 150); ctx.lineTo(108, 162); ctx.lineTo(95, 180);
    ctx.moveTo(167, 150); ctx.lineTo(148, 162); ctx.lineTo(161, 180);
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3.5;
    ctx.fillRect(122, 118, 12, 46);
    ctx.strokeRect(122, 118, 12, 46);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(107, 128, 12.5, 16, 0.14, 0, Math.PI * 2);
    ctx.ellipse(149, 128, 12.5, 16, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(109, 129, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(147, 129, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(110, 180, 36, 19, 5);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    [118, 138].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 3.8, 199); ctx.lineTo(fx, 181); ctx.lineTo(fx + 3.8, 199);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'demon') {
    ctx.fillStyle = '#b91c1c';
    [[94, 148, 4.5], [162, 150, 4], [98, 96, 3.5], [158, 98, 3.5]].forEach(([sx, sy, sr]) => {
      ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 1.6, 0, 0, Math.PI * 2); ctx.fill();
    });
    [109, 147].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      drawStandardEye(ctx, ex, 132, slant, {
        sclera: '#111827',
        iris: '#dc2626',
        pupil: '#09090b',
        browColor: '#450a0a',
        browAngle: expr.browAngle,
        browHeight: expr.browHeight - 2,
        lidSquash: expr.lidSquash,
      });
    });
    drawMouth(ctx, expr.mouth, '#111827', 'up');
  } else if (profile.headType === 'vampire') {
    // Sharp widow's peak hairline
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(86, 72); ctx.lineTo(128, 108); ctx.lineTo(170, 72);
    ctx.lineTo(170, 0); ctx.lineTo(86, 0);
    ctx.closePath();
    ctx.fill();
    [109, 147].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      drawStandardEye(ctx, ex, 134, slant, {
        sclera: '#f97316',
        iris: '#fef08a',
        pupil: '#111827',
        browColor: '#111827',
        browAngle: expr.browAngle,
        browHeight: expr.browHeight - 1,
        lidSquash: expr.lidSquash,
      });
    });
    drawMouth(ctx, expr.mouth, '#111827', 'down');
  } else if (profile.headType === 'mummy') {
    ctx.strokeStyle = '#9e8f70';
    ctx.lineWidth = 4.5;
    for (let y = 24; y < 245; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (y % 52 === 0 ? 13 : -11));
      ctx.stroke();
    }
    ctx.fillStyle = '#1e5631';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(88, 108, 80, 44, 8);
    ctx.fill();
    ctx.stroke();
    [110, 146].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      drawStandardEye(ctx, ex, 130, slant, {
        sclera: '#facc15',
        iris: '#fef08a',
        pupil: '#111827',
        browColor: '#14532d',
        browAngle: expr.browAngle,
        browHeight: expr.browHeight,
        lidSquash: expr.lidSquash,
      });
    });
    drawMouth(ctx, expr.mouth, '#111827');
  } else {
    // Human heroes (Visor Guy, Girls, Bandana Fighter, Ponytail, Gold Headband, Slick Striker, Bald Warrior, Old Master)
    if (profile.headType === 'warrior') {
      ctx.fillStyle = '#dc2626';
      [117, 128, 139].forEach((sx, i) => {
        ctx.beginPath();
        ctx.moveTo(sx - 2.8, 16); ctx.lineTo(sx + 2.8, 16); ctx.lineTo(sx + (i - 1) * 1.2, 94);
        ctx.closePath();
        ctx.fill();
      });
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(100, 162); ctx.quadraticCurveTo(128, 148, 156, 162); ctx.quadraticCurveTo(128, 156, 100, 162);
      ctx.fill();
    }
    if (profile.headType === 'scarred') {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(103, 91); ctx.lineTo(116, 107);
      ctx.moveTo(116, 91); ctx.lineTo(103, 107);
      ctx.stroke();
    }

    const browColor = profile.headType === 'master' ? '#f8fafc' : '#18181b';
    const irisColor = profile.headType === 'warrior' ? '#4a2c18' : profile.headType === 'master' ? '#3b2416' : '#1e293b';

    drawStandardEye(ctx, 109, 132, 1, {
      iris: irisColor,
      browColor,
      eyelashes: profile.eyelashes,
      browAngle: expr.browAngle,
      browHeight: expr.browHeight,
      lidSquash: expr.lidSquash,
    });
    drawStandardEye(ctx, 147, 132, -1, {
      iris: irisColor,
      browColor,
      eyelashes: profile.eyelashes,
      browAngle: expr.browAngle,
      browHeight: expr.browHeight,
      lidSquash: expr.lidSquash,
    });

    // Subtle nose dot
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 153, 1.8, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    drawMouth(ctx, expr.mouth, '#271410');
  }

  drawOverlays(ctx, {
    blush: Boolean(profile.blush || expr.blush),
    sweat: Boolean(expr.sweat),
    angerVein: Boolean(expr.angerVein),
  });
}

export function createFaceRig(profile, initialExpression = 'angry') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const setExpression = (nameOrOpts = 'angry') => {
    renderFaceToCanvas(canvas, profile, nameOrOpts);
    texture.needsUpdate = true;
  };
  setExpression(initialExpression);

  return {
    canvas,
    texture,
    setExpression,
    getSnapshotDataUrl: (exprName) => {
      const tmp = document.createElement('canvas');
      tmp.width = 160;
      tmp.height = 160;
      const off = document.createElement('canvas');
      off.width = 256;
      off.height = 256;
      renderFaceToCanvas(off, profile, exprName);
      // Crop the UV-compressed front face patch and expand horizontally 2x so the preview
      // matches how it actually renders on the 3D sphere!
      tmp.getContext('2d').drawImage(off, 80, 68, 96, 138, 12, 10, 136, 140);
      return tmp.toDataURL('image/png');
    },
  };
}
