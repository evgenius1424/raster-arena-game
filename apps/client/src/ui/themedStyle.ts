import { onThemeChange } from '../themes/active'

export function themedStyle(css: () => string) {
    const style = document.createElement('style')
    const apply = () => (style.textContent = css())
    apply()
    document.head.append(style)
    onThemeChange(apply)
}
