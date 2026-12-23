import { Mesh, Shader, Texture, UniformGroup } from 'pixi.js'

const mode = new URLSearchParams(location.search).get('light')
const vertex = `
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
out vec2 vWorld;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform highp vec2 uAt;
void main() {
    vUV = aUV;
    vWorld = aPosition + uAt;
    gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`

const fragment = `
in vec2 vUV;
in highp vec2 vWorld;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uSolid;
uniform highp vec2 uSize;
uniform highp vec2 uAt;
uniform vec3 uTint3;
uniform float uPower;
uniform float uRadius;
uniform float uRelief;
uniform float uOpen;
float height(vec2 at) {
    return dot(texture(uTexture, at / uSize).rgb, vec3(0.3, 0.6, 0.1));
}
void main() {
    vec3 paint = texture(uTexture, vWorld / uSize).rgb;
    float far = min(1.0, length(vUV - 0.5) * 2.0);
    float fall = (1.0 - far) * (1.0 - far);
    float shade = 1.0;
    if (uRelief > 0.0) {
        float e = 0.75;
        vec2 slope = vec2(
            height(vWorld + vec2(e, 0.0)) - height(vWorld - vec2(e, 0.0)),
            height(vWorld + vec2(0.0, e)) - height(vWorld - vec2(0.0, e)));
        vec3 normal = normalize(vec3(-slope * uRelief, 1.0));
        vec3 toLight = normalize(vec3(uAt - vWorld, uRadius * 0.3));
        shade = max(0.0, dot(normal, toLight)) * 1.5;
    }
    vec3 lit = uTint3 * (paint * 3.2 + 0.03) * fall * shade * uPower;
    float near = mix(uOpen, 1.0, texture(uSolid, vWorld / uSize).r);
    finalColor = vec4(lit * near, 0.0);
}`

let surface = null

export function setSurface(texture, grid) {
    surface = {
        solid: solidTexture(grid),
        texture,
        size: [grid.cols * grid.tileW, grid.rows * grid.tileH],
    }
}

export const spill = mode === 'tiles' ? 22 : 5

export function hasSurface() {
    return !!mode && !!surface
}

export function surfaceLight(geometry) {
    const light = new UniformGroup({
        uSize: { value: new Float32Array(surface.size), type: 'vec2<f32>' },
        uAt: { value: new Float32Array(2), type: 'vec2<f32>' },
        uTint3: { value: new Float32Array(3), type: 'vec3<f32>' },
        uPower: { value: 0, type: 'f32' },
        uRadius: { value: 1, type: 'f32' },
        uRelief: { value: mode === 'flat' ? 0 : 6, type: 'f32' },
        uOpen: { value: mode === 'tiles' ? 0.12 : 1, type: 'f32' },
    })
    const shader = Shader.from({
        gl: { vertex, fragment },
        resources: { uTexture: surface.texture.source, uSolid: surface.solid.source, light },
    })
    const mesh = new Mesh({ geometry, shader })
    mesh.blendMode = 'add'
    mesh.light = ({ x, y, color, power }, radius) => {
        const { uniforms } = light
        uniforms.uAt[0] = x
        uniforms.uAt[1] = y
        uniforms.uTint3[0] = (color >> 16) / 255
        uniforms.uTint3[1] = ((color >> 8) & 255) / 255
        uniforms.uTint3[2] = (color & 255) / 255
        uniforms.uPower = power * (mode === 'tiles' ? 1.8 : 1.6)
        uniforms.uRadius = radius
        light.update()
    }
    return mesh
}

function solidTexture(grid) {
    const canvas = document.createElement('canvas')
    canvas.width = grid.cols
    canvas.height = grid.rows
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, grid.cols, grid.rows)
    ctx.fillStyle = 'white'
    for (let row = 0; row < grid.rows; row++)
        for (let col = 0; col < grid.cols; col++)
            if (grid.solid(col, row)) ctx.fillRect(col, row, 1, 1)
    const texture = Texture.from(canvas)
    texture.source.scaleMode = 'nearest'
    return texture
}
