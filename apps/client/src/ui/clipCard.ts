import { isTouch } from './device'

export function mountClipCard(
    { attacker, victim }: { attacker: string; victim: string },
    stepIn: () => void,
) {
    const style = document.createElement('style')
    style.textContent = STYLE
    const card = document.createElement('div')
    card.className = 'clip-card'
    const who = document.createElement('div')
    who.className = 'clip-who'
    who.textContent = `${attacker} got ${victim}`
    const button = document.createElement('button')
    button.innerHTML = isTouch ? 'Send to my computer' : 'Step in <kbd>↵</kbd>'
    button.onclick = stepIn
    card.append(who, button)
    document.body.append(style, card)
    addEventListener('keydown', (event) => {
        if (event.key === 'Enter') stepIn()
    })
    return {
        show(mode: string) {
            card.classList.toggle('clip-gone', mode !== 'play')
        },
    }
}

const STYLE = `
.watching .ra-feed, .watching .menu-toast, .watching .mh-top, .watching .mh-event, .watching .mh-feed, .watching .mh-banner { visibility: hidden; }
.clip-card { position: fixed; left: 40px; bottom: 36px; z-index: 5; color: #fff; font-family: 'Inter Variable', Inter, system-ui, sans-serif; transition: opacity .25s, transform .25s; }
.clip-who { font-size: 30px; font-weight: 750; letter-spacing: -.02em; margin-bottom: 14px; text-shadow: 0 2px 18px rgba(0,0,0,.65); }
.clip-card button { font: inherit; font-size: 16px; font-weight: 600; color: #0b0d12; background: #fff; border: 0; border-radius: 10px; padding: 11px 16px; }
.clip-card kbd { font: inherit; opacity: .5; margin-left: 6px; }
.clip-gone { opacity: 0; transform: translateY(12px); }
`
