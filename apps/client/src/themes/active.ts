import { getTheme } from './index'

export const activeTheme = getTheme(new URLSearchParams(location.search).get('theme'))
