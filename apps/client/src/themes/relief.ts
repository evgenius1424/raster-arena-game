import { radial, rgba } from './canvas'
import { surfaces } from './grid'
import type { Point, SolidGrid } from './types'

type Ctx = CanvasRenderingContext2D
interface Material {
    color: number
    polish: number
}
interface Light extends Point {
    color: string
    reach: number
    strength: number
}

// A cross section extruded along a run. Heights and distances use the same world units.
// Resolve the normals once per profile, independently of the canvas density.
export function relief(key: Point & { z: number }, ambient: number) {
    const length = Math.hypot(key.x, key.y, key.z)
    const lx = key.x / length,
        ly = key.y / length,
        lz = key.z / length
    const half = Math.sqrt(2 + 2 * lz)
    return (ctx: Ctx, material: Material, profile: [number, number][], horizontal = false) => {
        const size = profile[profile.length - 1][0]
        const gradient = ctx.createLinearGradient(
            0,
            0,
            horizontal ? size : 0,
            horizontal ? 0 : size,
        )
        const axis = horizontal ? lx : ly
        for (let i = 1; i < profile.length; i++) {
            const [a, h] = profile[i - 1]
            const [b, k] = profile[i]
            const slope = (h - k) / (b - a)
            const normal = 1 / Math.sqrt(1 + slope * slope)
            const dot = (axis * slope + lz) * normal
            const diffuse = ambient + Math.max(0, dot)
            const spec = material.polish * Math.pow(Math.max(0, (dot + normal) / half), 28)
            const channel = (shift: number) =>
                Math.round(
                    Math.sqrt(((material.color >> shift) & 255) ** 2 * diffuse + 65025 * spec),
                )
            const color = `rgb(${channel(16)},${channel(8)},${channel(0)})`
            const margin = Math.min(0.18, (b - a) * 0.36)
            gradient.addColorStop((a + margin) / size, color)
            gradient.addColorStop((b - margin) / size, color)
        }
        return gradient
    }
}

// Light and corner occlusion belong to the whole solid silhouette, across plate seams.
export function lightSolids(
    ctx: Ctx,
    map: SolidGrid,
    mask: Path2D,
    lights: Light[],
    shade: string,
) {
    ctx.save()
    ctx.clip(mask)
    for (const { x, y, reach, color, strength } of lights) {
        ctx.fillStyle = radial(ctx, x, y, reach, [
            [0, rgba(color, strength)],
            [0.38, rgba(color, strength * 0.46)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    const corner = radial(ctx, 0, 0, 13, [
        [0, rgba(shade, 0.65)],
        [1, rgba(shade, 0)],
    ])
    ctx.fillStyle = corner
    for (const { x, y } of surfaces(map).inner) {
        ctx.translate(x, y)
        ctx.fillRect(-13, -13, 26, 26)
        ctx.translate(-x, -y)
    }
    ctx.restore()
}
