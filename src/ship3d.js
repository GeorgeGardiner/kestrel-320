// Shared Hidden-Line Solid-Face 3D Wireframe Renderer & Player Kestrel Fighter Mesh.
// Local ship axes: +X = nose forward, -Y = dorsal up, +Z = starboard (into screen).

const KESTREL_PARTS = [
  // 1. Sleek Faceted Delta Fuselage & Raised Canopy
  {
    center: [-1.5, 0.2, 0.0],
    verts: [
      [13.5, 0.6, 0.0],   // 0: Nose tip
      [1.8, -3.5, 0.0],   // 1: Canopy dorsal peak
      [1.8, 0.5, -2.9],   // 2: Mid port
      [1.8, 0.5, 2.9],    // 3: Mid starboard
      [1.8, 2.5, 0.0],    // 4: Mid belly
      [-10.2, -1.7, 0.0], // 5: Tail top
      [-10.2, 0.4, -2.4], // 6: Tail port
      [-10.2, 0.4, 2.4],  // 7: Tail starboard
      [-10.2, 1.8, 0.0],  // 8: Tail belly
    ],
    faces: [
      [0, 1, 2],
      [0, 3, 1],
      [0, 2, 4],
      [0, 4, 3],
      [1, 5, 6, 2],
      [1, 3, 7, 5],
      [2, 6, 8, 4],
      [4, 8, 7, 3],
      [5, 7, 8, 6],
    ],
  },
  // 2. Port Swept Delta Wing (z < 0)
  {
    center: [-4.5, 0.8, -6.5],
    verts: [
      [2.8, 0.3, -2.4],
      [-9.2, 0.3, -2.4],
      [-9.8, 0.6, -11.6],
      [-5.2, 0.6, -11.6],
      [2.8, 1.3, -2.4],
      [-9.2, 1.3, -2.4],
      [-9.8, 1.2, -11.6],
      [-5.2, 1.2, -11.6],
    ],
    faces: [
      [0, 1, 2, 3],
      [4, 7, 6, 5],
      [0, 3, 7, 4],
      [1, 5, 6, 2],
      [3, 2, 6, 7],
    ],
  },
  // 3. Starboard Swept Delta Wing (z > 0)
  {
    center: [-4.5, 0.8, 6.5],
    verts: [
      [2.8, 0.3, 2.4],
      [-9.2, 0.3, 2.4],
      [-9.8, 0.6, 11.6],
      [-5.2, 0.6, 11.6],
      [2.8, 1.3, 2.4],
      [-9.2, 1.3, 2.4],
      [-9.8, 1.2, 11.6],
      [-5.2, 1.2, 11.6],
    ],
    faces: [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [3, 7, 6, 2],
    ],
  },
  // 4. Swept Dorsal Tail Fin
  {
    center: [-7.6, -3.5, 0.0],
    verts: [
      [-3.5, -1.8, -0.35],
      [-9.8, -1.4, -0.35],
      [-10.4, -6.8, 0.0],
      [-3.5, -1.8, 0.35],
      [-9.8, -1.4, 0.35],
    ],
    faces: [
      [0, 2, 1],
      [3, 4, 2],
      [0, 3, 2],
      [1, 2, 4],
    ],
  },
];

/**
 * Render any multi-part 3D mesh with hidden-line solid opaque dark faces
 * and crisp glowing monochrome wireframe edges.
 * Each part can define `faces` (closed convex polygons) and/or `struts` (3D line segments [a, b]).
 */
export function drawWireSolid3D(ctx, parts, sx, sy, rx, ry, rz, options = {}) {
  const {
    flash = false,
    fillColor = '#050507',
    strokeColor = '#ffffff',
    strutColor = '#c4c4d0',
    lineWidth = 0.85,
    perspDist = 78,
  } = options;

  const cx = Math.cos(rx), sxR = Math.sin(rx);
  const cy = Math.cos(ry), syR = Math.sin(ry);
  const cz = Math.cos(rz), szR = Math.sin(rz);

  const rotatePt = ([vx, vy, vz]) => {
    const y1 = vy * cx - vz * sxR;
    const z1 = vy * sxR + vz * cx;
    const x2 = vx * cy + z1 * syR;
    const z2 = -vx * syR + z1 * cy;
    const x3 = x2 * cz - y1 * szR;
    const y3 = x2 * szR + y1 * cz;
    return [x3, y3, z2];
  };

  const drawItems = [];

  for (let p = 0; p < parts.length; p++) {
    const part = parts[p];
    const rotVerts = part.verts.map(rotatePt);
    const proj = rotVerts.map(([x3, y3, z2]) => {
      const persp = perspDist / (perspDist + z2);
      return [sx + x3 * persp, sy + y3 * persp];
    });

    if (part.struts) {
      for (let s = 0; s < part.struts.length; s++) {
        const [a, b] = part.struts[s];
        const avgZ = (rotVerts[a][2] + rotVerts[b][2]) * 0.5;
        drawItems.push({
          kind: 'strut',
          a: proj[a],
          b: proj[b],
          z: avgZ,
          color: part.strutColor || strutColor,
        });
      }
    }

    if (!part.faces) continue;
    const partCenter = rotatePt(part.center || [0, 0, 0]);

    for (let f = 0; f < part.faces.length; f++) {
      const face = part.faces[f];
      const v0 = rotVerts[face[0]];
      const v1 = rotVerts[face[1]];
      const v2 = rotVerts[face[2]];

      let centX = 0, centY = 0, centZ = 0;
      for (let k = 0; k < face.length; k++) {
        centX += rotVerts[face[k]][0];
        centY += rotVerts[face[k]][1];
        centZ += rotVerts[face[k]][2];
      }
      centX /= face.length;
      centY /= face.length;
      centZ /= face.length;

      if (!part.doubleSided) {
        const ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
        const bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
        let nx = ay * bz - az * by;
        let ny = az * bx - ax * bz;
        let nz = ax * by - ay * bx;

        const ox = centX - partCenter[0];
        const oy = centY - partCenter[1];
        const oz = centZ - partCenter[2];
        if (nx * ox + ny * oy + nz * oz < 0) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        if (nz >= 0) continue;
      }

      drawItems.push({
        kind: 'face',
        pts: face.map((idx) => proj[idx]),
        z: centZ,
        fill: part.fillColor || fillColor,
        stroke: part.strokeColor || strokeColor,
      });
    }
  }

  // Painter's algorithm: far-to-near
  drawItems.sort((a, b) => b.z - a.z);

  ctx.save();
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';

  for (let i = 0; i < drawItems.length; i++) {
    const item = drawItems[i];
    if (item.kind === 'strut') {
      ctx.strokeStyle = flash ? '#ffffff' : item.color;
      ctx.beginPath();
      ctx.moveTo(item.a[0], item.a[1]);
      ctx.lineTo(item.b[0], item.b[1]);
      ctx.stroke();
      continue;
    }

    const { pts } = item;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      ctx.lineTo(pts[k][0], pts[k][1]);
    }
    ctx.closePath();

    ctx.fillStyle = flash ? '#ffffff' : item.fill;
    ctx.fill();

    ctx.strokeStyle = flash ? '#ffffff' : item.stroke;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawShip3D(ctx, sx, sy, pitch, roll, yaw) {
  drawWireSolid3D(ctx, KESTREL_PARTS, sx, sy, roll, yaw, pitch, {
    fillColor: '#050507',
    strokeColor: '#ffffff',
    lineWidth: 0.85,
  });
}
