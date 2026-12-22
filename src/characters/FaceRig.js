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

  if (shape === 'grin') {
    ctx.beginPath();
    ctx.arc(128, 166, 20, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    // Bright cartoon tooth smile fill
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(109, 170);
    ctx.lineTo(147, 170);
    ctx.arc(128, 166, 19, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'shout') {
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(128, 176, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(128, 184, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'sad') {
    ctx.beginPath();
    ctx.moveTo(108, 184);
    ctx.quadraticCurveTo(128, 167, 148, 184);
    ctx.stroke();
  } else {
    // Default flat/determined frown
    ctx.beginPath();
    ctx.moveTo(106, 178);
    ctx.quadraticCurveTo(128, 169, 150, 178);
    ctx.stroke();
  }

  // Optional fangs drawn cleanly relative to mouth
  if (fangMode === 'down') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    [113, 143].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 173);
      ctx.lineTo(fx, 189);
      ctx.lineTo(fx + 5, 173);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (fangMode === 'up') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.8;
    [108, 148].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 6.5, 180);
      ctx.lineTo(fx, 163);
      ctx.lineTo(fx + 6.5, 180);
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
    ctx.ellipse(72, 160, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.ellipse(184, 160, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sweat) {
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(192, 92);
    ctx.quadraticCurveTo(202, 108, 192, 114);
    ctx.quadraticCurveTo(182, 108, 192, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (angerVein) {
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(174, 88); ctx.quadraticCurveTo(182, 92, 180, 99);
    ctx.moveTo(192, 88); ctx.quadraticCurveTo(184, 92, 186, 99);
    ctx.moveTo(174, 106); ctx.quadraticCurveTo(182, 102, 180, 95);
    ctx.moveTo(192, 106); ctx.quadraticCurveTo(184, 102, 186, 95);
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

  // Larger bright white sclera (flush on face surface — never bulging in side view!)
  const rx = 21;
  const ry = Math.max(11, 18 * (1 - lidSquash));
  ctx.fillStyle = sclera;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big forward-looking dark pupil + colored iris ring + crisp highlight dot
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(slant * -2.2, 3, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pupil;
  ctx.beginPath();
  ctx.arc(slant * -2.2, 3, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(slant * -2.2 - 3.6, -1.5, 3.8, 0, Math.PI * 2);
  ctx.fill();

  if (eyelashes) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(slant * -18, -5);
    ctx.lineTo(slant * -26, -11);
    ctx.stroke();
  }

  // Separate thick angled brow wedge tilted down toward the nose (~18–22 deg)
  // Built as a clean tapered polygon sitting ABOVE the eye so it never reads as a sleepy flat bar!
  ctx.save();
  ctx.translate(0, browHeight - 2);
  ctx.rotate(slant * browAngle);
  ctx.fillStyle = browColor;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-24 * slant, -6);
  ctx.lineTo(22 * slant, -4.5);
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
    ctx.ellipse(92, 130, 21, 18, 0.22, 0, Math.PI * 2);
    ctx.ellipse(164, 130, 21, 18, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(96, 130, 5.5, 0, Math.PI * 2);
    ctx.arc(160, 130, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(128, 146); ctx.lineTo(120, 162); ctx.lineTo(136, 162);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(104, 174, 48, 18);
    ctx.fillStyle = '#f8fafc';
    for (let x = 108; x < 148; x += 10) ctx.fillRect(x, 176, 7, 14);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(148, 72); ctx.lineTo(142, 92); ctx.lineTo(152, 102);
    ctx.stroke();
  } else if (profile.headType === 'panther') {
    // Werewolf: glowing golden eyes + separate angled brow wedges tilted toward snout
    [90, 166].forEach((ex, idx) => {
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
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(36, 48, 184, 168, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(128, 58); ctx.lineTo(148, 76); ctx.lineTo(128, 92); ctx.lineTo(108, 76);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(52, 102); ctx.lineTo(128, 86); ctx.lineTo(204, 102);
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(54, 150); ctx.lineTo(90, 162); ctx.lineTo(66, 180);
    ctx.moveTo(202, 150); ctx.lineTo(166, 162); ctx.lineTo(190, 180);
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.fillRect(117, 118, 22, 46);
    ctx.strokeRect(117, 118, 22, 46);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(88, 128, 24, 16, 0.24, 0, Math.PI * 2);
    ctx.ellipse(168, 128, 24, 16, -0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(92, 129, 4.5, 0, Math.PI * 2);
    ctx.arc(164, 129, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(94, 180, 68, 19, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    [108, 148].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 7, 199); ctx.lineTo(fx, 181); ctx.lineTo(fx + 7, 199);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'demon') {
    ctx.fillStyle = '#b91c1c';
    [[64, 148, 8], [192, 150, 7], [72, 96, 6], [184, 98, 6]].forEach(([sx, sy, sr]) => {
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    });
    [92, 164].forEach((ex, idx) => {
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
    ctx.moveTo(52, 72); ctx.lineTo(128, 108); ctx.lineTo(204, 72);
    ctx.lineTo(204, 0); ctx.lineTo(52, 0);
    ctx.closePath();
    ctx.fill();
    [92, 164].forEach((ex, idx) => {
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
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(54, 108, 148, 44, 10);
    ctx.fill();
    ctx.stroke();
    [94, 162].forEach((ex, idx) => {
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
      [108, 128, 148].forEach((sx, i) => {
        ctx.beginPath();
        ctx.moveTo(sx - 5, 16); ctx.lineTo(sx + 5, 16); ctx.lineTo(sx + (i - 1) * 2, 94);
        ctx.closePath();
        ctx.fill();
      });
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(76, 162); ctx.quadraticCurveTo(128, 148, 180, 162); ctx.quadraticCurveTo(128, 156, 76, 162);
      ctx.fill();
    }
    if (profile.headType === 'scarred') {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(82, 90); ctx.lineTo(104, 106);
      ctx.moveTo(104, 90); ctx.lineTo(82, 106);
      ctx.stroke();
    }

    const browColor = profile.headType === 'master' ? '#f8fafc' : '#18181b';
    const irisColor = profile.headType === 'warrior' ? '#4a2c18' : profile.headType === 'master' ? '#3b2416' : '#1e293b';

    drawStandardEye(ctx, 92, 132, 1, {
      iris: irisColor,
      browColor,
      eyelashes: profile.eyelashes,
      browAngle: expr.browAngle,
      browHeight: expr.browHeight,
      lidSquash: expr.lidSquash,
    });
    drawStandardEye(ctx, 164, 132, -1, {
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
    ctx.arc(128, 152, 3.2, 0, Math.PI * 2);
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
      tmp.getContext('2d').drawImage(off, 28, 44, 200, 176, 0, 0, 160, 160);
      return tmp.toDataURL('image/png');
    },
  };
}
