import './menu/title.css'
import './replayCard.css'

export interface ReplayAction {
    label: string
    key?: string
    main?: boolean
    run(): void
}

export type ReplayCard = ReturnType<typeof createReplayCard>

export function createReplayCard() {
    const root = element('div', 'menu-root replay-card')
    const note = element('span')
    const title = element('b')
    const detail = element('span')
    const who = element('div', 'replay-who')
    const dock = element('div', 'title-dock')
    who.append(note, title, detail)
    root.append(who, dock)
    root.hidden = true
    document.body.append(root)

    return {
        show(text: { note?: string; title: string; detail: string }, actions: ReplayAction[]) {
            note.textContent = text.note ?? ''
            title.textContent = text.title
            detail.textContent = text.detail
            offer(actions)
            root.classList.remove('replay-idle')
        },
        rest(actions: ReplayAction[]) {
            offer(actions)
            root.classList.add('replay-idle')
        },
        hide() {
            root.hidden = true
        },
    }

    function offer(actions: ReplayAction[]) {
        dock.replaceChildren(...actions.map(buttonFor))
        root.hidden = false
    }
}

function buttonFor({ label, key, main, run }: ReplayAction) {
    const button = element('button', main ? 'title-play' : '')
    button.append(label)
    if (key) {
        const hint = element('kbd')
        hint.textContent = key
        button.append(hint)
    }
    button.onclick = run
    return button
}

function element<T extends keyof HTMLElementTagNameMap>(tag: T, className = '') {
    const node = document.createElement(tag)
    node.className = className
    return node
}
