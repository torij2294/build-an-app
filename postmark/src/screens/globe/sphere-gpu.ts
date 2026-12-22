// The grid never changes. The vertex shader rotates it for the camera, using
// the same screen projection as the HTML stamps. Reuse each satellite texture
// until the corresponding entry leaves the CPU-side tile cache.
const vertexSource = `
attribute vec2 grid;
uniform vec3 tile;
uniform vec4 uvRect;
uniform vec2 radius;
uniform vec3 view;
varying vec2 uv;
void main() {
  vec2 world = (tile.xy + grid) * tile.z;
  float dl = (world.x - 0.5) * 6.283185307 - view.z;
  float phi = 2.0 * atan(exp(3.14159265 * (1.0 - 2.0 * world.y))) - 1.570796327;
  if (world.y <= 0.0) phi = 1.570796327;
  if (world.y >= 1.0) phi = -1.570796327;
  float s = sin(phi), c = cos(phi), x = c * sin(dl), z = c * cos(dl);
  float front = view.x * s + view.y * z;
  gl_Position = vec4(vec2(x, view.y * s - view.x * z) * radius, 1.0 - front, 1.0);
  uv = uvRect.xy + grid * uvRect.zw;
}`;
const fragmentSource = `
precision mediump float;
varying vec2 uv;
uniform sampler2D mapTile;
uniform float opacity;
void main() { gl_FragColor = texture2D(mapTile, uv) * opacity; }
`;

export function createSphereGPU(
  above: HTMLCanvasElement,
  invalidate: () => void,
) {
  const layer = document.createElement("canvas");
  layer.className = above.className;
  layer.style.pointerEvents = "none";
  layer.setAttribute("aria-hidden", "true");
  const gl = layer.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const positions = gl.createBuffer(),
    indices = gl.createBuffer();
  if (!positions || !indices) {
    gl.deleteProgram(program);
    gl.deleteBuffer(positions);
    gl.deleteBuffer(indices);
    return null;
  }
  const div = 16,
    coords: number[] = [],
    triangles: number[] = [];
  for (let j = 0; j <= div; j++) {
    for (let i = 0; i <= div; i++) {
      coords.push(i / div, j / div);
      if (i === div || j === div) continue;
      const a = j * (div + 1) + i,
        b = a + div + 1;
      triangles.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, positions);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(coords), gl.STATIC_DRAW);
  const grid = gl.getAttribLocation(program, "grid");
  gl.enableVertexAttribArray(grid);
  gl.vertexAttribPointer(grid, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(triangles),
    gl.STATIC_DRAW,
  );
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const tile = uniform("tile"),
    uvRect = uniform("uvRect"),
    radius = uniform("radius");
  const view = uniform("view"),
    alpha = uniform("opacity");
  const textures = new Map<HTMLImageElement, WebGLTexture>();
  let lost = false;
  function fallback() {
    lost = true;
    layer.hidden = true;
    layer.style.display = "none";
    invalidate();
  }
  layer.addEventListener("webglcontextlost", fallback);
  above.before(layer);
  return {
    begin(
      sin: number,
      cos: number,
      lon: number,
      rx: number,
      ry: number,
      visible: boolean,
    ) {
      if (lost) return false;
      if (layer.width !== above.width || layer.height !== above.height) {
        layer.width = above.width;
        layer.height = above.height;
        gl.viewport(0, 0, layer.width, layer.height);
      }
      layer.style.display = visible ? "block" : "none";
      if (!visible) return false;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(view, sin, cos, lon);
      gl.uniform2f(radius, rx, ry);
      return true;
    },
    draw(
      img: HTMLImageElement,
      x: number,
      y: number,
      n: number,
      opacity: number,
      u: number,
      v: number,
      w: number,
      h: number,
    ) {
      if (lost) return;
      const texture = textures.get(img);
      if (texture) gl.bindTexture(gl.TEXTURE_2D, texture);
      else {
        const fresh = gl.createTexture();
        if (!fresh) {
          fallback();
          return;
        }
        textures.set(img, fresh);
        gl.bindTexture(gl.TEXTURE_2D, fresh);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        try {
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            img,
          );
        } catch {
          fallback();
          return;
        }
      }
      const iw = img.naturalWidth,
        ih = img.naturalHeight;
      gl.uniform4f(uvRect, u / iw, v / ih, w / iw, h / ih);
      gl.uniform3f(tile, x, y, 1 / n);
      gl.uniform1f(alpha, opacity);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
    },
    release(img: HTMLImageElement) {
      const texture = textures.get(img);
      if (texture) gl.deleteTexture(texture);
      textures.delete(img);
    },
    dispose() {
      layer.removeEventListener("webglcontextlost", fallback);
      layer.remove();
      for (const texture of textures.values()) gl.deleteTexture(texture);
      textures.clear();
      gl.deleteBuffer(positions);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    },
  };
}
