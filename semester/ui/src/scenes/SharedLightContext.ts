/**
 * Single shared WebGL shader surface (with Canvas 2D fallback) used by ambient
 * Command Bar and Situation Stage scenes. Lazily initializes after first paint,
 * caps DPR at 2, throttles to ~14 fps, and pauses on hidden tab or 60s user idle.
 */

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_mode; // 0.0 = command bar, 1.0 = stage caustic
uniform vec2 u_focus;

void main() {
  vec2 uv = v_uv;
  float t = u_time;
  if (u_mode < 0.5) {
    // Slow pine-800 to pine-600 mesh drift + subtle lime corner bloom (<12%)
    float wave = 0.5 + 0.5 * sin(uv.x * 3.1 + t * 0.18 + cos(uv.y * 2.4 - t * 0.12));
    vec3 col = mix(vec3(0.062, 0.239, 0.188), vec3(0.121, 0.435, 0.321), wave * 0.65);
    float dBloom = distance(uv, vec2(0.95, 0.92));
    float bloom = smoothstep(0.65, 0.0, dBloom) * 0.11;
    col += vec3(0.776, 0.949, 0.415) * bloom;
    gl_FragColor = vec4(col, 0.42);
  } else {
    // 60-120s slow caustic field (4-7%) + gentle zone focus warmth
    float c1 = sin(uv.x * 5.0 + t * 0.08) * cos(uv.y * 4.5 - t * 0.06);
    float c2 = sin((uv.x + uv.y) * 6.0 - t * 0.05);
    float caustic = smoothstep(0.25, 0.95, 0.5 + 0.25 * (c1 + c2)) * 0.065;
    float focusGlow = smoothstep(0.48, 0.0, distance(uv, u_focus)) * 0.09;
    vec3 col = vec3(0.239, 0.839, 0.549) * caustic + vec3(0.776, 0.949, 0.415) * focusGlow;
    gl_FragColor = vec4(col, caustic + focusGlow);
  }
}
`;

class SharedLightManager {
  private offscreen: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private uTime: WebGLUniformLocation | null = null;
  private uMode: WebGLUniformLocation | null = null;
  private uFocus: WebGLUniformLocation | null = null;
  private initialized = false;
  private lastActivity = Date.now();
  private listeningIdle = false;

  private ensureIdleListener() {
    if (this.listeningIdle || typeof window === 'undefined') return;
    this.listeningIdle = true;
    const mark = () => {
      this.lastActivity = Date.now();
    };
    window.addEventListener('pointermove', mark, { passive: true });
    window.addEventListener('keydown', mark, { passive: true });
  }

  isIdle(): boolean {
    this.ensureIdleListener();
    return Date.now() - this.lastActivity > 60_000;
  }

  renderWebGLPass(
    width: number,
    height: number,
    timeSec: number,
    mode: 0 | 1,
    focusX: number,
    focusY: number,
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    if (!this.initialized) {
      this.initialized = true;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const gl = canvas.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: true });
        if (gl) {
          const vs = gl.createShader(gl.VERTEX_SHADER)!;
          gl.shaderSource(vs, VERT_SRC);
          gl.compileShader(vs);

          const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
          gl.shaderSource(fs, FRAG_SRC);
          gl.compileShader(fs);

          if (gl.getShaderParameter(vs, gl.COMPILE_STATUS) && gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
            const prog = gl.createProgram()!;
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
              const buf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, buf);
              gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
              const posLoc = gl.getAttribLocation(prog, 'a_pos');
              gl.enableVertexAttribArray(posLoc);
              gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

              this.offscreen = canvas;
              this.gl = gl;
              this.program = prog;
              this.uTime = gl.getUniformLocation(prog, 'u_time');
              this.uMode = gl.getUniformLocation(prog, 'u_mode');
              this.uFocus = gl.getUniformLocation(prog, 'u_focus');
            }
          }
        }
      } catch {
        this.gl = null;
      }
    }

    if (!this.gl || !this.offscreen || !this.program) return null;

    const targetW = Math.min(320, Math.max(96, Math.round(width * 0.25)));
    const targetH = Math.min(180, Math.max(48, Math.round(height * 0.25)));
    if (this.offscreen.width !== targetW || this.offscreen.height !== targetH) {
      this.offscreen.width = targetW;
      this.offscreen.height = targetH;
    }

    const gl = this.gl;
    gl.viewport(0, 0, targetW, targetH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform1f(this.uTime, timeSec);
    gl.uniform1f(this.uMode, mode);
    gl.uniform2f(this.uFocus, focusX, 1.0 - focusY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.offscreen;
  }
}

export const sharedLight = new SharedLightManager();
