import { BufferImageSource, Mesh, MeshGeometry, Shader, UniformGroup, type Texture } from 'pixi.js'
import { depth, theme } from './app'
import { getRenderPosition, getView } from './camera'
import { now } from './clock'
import { activeLights } from './lights'
import type { Player } from '../game/player'
import type { SolidGrid } from '../themes/types'

const DEFAULT_REACH = 0.1
const MAX_REACH = 0.3
const THICKNESS = 30
const MAX_LIGHTS = 8
const EYE_MS = 220
const PLAYER_PULL = 0.7

export const reach = readReach()
export const eye = { x: 0.5, y: 0.5 }

const style = new UniformGroup({
    uEye: { value: new Float32Array(2), type: 'vec2<f32>' },
    uCells: { value: new Float32Array(2), type: 'vec2<f32>' },
    uTile: { value: new Float32Array(2), type: 'vec2<f32>' },
    uReach: { value: reach, type: 'f32' },
    uBase: { value: new Float32Array(3), type: 'vec3<f32>' },
    uLights: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
    uColors: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
})

let size = { width: 0, height: 0 }
let last = 0

export function mountDepth(grid: SolidGrid, art: Texture) {
    for (const child of depth.removeChildren()) child.destroy()
    if (!reach) return
    const { cols, rows, tileW, tileH } = grid
    size = { width: cols * tileW, height: rows * tileH }
    const { uCells, uTile, uBase } = style.uniforms
    uCells.set([cols, rows])
    uTile.set([tileW, tileH])
    const base = Number(theme.clearColor)
    uBase.set([(base >> 16) / 255, ((base >> 8) & 255) / 255, (base & 255) / 255])
    const { width, height } = size
    const geometry = new MeshGeometry({
        positions: new Float32Array([0, 0, width, 0, width, height, 0, height]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    })
    const shader = Shader.from({
        gl: { vertex, fragment },
        resources: { uArt: art.source, uGrid: solidTexture(grid), style },
    })
    depth.addChild(new Mesh({ geometry, shader }))
    last = 0
}

export function moveEye(player: Player) {
    if (!reach || !size.width) return
    const view = getView()
    const at = getRenderPosition(player)
    const centreX = (innerWidth / 2 - view.offsetX) / view.scale
    const centreY = (innerHeight / 2 - view.offsetY) / view.scale
    const x = centreX + (at.x - centreX) * PLAYER_PULL
    const y = centreY + (at.y - centreY) * PLAYER_PULL
    const time = now()
    const k = last ? 1 - Math.exp(-Math.min(50, time - last) / EYE_MS) : 1
    last = time
    eye.x += (x - eye.x) * k
    eye.y += (y - eye.y) * k
    style.uniforms.uEye[0] = eye.x
    style.uniforms.uEye[1] = eye.y
    copyLights()
    style.update()
}

function copyLights() {
    const { uLights, uColors } = style.uniforms
    const pool = activeLights()
    let count = 0
    for (let i = 0; pool && i < pool.cap && count < MAX_LIGHTS; i++) {
        const slot = pool.slots[i]
        if (slot.power <= 0.004) continue
        const at = count++ * 4
        uLights[at] = slot.x
        uLights[at + 1] = slot.y
        uLights[at + 2] = slot.style.radius * 1.5
        uLights[at + 3] = slot.power
        uColors[at] = (slot.color >> 16) / 255
        uColors[at + 1] = ((slot.color >> 8) & 255) / 255
        uColors[at + 2] = (slot.color & 255) / 255
    }
    for (; count < MAX_LIGHTS; count++) uLights[count * 4 + 3] = 0
}

function solidTexture(grid: SolidGrid) {
    const { cols, rows } = grid
    const resource = new Uint8Array(cols * rows * 4)
    for (let i = 0; i < cols * rows; i++)
        if (grid.solid(i % cols, Math.floor(i / cols))) resource.fill(255, i * 4, i * 4 + 4)
    return new BufferImageSource({ resource, width: cols, height: rows, scaleMode: 'linear' })
}

function readReach() {
    const param = new URLSearchParams(globalThis.location?.search ?? '').get('depth')
    if (param === null || param === '0') return 0
    const wanted = Number(param)
    return wanted > 0 && wanted < 1 ? Math.min(MAX_REACH, wanted) : DEFAULT_REACH
}

const vertex = `
in vec2 aPosition;
out vec2 vAt;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vAt = aPosition;
    vec3 at = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
    gl_Position = vec4(at.xy, 0.0, 1.0);
}`

// Each pixel follows its sight line from the front of the map to the back and stops at the first solid tile.
const fragment = `
precision highp float;
in vec2 vAt;
out vec4 finalColor;
uniform sampler2D uArt;
uniform sampler2D uGrid;
uniform vec2 uEye;
uniform vec2 uCells;
uniform vec2 uTile;
uniform float uReach;
uniform vec3 uBase;
uniform vec4 uLights[${MAX_LIGHTS}];
uniform vec4 uColors[${MAX_LIGHTS}];

bool solid(vec2 cell) {
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= uCells.x || cell.y >= uCells.y) return true;
    return texture(uGrid, (cell + 0.5) / uCells).r > 0.5;
}

vec3 material(vec2 at, vec2 normal, float into) {
    vec2 depth = abs(normal.x) > 0.5 ? vec2(uTile.x, 0.0) : vec2(0.0, uTile.y);
    float span = max(depth.x, depth.y) - 4.0;
    float fold = 2.0 + span - abs(mod(into, 2.0 * span) - span);
    vec4 art = texture(uArt, (at - normal * fold) / (uCells * uTile));
    return art.rgb + uBase * 0.4 * (1.0 - art.a);
}

void main() {
    vec2 ray = (vAt - uEye) * uReach;
    vec2 cell = floor(vAt / uTile);
    if (solid(cell)) {
        finalColor = vec4(uBase * 0.3, 1.0);
        return;
    }
    vec2 way = vec2(ray.x < 0.0 ? -1.0 : 1.0, ray.y < 0.0 ? -1.0 : 1.0);
    vec2 pace = uTile / max(abs(ray), vec2(1e-4));
    vec2 next = ((cell + max(way, 0.0)) * uTile - vAt) / (way * max(abs(ray), vec2(1e-4)));
    vec2 normal = vec2(0.0);
    float t = 0.0;
    bool hit = false;
    for (int i = 0; i < 24; i++) {
        if (next.x < next.y) {
            t = next.x;
            next.x += pace.x;
            cell.x += way.x;
            normal = vec2(-way.x, 0.0);
        } else {
            t = next.y;
            next.y += pace.y;
            cell.y += way.y;
            normal = vec2(0.0, -way.y);
        }
        if (t > 1.0) break;
        if (solid(cell)) {
            hit = true;
            break;
        }
    }
    if (!hit) {
        vec2 back = vAt + ray;
        float near = texture(uGrid, back / (uCells * uTile)).r;
        finalColor = vec4(0.0, 0.0, 0.0, near * 0.3);
        return;
    }
    vec2 at = vAt + ray * t;
    float into = t * ${THICKNESS.toFixed(1)};
    float facing = normal.y < -0.5 ? 0.95 : normal.y > 0.5 ? 0.34 : 0.6;
    float corner = texture(uGrid, (at + normal * uTile * 0.55) / (uCells * uTile)).r;
    vec3 color = material(at, normal, into);
    vec3 light = vec3(facing * mix(0.95, 0.4, t) * (1.0 - 0.45 * corner));
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
        vec4 lamp = uLights[i];
        if (lamp.w <= 0.0) continue;
        vec3 toward = vec3(lamp.xy - at, into);
        float far = length(toward);
        float fade = max(0.0, 1.0 - far * far / (lamp.z * lamp.z));
        float lambert = max(0.0, dot(normal, toward.xy) / max(far, 1.0));
        light += uColors[i].rgb * lamp.w * fade * fade * lambert * 4.0;
    }
    finalColor = vec4(color * light, 1.0);
}`
