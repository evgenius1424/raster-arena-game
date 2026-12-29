import { Container, Mesh, MeshGeometry, RenderTexture, Shader, Sprite, UniformGroup } from 'pixi.js'
import type { LiveMap, Sea, SolidGrid } from '../themes/types'
import { renderer } from './app'
import { now } from './clock'
import { quality } from './quality'
import { addToScenery } from './scenery'
import { canvasTexture } from './textures'

// Every wave speed is a whole number of thousandths, so the pattern repeats after this many seconds.
const LOOP_S = 1000
const FRAME_MS = 40
const MAX_PIXELS = 120_000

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

const fragment = `
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uMirror;
uniform sampler2D uWaves;
uniform float uTime;
uniform float uAspect;
uniform float uMoon;
uniform float uFire;
uniform vec3 uDeep;
uniform vec3 uHaze;
void main() {
    float near = vUV.y;
    float away = 1.0 / (near + 0.075);
    vec2 water = vec2((vUV.x - 0.5) * uAspect * away * 1.5, away * 1.25);
    vec3 swell = texture(uWaves, water * 0.31 + uTime * vec2(0.006, 0.014), -0.9).rgb;
    vec3 chop = texture(uWaves, water * 0.83 + uTime * vec2(-0.017, 0.021), -0.9).rgb;
    vec3 ripple = texture(uWaves, water * 2.1 + uTime * vec2(0.031, 0.019), -0.9).rgb;
    vec2 slope = swell.xy * 0.9 + chop.xy * 0.75 + ripple.xy * 0.45 - 1.05;
    vec2 bend = slope * vec2(0.022, 0.085) * (0.25 + near);
    vec3 mirror = texture(uMirror, clamp(vUV + bend, 0.004, 0.996)).rgb;
    float shine = clamp(0.62 + slope.y * 0.75 - near * 0.2, 0.0, 1.0);
    vec3 color = mix(uDeep, mirror, shine);
    float crest = clamp((slope.y + slope.x * 0.25) * 1.9 - 0.12, 0.0, 1.0);
    crest *= crest * 1.5;
    vec2 across = (vUV.x + bend.x * 0.6 - vec2(uMoon, uFire)) * uAspect / (vec2(0.045, 0.03) + near * vec2(0.23, 0.12));
    vec2 path = 1.0 / (1.0 + across * across * (1.0 + across * across));
    color += vec3(0.86, 0.73, 0.55) * path.x * crest * (0.95 - near * 0.5);
    color += vec3(0.85, 0.30, 0.10) * path.y * crest * (0.6 / (1.0 + near * near * 26.0));
    color = mix(color, uHaze, max(0.0, 0.5 - near * 11.0));
    finalColor = vec4(color, 1.0);
}`

type Style = ReturnType<typeof createStyle>

let water: { style: Style; pass: { container: Container; target: RenderTexture } } | null = null
let drawn = -Infinity
const calm = matchMedia('(prefers-reduced-motion: reduce)')

export function mountSea(tiles: Container, grid: SolidGrid, { sea, scenery }: LiveMap) {
    water = null
    if (!sea) return
    const { x, y, width: w, height: h } = sea
    const mirror = canvasTexture(sea.mirror).source
    const waves = canvasTexture(sea.waves).source
    waves.addressMode = 'repeat'
    waves.autoGenerateMipmaps = true
    waves.style.mipmapFilter = 'nearest'
    const style = createStyle(sea)
    const geometry = new MeshGeometry(scenery ? wholeSea(sea) : openSea(sea, grid))
    const shader = Shader.from({
        gl: { vertex, fragment },
        resources: { uMirror: mirror, uWaves: waves, style },
    })
    const mesh = new Mesh({ geometry, shader })
    const container = new Container({ children: [mesh] })
    const target = RenderTexture.create({
        width: w,
        height: h,
        resolution: Math.min(1.5, Math.sqrt(MAX_PIXELS / (w * h))),
    })
    const surface = new Sprite(target)
    const place = new Container({ children: [surface] })
    surface.position.set(x, y)
    surface.blendMode = 'none'
    surface.once('destroyed', () => {
        container.destroy({ children: true })
        geometry.destroy()
        shader.destroy()
        mirror.destroy()
        waves.destroy()
    })
    if (scenery) addToScenery(place, sea.depth, true)
    else tiles.addChildAt(place, 0)
    water = { style, pass: { container, target } }
    renderer.render(water.pass)
}

export function drawSea() {
    if (!water || calm.matches || !quality.fx.props) return
    const time = now()
    if (Math.abs(time - drawn) < FRAME_MS) return
    drawn = time
    water.style.uniforms.uTime = (time / 1000) % LOOP_S
    renderer.render(water.pass)
}

// Leaves out the water that walls hide, so its shader never runs there.
function openSea(sea: Sea, { cols, tileW, tileH, solid }: SolidGrid) {
    const cells: number[] = []
    const end = sea.y + sea.height
    for (let row = Math.floor(sea.y / tileH); row * tileH < end; row++) {
        const top = Math.max(sea.y, row * tileH) - sea.y
        const bottom = Math.min(end, (row + 1) * tileH) - sea.y
        for (let col = 0; col < cols; col++) {
            if (solid(col, row)) continue
            const from = col
            while (col + 1 < cols && !solid(col + 1, row)) col++
            cells.push(from * tileW - sea.x, top, (col + 1) * tileW - sea.x, bottom)
        }
    }
    return quads(sea, cells)
}

function wholeSea(sea: Sea) {
    return quads(sea, [0, 0, sea.width, sea.height])
}

function quads({ width, height }: Sea, cells: number[]) {
    const positions: number[] = []
    const indices: number[] = []
    for (let i = 0; i < cells.length; i += 4) {
        const [left, top, right, bottom] = cells.slice(i, i + 4) as [number, number, number, number]
        positions.push(left, top, right, top, right, bottom, left, bottom)
        for (const corner of [0, 1, 2, 0, 2, 3]) indices.push(i + corner)
    }
    return {
        positions: new Float32Array(positions),
        uvs: new Float32Array(positions.map((at, i) => at / (i % 2 ? height : width))),
        indices: new Uint32Array(indices),
    }
}

function createStyle({ width, height, moon, fire, deep, haze }: Sea) {
    return new UniformGroup({
        uTime: { value: 0, type: 'f32' },
        uAspect: { value: width / height, type: 'f32' },
        uMoon: { value: moon, type: 'f32' },
        uFire: { value: fire, type: 'f32' },
        uDeep: { value: new Float32Array(deep), type: 'vec3<f32>' },
        uHaze: { value: new Float32Array(haze), type: 'vec3<f32>' },
    })
}
