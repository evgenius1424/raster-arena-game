type Ctx = CanvasRenderingContext2D

export const SLEIGH = { width: 108, height: 32 }

const SHADOW = '#17305f'
const HARNESS = '#2b4a80'
const DEER = [66, 81, 96]

export function drawSleigh(ctx: Ctx) {
    ctx.translate(0, 2)
    line(ctx, 'M30 16 Q48 20 62 14 T94 11', HARNESS, 0.9)
    for (const x of DEER) reindeer(ctx, x, 13 - (x - 66) * 0.09)
    fill(ctx, 'M4 11 Q3 21 10 22 H27 Q34 21 34 13 Q30 17 24 16 H12 Q9 15 8 9Z', SHADOW)
    fill(ctx, 'M8 15 Q5 5 12 5 Q19 5 17 15Z M19 16 V9 Q20 5 23.4 6 Q27 8 26 16Z', SHADOW)
    fill(ctx, 'M20 4.6 A2.6 2.6 0 1 0 25.2 4.6 A2.6 2.6 0 1 0 20 4.6Z', SHADOW)
    fill(ctx, 'M20 4 Q22 -1 26 1 L25.4 4Z', SHADOW)
    line(ctx, 'M3 26 H31 Q37 25.6 37 20 M11 22 V26 M26 22 V26', SHADOW, 1.5)
    fill(ctx, 'M103 7 A1 1 0 1 0 105 7 A1 1 0 1 0 103 7Z', '#ff6a5e')
}

function reindeer(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    fill(ctx, 'M-8 -1 Q-3 -4 2 -2 L4 -7 L8 -6 L7.4 -3.6 L5.4 -3.4 L3.6 3 Q-3 4 -8 2Z', SHADOW)
    line(
        ctx,
        'M-7 2 L-11 7 M-5 2 L-8 8 M2 2 L7 5.4 M1 2 L4.6 7.6 M4.6 -7 L2.4 -11 M3.4 -9 L0.6 -9.4 M5.4 -7 L6.4 -11 M6 -9.2 L8.4 -10.4',
        SHADOW,
        1.1,
    )
    ctx.restore()
}

function fill(ctx: Ctx, path: string, color: string) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(path))
}

function line(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
