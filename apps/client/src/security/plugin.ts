import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

const PLACEHOLDER = '<meta charset="utf-8" />'
const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g

export function scriptPolicyPlugin(): Plugin {
    return {
        name: 'script-policy',
        apply: 'build',
        transformIndexHtml: { order: 'post', handler: withScriptPolicy },
    }
}

export function withScriptPolicy(html: string) {
    const hashes = Array.from(html.matchAll(INLINE_SCRIPT), ([, code]) => `'sha256-${hash(code!)}'`)
    const policy = [
        ['script-src', "'self'", "'unsafe-eval'", ...hashes],
        ['worker-src', "'self'", 'blob:'],
        ['object-src', "'none'"],
        ['base-uri', "'none'"],
    ]
    const content = policy.map((rule) => rule.join(' ')).join('; ')
    return html.replace(
        PLACEHOLDER,
        `${PLACEHOLDER}\n        <meta http-equiv="Content-Security-Policy" content="${content}" />`,
    )
}

function hash(code: string) {
    return createHash('sha256').update(code).digest('base64')
}
