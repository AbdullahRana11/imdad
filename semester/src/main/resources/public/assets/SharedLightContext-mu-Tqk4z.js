const g=`
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`,_=`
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
`;class p{offscreen=null;gl=null;program=null;uTime=null;uMode=null;uFocus=null;initialized=!1;lastActivity=Date.now();listeningIdle=!1;ensureIdleListener(){if(this.listeningIdle||typeof window>"u")return;this.listeningIdle=!0;const i=()=>{this.lastActivity=Date.now()};window.addEventListener("pointermove",i,{passive:!0}),window.addEventListener("keydown",i,{passive:!0})}isIdle(){return this.ensureIdleListener(),Date.now()-this.lastActivity>6e4}renderWebGLPass(i,u,f,h,d,m){if(typeof document>"u")return null;if(!this.initialized){this.initialized=!0;try{const r=document.createElement("canvas");r.width=256,r.height=128;const e=r.getContext("webgl",{alpha:!0,antialias:!1,preserveDrawingBuffer:!0});if(e){const a=e.createShader(e.VERTEX_SHADER);e.shaderSource(a,g),e.compileShader(a);const s=e.createShader(e.FRAGMENT_SHADER);if(e.shaderSource(s,_),e.compileShader(s),e.getShaderParameter(a,e.COMPILE_STATUS)&&e.getShaderParameter(s,e.COMPILE_STATUS)){const o=e.createProgram();if(e.attachShader(o,a),e.attachShader(o,s),e.linkProgram(o),e.getProgramParameter(o,e.LINK_STATUS)){const v=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,v),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const l=e.getAttribLocation(o,"a_pos");e.enableVertexAttribArray(l),e.vertexAttribPointer(l,2,e.FLOAT,!1,0,0),this.offscreen=r,this.gl=e,this.program=o,this.uTime=e.getUniformLocation(o,"u_time"),this.uMode=e.getUniformLocation(o,"u_mode"),this.uFocus=e.getUniformLocation(o,"u_focus")}}}}catch{this.gl=null}}if(!this.gl||!this.offscreen||!this.program)return null;const n=Math.min(320,Math.max(96,Math.round(i*.25))),c=Math.min(180,Math.max(48,Math.round(u*.25)));(this.offscreen.width!==n||this.offscreen.height!==c)&&(this.offscreen.width=n,this.offscreen.height=c);const t=this.gl;return t.viewport(0,0,n,c),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.useProgram(this.program),t.uniform1f(this.uTime,f),t.uniform1f(this.uMode,h),t.uniform2f(this.uFocus,d,1-m),t.drawArrays(t.TRIANGLE_STRIP,0,4),this.offscreen}}const A=new p;export{A as s};
