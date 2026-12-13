// Shaders for the image planes. The vertex shader moves the plane (strip curve,
// edge ripple, flight bend and curl, click pulse); the fragment shader colors it
// (cover-fit, hover ripple).

export const mediaVertex = /* glsl */ `
  uniform float uTime;
  uniform vec2 uViewport;      // CSS px
  uniform vec2 uPlaneSize;     // CSS px

  // Strip (jesperlandberg.com)
  uniform float uWave;         // 0 = flat, 1 = strip card
  uniform float uSpeed;        // strip speed, px per frame
  uniform float uIdleWave;
  uniform float uSpeedWave;
  uniform float uMaxSpeed;
  uniform float uCylinder;

  // Page transition (davidfaure.eu)
  uniform float uBend;         // paper bend while flying
  uniform float uCurl;         // edge curl while flying
  uniform float uPulse;        // click ripple strength
  uniform float uPulseTime;    // ripple travel 0..1

  // Hover (jesperlandberg.com): the card's surface and its edges wobble around the cursor
  uniform vec2 uMouse;         // plane uv under the cursor
  uniform float uHoverAmt;     // 0..1
  uniform float uEdgeWave;     // px the edges move near the cursor
  uniform float uEdgeFreq;     // wave count across the card
  uniform float uEdgeSpeed;    // how fast the waves travel out from the cursor

  varying vec2 vUv;

  const float PI = 3.14159265;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);

    float speed = min(abs(uSpeed), uMaxSpeed);

    // Inside of a cylinder: cards toward the screen edges come toward you.
    float nx = world.x / uViewport.x;
    world.z += nx * nx * uCylinder * uViewport.x * uWave;

    // Top and bottom edges ripple like fabric, more the faster the strip moves.
    float edge = (uv.y - 0.5) * 2.0;
    float amp = uWave * (uIdleWave + speed * uSpeedWave);
    world.y += edge * amp * sin(world.x * 0.0042 + uTime * 1.1);
    world.z += uWave * speed * 0.35 * sin(uv.x * PI) * sin(uTime * 0.8 + world.x * 0.002);

    // Flight: bend like paper and curl the bottom edge.
    world.z += uBend * sin(uv.x * PI) * uPlaneSize.x * 0.16;
    world.z += uCurl * pow(1.0 - uv.y, 3.0) * uPlaneSize.y * 0.4;

    // Hover: waves travel out from the cursor across the card. Every point moves along
    // the line from the cursor, so the outline itself bends, not just the picture.
    if (uHoverAmt > 0.001) {
      vec2 p = (uv - uMouse) * uPlaneSize;              // px from the cursor
      float d = length(p) / max(uPlaneSize.x, uPlaneSize.y);
      vec2 dir = length(p) > 0.001 ? normalize(p) : vec2(0.0);
      float wave = sin(d * uEdgeFreq - uTime * uEdgeSpeed) * exp(-d * 2.2);
      float push = exp(-d * d * 9.0);                   // the card swells under the cursor
      world.xy += dir * (wave * 0.6 + push * 0.4) * uEdgeWave * uHoverAmt;
      world.z += (wave * 0.5 + push) * uEdgeWave * 1.6 * uHoverAmt;
    }

    // Click pulse spreading out from the center.
    float d = distance(uv, vec2(0.5));
    world.z += uPulse * sin(d * 22.0 - uPulseTime * 14.0) * exp(-d * 2.5) * 14.0;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const mediaFragment = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uImageSize;     // texture px
  uniform vec2 uPlaneSize;     // CSS px
  uniform float uAlpha;
  uniform float uTime;

  // Hover ripple
  uniform vec2 uMouse;         // plane uv under the cursor
  uniform float uHoverAmt;     // 0..1
  uniform float uRippleStrength;
  uniform float uRippleFreq;
  uniform float uRippleSpeed;
  uniform float uBulge;

  varying vec2 vUv;

  // Like CSS object-fit: cover
  vec2 coverUv(vec2 uv) {
    vec2 ratio = vec2(
      min((uPlaneSize.x / uPlaneSize.y) / (uImageSize.x / uImageSize.y), 1.0),
      min((uPlaneSize.y / uPlaneSize.x) / (uImageSize.y / uImageSize.x), 1.0)
    );
    return vec2(uv.x * ratio.x + (1.0 - ratio.x) * 0.5, uv.y * ratio.y + (1.0 - ratio.y) * 0.5);
  }

  void main() {
    vec2 uv = vUv;

    if (uHoverAmt > 0.001) {
      float aspect = uPlaneSize.x / uPlaneSize.y;
      vec2 p = uv - uMouse;
      p.x *= aspect;
      float d = length(p);
      vec2 dir = d > 0.0001 ? p / d : vec2(0.0);
      // rings travelling out from the cursor, fading with distance
      float ring = sin(d * uRippleFreq - uTime * uRippleSpeed) * exp(-d * 6.0);
      // a soft lens bulge right under the cursor
      float lens = exp(-d * d * 18.0) * uBulge;
      vec2 offset = dir * ring * uRippleStrength - p * lens;
      offset.x /= aspect;
      uv += offset * uHoverAmt;
    }

    vec4 color = texture2D(uTexture, clamp(coverUv(uv), 0.0, 1.0));
    gl_FragColor = vec4(color.rgb, uAlpha);
  }
`;
