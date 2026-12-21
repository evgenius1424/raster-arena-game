const FOCUSABLE = 'button:not([disabled]), input:not([disabled])'
const DIRECTIONS: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
}
const SWALLOWED = new Set([' ', 'Enter', 'Spacebar'])

type FocusMemory = { screen: string; index: number; selection: [number, number] | null }

export function focusables(root: HTMLElement) {
    return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => node.offsetParent)
}

export function rememberFocus(root: HTMLElement, screen: string): FocusMemory | null {
    const active = document.activeElement as HTMLElement | null
    if (!active || !root.contains(active)) return null
    const index = focusables(root).indexOf(active)
    if (index < 0) return null
    const selection =
        active instanceof HTMLInputElement
            ? ([active.selectionStart ?? 0, active.selectionEnd ?? 0] as [number, number])
            : null
    return { screen, index, selection }
}

export function restoreFocus(root: HTMLElement, screen: string, memory: FocusMemory | null) {
    const items = focusables(root)
    if (!items.length) return
    const target =
        memory && memory.screen === screen
            ? items[Math.min(memory.index, items.length - 1)]
            : defaultFocus(root, items)
    target.focus({ preventScroll: memory?.screen === screen })
    if (memory?.selection && target instanceof HTMLInputElement) {
        target.setSelectionRange(...memory.selection)
    }
}

export function handleMenuKey(root: HTMLElement, e: KeyboardEvent, onBack: () => void) {
    const active = document.activeElement as HTMLElement | null
    const typing = active instanceof HTMLInputElement && root.contains(active) && !active.readOnly
    const search = root.querySelector<HTMLInputElement>('.ra-search')
    const consume = () => {
        e.preventDefault()
        e.stopImmediatePropagation()
        return true
    }
    if (e.key === 'Tab') {
        const items = focusables(root)
        const i = active ? items.indexOf(active) : -1
        if (items.length) items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus()
        return consume()
    }
    if (e.repeat && (e.key === 'Enter' || e.key === 'Escape')) return consume()
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        root.querySelector<HTMLButtonElement>('.ra-primary:not(:disabled)')?.click()
        return consume()
    }
    if (search && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (active === search) {
            if (e.key === 'Escape') {
                if (search.value) {
                    search.value = ''
                    search.dispatchEvent(new Event('input'))
                } else onBack()
                return consume()
            }
            if (e.key === 'Enter') {
                root.querySelector<HTMLButtonElement>('.ra-tile')?.click()
                return consume()
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                const results = root.querySelectorAll<HTMLButtonElement>('.ra-tile')
                const index =
                    e.key === 'ArrowDown' ? Math.min(1, results.length - 1) : results.length - 1
                results[index]?.focus()
                return consume()
            }
            e.stopImmediatePropagation()
            return true
        } else if (e.key === '/' || /^[a-z0-9]$/i.test(e.key)) {
            search.focus()
            if (e.key !== '/') {
                search.value += e.key
                search.dispatchEvent(new Event('input'))
            }
            return consume()
        }
    }
    if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (typing) active.blur()
        else onBack()
        return true
    }

    const direction = DIRECTIONS[typing ? arrowOnly(e.key) : e.key]
    if (direction) {
        if (typing && direction[1] === 0 && !atEdge(active as HTMLInputElement, direction[0])) {
            return true
        }
        e.preventDefault()
        e.stopImmediatePropagation()
        moveFocus(root, direction)
        return true
    }
    if (typing) {
        if (e.key === 'Enter') active.blur()
        e.stopImmediatePropagation()
        return true
    }
    if (SWALLOWED.has(e.key) || /^[0-9a-zA-Z]$/.test(e.key)) {
        e.stopImmediatePropagation()
        if (e.key === 'Enter' && !root.contains(active)) {
            e.preventDefault()
            restoreFocus(root, '', null)
        }
        return true
    }
    return false
}

export function focusOnHover(root: HTMLElement) {
    root.addEventListener('mouseover', (e) => {
        const target = (e.target as HTMLElement).closest<HTMLElement>('button')
        if (!target || !root.contains(target) || (target as HTMLButtonElement).disabled) return
        if (document.activeElement instanceof HTMLInputElement) return
        if (document.activeElement !== target) target.focus({ preventScroll: true })
    })
}

function defaultFocus(root: HTMLElement, items: HTMLElement[]) {
    return (
        root.querySelector<HTMLElement>('.ra-search') ??
        root.querySelector<HTMLElement>('.ra-primary:not([disabled])') ??
        root.querySelector<HTMLElement>('.ra-on:not([disabled])') ??
        items.find((node) => !node.classList.contains('ra-back') && node.tagName !== 'INPUT') ??
        items[0]
    )
}

function moveFocus(root: HTMLElement, [dx, dy]: [number, number]) {
    const items = focusables(root)
    const active = document.activeElement as HTMLElement | null
    if (!active || !items.includes(active)) {
        restoreFocus(root, '', null)
        return
    }
    const from = active.getBoundingClientRect()
    const fx = from.left + from.width / 2
    const fy = from.top + from.height / 2
    let best: HTMLElement | null = null
    let bestScore = Infinity
    for (const node of items) {
        if (node === active) continue
        const r = node.getBoundingClientRect()
        const along = dx ? (dx > 0 ? r.left - from.right : from.left - r.right) : 0
        const alongY = dy ? (dy > 0 ? r.top - from.bottom : from.top - r.bottom) : 0
        const gap = dx ? along : alongY
        if (gap < -4) continue
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const cross = dx
            ? overlapGap(from.top, from.bottom, r.top, r.bottom, fy, cy)
            : overlapGap(from.left, from.right, r.left, r.right, fx, cx)
        const score = Math.max(0, gap) + cross * 3
        if (score < bestScore) {
            bestScore = score
            best = node
        }
    }
    best?.focus()
    best?.scrollIntoView({ block: 'nearest' })
}

function overlapGap(a0: number, a1: number, b0: number, b1: number, ac: number, bc: number) {
    if (b1 >= a0 && b0 <= a1) return 0
    return Math.abs(ac - bc)
}

function atEdge(input: HTMLInputElement, dx: number) {
    const start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? 0
    if (start !== end) return false
    return dx > 0 ? end >= input.value.length : start <= 0
}

function arrowOnly(key: string) {
    return key.startsWith('Arrow') ? key : ''
}
