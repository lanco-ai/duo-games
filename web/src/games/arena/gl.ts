// A very small WebGL renderer for flat-shaded, low-poly scenes: coloured
// boxes, cones and cylinders lit by one sun, with fog in the distance.
// It keeps the 3D game well under the size budget a full engine would need.

export type Mat = Float32Array;

export const mat = {
  perspective(fov: number, aspect: number, near: number, far: number): Mat {
    const f = 1 / Math.tan(fov / 2),
      nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  },
  lookAt(e: number[], c: number[], up = [0, 1, 0]): Mat {
    let zx = e[0] - c[0],
      zy = e[1] - c[1],
      zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz) || 1;
    zx /= l;
    zy /= l;
    zz /= l;
    let xx = up[1] * zz - up[2] * zy,
      xy = up[2] * zx - up[0] * zz,
      xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l;
    xy /= l;
    xz /= l;
    const yx = zy * xz - zz * xy,
      yy = zz * xx - zx * xz,
      yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]),
      -(yx * e[0] + yy * e[1] + yz * e[2]),
      -(zx * e[0] + zy * e[1] + zz * e[2]),
      1,
    ]);
  },
  mul(a: Mat, b: Mat): Mat {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
        o[i * 4 + j] = s;
      }
    return o;
  },
  /** Move to (x, y, z), turn by `a` around the vertical axis, scale by s. */
  place(x: number, y: number, z: number, a = 0, s = 1): Mat {
    const c = Math.cos(a) * s,
      n = Math.sin(a) * s;
    return new Float32Array([c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, x, y, z, 1]);
  },
};

/** Project a world point to canvas pixels; null when behind the camera. */
export function project(vp: Mat, x: number, y: number, z: number, w: number, h: number) {
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12],
    cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13],
    cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  if (cw <= 0.1) return null;
  return { x: ((cx / cw + 1) / 2) * w, y: ((1 - cy / cw) / 2) * h };
}

const rgb = (c: number) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

/** Collects triangles (position, normal, colour) for one mesh. */
export class Builder {
  v: number[] = [];
  tri(a: number[], b: number[], c: number[], col: number) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      wx = c[0] - a[0],
      wy = c[1] - a[1],
      wz = c[2] - a[2];
    let nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const k = rgb(col);
    for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], nx, ny, nz, k[0], k[1], k[2]);
  }
  quad(a: number[], b: number[], c: number[], d: number[], col: number) {
    this.tri(a, b, c, col);
    this.tri(a, c, d, col);
  }
  /** An upright box centred on (x, z), from height y up by h. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, top = col) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      y1 = y + h;
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top);
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col);
  }
  /** A flat rectangle lying on the ground at height y. */
  flat(x: number, y: number, z: number, w: number, d: number, col: number) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col);
  }
  /** A cone (n sides) standing on (x, y, z). With r2 it is a cylinder or frustum. */
  cone(x: number, y: number, z: number, r: number, h: number, col: number, n = 7, r2 = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 1) / n) * Math.PI * 2;
      const p = [x + Math.cos(a) * r, y, z + Math.sin(a) * r],
        q = [x + Math.cos(b) * r, y, z + Math.sin(b) * r];
      if (r2 > 0) {
        const p2 = [x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2],
          q2 = [x + Math.cos(b) * r2, y + h, z + Math.sin(b) * r2];
        this.quad(p, p2, q2, q, col);
        this.tri([x, y + h, z], q2, p2, col);
      } else this.tri(p, [x, y + h, z], q, col);
    }
  }
  /** A diamond (octahedron) centred at (x, y, z). */
  gem(x: number, y: number, z: number, r: number, col: number) {
    const t = [x, y + r * 1.4, z],
      b = [x, y - r * 1.4, z],
      ring = [
        [x + r, y, z],
        [x, y, z + r],
        [x - r, y, z],
        [x, y, z - r],
      ];
    for (let i = 0; i < 4; i++) {
      const p = ring[i],
        q = ring[(i + 1) % 4];
      this.tri(p, t, q, col);
      this.tri(q, b, p, col);
    }
  }
}

// The chase camera sits 19 world units behind the walker. Cut away only
// foreground scenery between the lens and the walker, keeping the ground,
// roads and the walker's whole head visible even beneath the gate beam.
const VS = `attribute vec3 p;attribute vec3 n;attribute vec3 c;
uniform mat4 vp;uniform mat4 m;uniform vec3 sun;
varying vec3 vc;varying vec2 cut;
void main(){vec4 w=m*vec4(p,1.);gl_Position=vp*w;
cut=vec2(gl_Position.w,w.y);
vec3 nn=normalize(mat3(m)*n);float l=max(dot(nn,sun),0.);
vc=c*(.64+.46*l);}`;
const FS = `precision mediump float;varying vec3 vc;uniform vec3 sky;
varying vec2 cut;
void main(){
if(cut.x<17.0 && cut.y>0.26)discard;
float fog=clamp((cut.x-90.)/150.,0.,.9);
gl_FragColor=vec4(mix(vc,sky,fog),1.);}`;

export interface Mesh {
  buf: WebGLBuffer;
  count: number;
}

export function renderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const at = (k: string) => gl.getAttribLocation(prog, k),
    un = (k: string) => gl.getUniformLocation(prog, k);
  const A = [at("p"), at("n"), at("c")],
    U = { vp: un("vp"), m: un("m"), sun: un("sun"), sky: un("sky") };
  A.forEach((a) => gl.enableVertexAttribArray(a));
  gl.enable(gl.DEPTH_TEST);
  const SKY = [0.84, 0.92, 0.98];
  const sun = [0.45, 0.8, 0.35],
    sl = Math.hypot(sun[0], sun[1], sun[2]);
  gl.uniform3f(U.sun, sun[0] / sl, sun[1] / sl, sun[2] / sl);
  gl.uniform3f(U.sky, SKY[0], SKY[1], SKY[2]);
  return {
    gl,
    mesh(b: Builder): Mesh {
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.v), gl.STATIC_DRAW);
      return { buf, count: b.v.length / 9 };
    },
    frame(w: number, h: number, vp: Mat) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(SKY[0], SKY[1], SKY[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(U.vp, false, vp);
    },
    draw(m: Mesh, model: Mat) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
      A.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12));
      gl.uniformMatrix4fv(U.m, false, model);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    },
  };
}
