import { Color, Mesh, MeshGeometry, RenderTexture, Shader, UniformGroup } from 'pixi.js'
import { renderer, stage, theme } from './app'
import { now } from './clock'
import { easeWipe } from './wipeEase'

const WIPE_MS = 760
const FADE_MS = 120

const vertex = `
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vUV = aUV;
    vec3 at = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
    gl_Position = vec4(at.xy, 0.0, 1.0);
}`

// Distances are in screen heights. "side" runs from -1 to 1 across the glass, left to right.
const fragment = `precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uOld;
uniform sampler2D uNew;
uniform vec3 uTint;
uniform float uAspect;
uniform float uWipe;
uniform float uFade;
const int TAPS = 9;
void main() {
    float halfWidth = min(0.24, uAspect * 0.24);
    float drift = uWipe * 7.0;
    float ripple = sin(vUV.y * 5.0 + drift) * 0.022 + sin(vUV.y * 11.0 - drift * 1.4) * 0.008;
    float middle = mix(-halfWidth - 0.09, uAspect + halfWidth + 0.09, uWipe);
    float side = (vUV.x * uAspect - middle - ripple) / halfWidth;
    float outside = abs(side) - 1.0;
    if (outside >= 0.0) {
        vec3 plain = side < 0.0 ? texture(uNew, vUV).rgb : texture(uOld, vUV).rgb;
        float shadow = 0.3 * exp(-outside * halfWidth / 0.022);
        finalColor = vec4(mix(plain * (1.0 - shadow), texture(uNew, vUV).rgb, uFade), 1.0);
        return;
    }
    float rim = pow(abs(side), 5.0);
    float bend = sign(side) * rim * 0.13 - side * 0.04;
    float lift = (vUV.y - 0.5) * -0.05 * (1.0 - side * side);
    float melt = 1.0 - side * side;
    float spread = 0.003 * melt * melt + 0.008 * rim;
    float turned = smoothstep(-0.65, 0.65, side);
    vec3 sum = vec3(0.0);
    vec3 weight = vec3(0.0);
    for (int i = 0; i < TAPS; i++) {
        float t = float(i) / float(TAPS - 1) * 2.0 - 1.0;
        vec2 at = vUV + vec2((bend + t * spread) / uAspect, lift);
        vec3 band = mix(vec3(1.0), clamp(1.4 - 1.6 * abs(t - vec3(-0.6, 0.0, 0.6)), 0.0, 1.0), rim);
        sum += mix(texture(uNew, at).rgb, texture(uOld, at).rgb, turned) * band;
        weight += band;
    }
    vec3 glass = sum / weight;
    float edge = (1.0 - abs(side)) * halfWidth;
    float lit = 0.55 + 0.45 * cos(vUV.y * 4.0 + (side < 0.0 ? 0.0 : 2.6));
    float shine = exp(-edge / 0.0035) * 0.65 * lit + exp(-edge / 0.03) * 0.14;
    float streak = exp(-pow((side + 0.55 - vUV.y * 0.25) / 0.16, 2.0)) * 0.07;
    glass = glass * 1.04 + mix(vec3(1.0), uTint, 0.35) * (shine + streak);
    finalColor = vec4(glass, 1.0);
}`

let cover = null
let latest = 0

export async function wipe(change) {
    const id = ++latest
    setCover(createCover())
    try {
        return await change()
    } finally {
        if (cover && id === latest) cover.armed = true
    }
}

// Returns what to draw this frame: the stage, or both pictures seen through the glass.
export function drawWipe() {
    if (!cover) return stage
    if (cover.armed) advance()
    return cover?.mesh ?? stage
}

addEventListener('resize', () => setCover(null))

// The first frame of the new scene uploads its art, so the clock starts on the second.
function advance() {
    const { uniforms } = cover.style
    if (cover.shown) {
        cover.start ??= now()
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        const t = (now() - cover.start) / (still ? FADE_MS : WIPE_MS)
        if (t >= 1) return setCover(null)
        if (still) uniforms.uFade = t
        else uniforms.uWipe = easeWipe(t)
    } else uniforms.uTint.set(new Color(theme.ui.accent).toRgbArray())
    cover.shown = true
    draw(stage, cover.after)
}

function createCover() {
    const { width, height } = renderer.screen
    const before = screenTexture()
    const after = screenTexture()
    draw(cover?.mesh ?? stage, before)
    const style = new UniformGroup({
        uTint: { value: new Float32Array(3), type: 'vec3<f32>' },
        uAspect: { value: width / height, type: 'f32' },
        uWipe: { value: 0, type: 'f32' },
        uFade: { value: 0, type: 'f32' },
    })
    const geometry = new MeshGeometry({
        positions: new Float32Array([0, 0, width, 0, width, height, 0, height]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    })
    const shader = Shader.from({
        gl: { vertex, fragment },
        resources: { uOld: before.source, uNew: after.source, style },
    })
    const mesh = new Mesh({ geometry, shader })
    return { mesh, before, after, style, armed: false, shown: false }
}

function screenTexture() {
    const { width, height } = renderer.screen
    return RenderTexture.create({
        width,
        height,
        resolution: renderer.resolution,
        antialias: true,
    })
}

function draw(container, target) {
    renderer.render({ container, target, clearColor: renderer.background.color })
}

function setCover(next) {
    if (cover) {
        const { mesh, before, after } = cover
        const { geometry, shader } = mesh
        mesh.destroy()
        geometry.destroy()
        shader.destroy()
        before.destroy(true)
        after.destroy(true)
    }
    cover = next
}
