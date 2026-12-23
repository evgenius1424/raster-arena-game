import { disc, fill, radial, rect, stroke } from '../canvas'

type Ctx = CanvasRenderingContext2D

const BONE = '#b9c4b0'

export const FURNITURE = [skeleton, wheelchair, vending, drip]

export const HANGING = [
    {
        width: 20,
        length: 34,
        weight: 0.9,
        paint(c: Ctx) {
            stroke(c, 'M10 0V6M6 8Q6 5 10 5T14 8', '#a9c2c4', 1.2)
            c.beginPath()
            c.roundRect(4, 8, 12, 16, 2.4)
            c.fillStyle = '#cfe8e0'
            c.fill()
            rect(c, '#e8b45a', 5, 14, 10, 9)
            rect(c, '#fbf6e2', 6.4, 15.6, 7.2, 4.4)
            fill(c, '#4a94b4', 'M10 15.8Q12.4 18.4 10 19.6Q7.6 18.4 10 15.8Z')
            stroke(c, 'M10 24V27Q10 31 14 33', '#cfe8e0', 1)
        },
    },
    {
        width: 52,
        length: 26,
        weight: 1,
        paint(c: Ctx) {
            stroke(c, 'M8 0V8M44 0V8', '#7f9c9c', 1)
            c.beginPath()
            c.roundRect(1, 8, 50, 16, 2)
            c.fillStyle = '#123840'
            c.fill()
            stroke(c, 'M3 10H49V22H3Z', '#6d9d96', 0.7)
            c.font = '700 8.4px Rajdhani, "Arial Narrow", Arial'
            c.textAlign = 'center'
            c.fillStyle = '#ffd98a'
            c.fillText('WAITING ROOM', 26, 18.8, 42)
        },
    },
    {
        width: 34,
        length: 32,
        weight: 1,
        paint(c: Ctx) {
            stroke(c, 'M17 0V10L22 15', '#7fa3a3', 1.8)
            c.fillStyle = radial(c, 17, 24, 15, [
                [0, '#fff0c466'],
                [1, '#fff0c400'],
            ])
            c.fillRect(0, 9, 34, 23)
            fill(c, '#a9c6c0', 'M5 23Q8 14 17 14T29 23Z')
            stroke(c, 'M9 20Q12 16 17 16', '#eefaf4', 1)
            fill(c, '#fff4d2', 'M6 23H28L26 25H8Z')
        },
    },
]

function drip(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    stroke(ctx, 'M0 -1V-52M-7 -48Q-7 -53 0 -53T7 -48M-7 0L0 -5L7 0', '#7fa6a4', 1.6)
    ctx.beginPath()
    ctx.roundRect(-11, -47, 8, 13, 1.8)
    ctx.fillStyle = '#9cc5bb'
    ctx.fill()
    rect(ctx, '#c9a35c', -10, -42, 6, 7)
    stroke(ctx, 'M-7 -34Q-7 -20 4 -18T9 -8', '#9cc5bb', 0.8)
    ctx.restore()
}

function wheelchair(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    stroke(ctx, 'M-15 -33H-10V-15H7L11 -3H15', '#83a9a8', 1.8)
    fill(ctx, '#35686e', 'M-10 -31H-6V-15H7V-11H-10Z')
    stroke(ctx, 'M-9 -22H5V-15', '#83a9a8', 1.4)
    ctx.beginPath()
    ctx.arc(-3, -10, 9.4, 0, Math.PI * 2)
    ctx.strokeStyle = '#17383f'
    ctx.lineWidth = 2.4
    ctx.stroke()
    ctx.lineWidth = 0.6
    ctx.strokeStyle = '#8fb3ae'
    ctx.stroke()
    for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4
        const c = Math.cos(a) * 8.6,
            s = Math.sin(a) * 8.6
        stroke(ctx, `M${-3 - c} ${-10 - s}L${-3 + c} ${-10 + s}`, '#6f9896', 0.5)
    }
    disc(ctx, '#17383f', 11, -2.6, 2.6)
    ctx.restore()
}

function vending(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    rect(ctx, '#1b4750', -15, -56, 30, 56)
    stroke(ctx, 'M-15 0V-56H15V0', '#5f9190', 1)
    rect(ctx, '#10303a', -12, -52, 17, 36)
    const snacks = ['#b98a48', '#7fa886', '#a8604f', '#7d9fb4']
    for (let r = 0; r < 4; r++) {
        rect(ctx, '#5f9190', -12, -44 + r * 9, 17, 0.8)
        for (let c = 0; c < 4; c++)
            if ((r * 4 + c) % 7 !== 5)
                rect(ctx, snacks[(r + c) % 4]!, -11 + c * 4.2, -50 + r * 9, 2.8, 5.8)
    }
    rect(ctx, '#d8c88a', 7.4, -50, 5, 6)
    for (let i = 0; i < 6; i++)
        disc(ctx, '#8fb3ae', 8.4 + (i % 2) * 3, -40 + Math.floor(i / 2) * 3, 0.9)
    rect(ctx, '#0b242c', -10, -12, 20, 7)
    ctx.save()
    ctx.translate(1, -32)
    ctx.rotate(-0.06)
    rect(ctx, '#e6dcba', -9, -4, 18, 8.4)
    ctx.font = '700 4.6px Rajdhani, Arial'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#8f3a38'
    ctx.fillText('ALSO ILL', 0, 2, 16)
    ctx.restore()
    ctx.restore()
}

function skeleton(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    stroke(ctx, 'M6 0V-60M-2 0H14', '#5f8a8a', 1.6)
    stroke(ctx, 'M0 -46V-26M-4 -24L-5 -13L-5 -3M4 -24L4 -13L5 -3', BONE, 1.6)
    for (let i = 0; i < 4; i++)
        stroke(ctx, `M-5 ${-42 + i * 3.4}Q0 ${-45 + i * 3.4} 5 ${-42 + i * 3.4}`, BONE, 1.1)
    fill(ctx, BONE, 'M-5 -27H5L3 -22H-3Z')
    stroke(ctx, 'M-6 -43L-10 -33L-16 -39M6 -43L10 -33L8 -24', BONE, 1.4)
    disc(ctx, BONE, 0, -52, 5.4)
    rect(ctx, BONE, -3, -49, 6, 4)
    disc(ctx, '#17383f', -2, -52, 1.3)
    disc(ctx, '#17383f', 2.2, -52, 1.3)
    stroke(ctx, 'M-2 -47Q0 -45.8 2 -47', '#17383f', 0.8)
    fill(ctx, '#a34f4d', 'M-4.6 -56L1 -68L4.8 -56Z')
    stroke(ctx, 'M-2.4 -60L3 -59M-0.6 -64L2.2 -63.4', '#e3cf94', 1)
    disc(ctx, '#e3cf94', 1, -68, 1.5)
    fill(ctx, '#c9b98c', 'M-19 -44H-13L-13.6 -38H-18.4Z')
    ctx.restore()
}
