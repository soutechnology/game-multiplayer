/** Những việc WebGL mà cảnh mở đầu và cảnh vùng đất đều cần. */
export const QUAD = "attribute vec2 p; varying vec2 s; void main() { s = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }";
export const NOISE = `
float bam(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float on(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bam(i), bam(i + vec2(1, 0)), f.x), mix(bam(i + vec2(0, 1)), bam(i + vec2(1, 1)), f.x), f.y); }`;

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export interface Painter {
  gl: WebGLRenderingContext;
  at: (name: string) => WebGLUniformLocation | null;
  /** `clear` cho ảnh có nền trong. Màu khi đó đã nhân sẵn với độ đục. */
  texture: (unit: number, image: TexImageSource, clear?: boolean) => void;
}

let cpu: boolean | undefined;
/**
 * Máy không có chip đồ hoạ thì vẽ cảnh bằng CPU, đủ nặng để treo cả máy: dùng ảnh tĩnh thay. Dò trên một canvas riêng,
 * vì canvas đã xin WebGL thì đen kín và che mất ảnh tĩnh nằm dưới.
 */
export function drawnByCpu(): boolean {
  if (cpu !== undefined) return cpu;
  const gl = document.createElement("canvas").getContext("webgl");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  cpu = !gl || /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return cpu;
}

/** Null khi máy không có WebGL, vẽ bằng CPU hoặc không dịch được mã vẽ; nơi gọi phải có hình thay thế. */
export function createPainter(canvas: HTMLCanvasElement, fragment: string): Painter | null {
  const gl = drawnByCpu() ? null : canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Không dịch được cảnh nền", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const textures: (WebGLTexture | null)[] = [];
  const texture = (unit: number, image: TexImageSource, clear = false) => {
    const format = clear ? gl.RGBA : gl.RGB;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, clear);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, (textures[unit] ??= gl.createTexture()));
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, key, value);
  };
  return { gl, at: (name) => gl.getUniformLocation(program, name), texture };
}

/** Phủ kín khung như object-fit: cover. Trả về phần ảnh nhìn thấy theo từng chiều. */
export function cover(width: number, height: number, aspect: number): [number, number] {
  const ratio = width / height / aspect;
  return ratio > 1 ? [1, 1 / ratio] : [ratio, 1];
}

/** Vẽ liên tục khi khung còn nằm trên màn hình, và báo mỗi khi đổi cỡ. `onSeen` báo lúc khung vào ra màn hình. Trả về hàm dừng. */
export function animate(canvas: HTMLCanvasElement, draw: () => void, resize: (width: number, height: number) => void, still = false, onSeen?: (visible: boolean) => void): () => void {
  let frame = 0;
  let visible = true;
  const loop = () => { draw(); frame = visible && !still ? requestAnimationFrame(loop) : 0; };
  const sized = new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientHeight) { resize(canvas.clientWidth, canvas.clientHeight); draw(); } });
  const seen = new IntersectionObserver(([entry]) => { visible = entry!.isIntersecting; onSeen?.(visible); if (visible && !frame) loop(); });
  sized.observe(canvas);
  seen.observe(canvas);
  return () => { visible = false; cancelAnimationFrame(frame); sized.disconnect(); seen.disconnect(); };
}
