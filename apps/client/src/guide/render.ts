import {
    CONTROLS,
    guideThemes,
    LEVELS,
    MAPS,
    MODES,
    QUESTIONS,
    SITE,
    SOURCE,
    SUMMARY,
    TIPS,
    WEAPONS,
} from './content'

export function guideHtml() {
    const themes = guideThemes()
    return [
        `<p class="lead">${escape(SUMMARY)}</p>`,
        `<p><a class="play" href="/">Play now</a></p>`,
        `<video src="/trailer.mp4" poster="/trailer.jpg" controls playsinline preload="none"></video>`,
        section('controls', 'Controls', table(['Key', 'Action'], CONTROLS)),
        section('movement', 'Movement and items', list(TIPS)),
        section(
            'weapons',
            'Weapons',
            table(
                ['Weapon', 'How to use it'],
                WEAPONS.map(({ name, use }) => [name, use]),
            ),
        ),
        section(
            'modes',
            'Modes',
            table(
                ['Mode', 'What it is', 'Length'],
                MODES.map(({ name, blurb, length }) => [name, blurb, length]),
            ),
        ),
        section(
            'maps',
            'Maps',
            table(
                ['Map', 'What it is', 'Best with'],
                MAPS.map(({ name, blurb, size }) => [name, blurb, size]),
            ),
        ),
        section(
            'bots',
            'Bots',
            `<p>Bots press the same keys as you do. They get no extra speed and cannot see through walls.</p>`,
            table(
                ['Level', 'What to expect'],
                LEVELS.map(({ name, blurb }) => [name, blurb]),
            ),
        ),
        section(
            'themes',
            'Themes',
            `<p>A theme changes the art, the sound and the names of the weapons. The rules stay the same. Press T on the opening screen for the next one.</p>`,
            ...themes.map(
                ({ id, name, note, weapons }) =>
                    `<figure><a href="/?theme=${id}"><img src="/themes/${id}.jpg" width="960" height="720" loading="lazy" alt="${escape(`Raster Arena in the ${name} theme: ${note}`)}" /></a><figcaption><h3>${escape(name)}</h3><p>${escape(note)}.</p><p>Weapons: ${escape(weapons.join(', '))}.</p></figcaption></figure>`,
            ),
        ),
        section(
            'questions',
            'Questions',
            ...QUESTIONS.map(({ q, a }) => `<h3>${escape(q)}</h3><p>${escape(a)}</p>`),
        ),
        `<footer><a href="/">Play Raster Arena</a> <a href="${SOURCE}">Source code</a></footer>`,
    ].join('\n')
}

export function llmsText() {
    return `${[
        '# Raster Arena',
        `> ${SUMMARY}`,
        bullets([`[Play](${SITE}/)`, `[Guide](${SITE}/guide)`, `[Source code](${SOURCE})`]),
        '## Controls',
        bullets(CONTROLS.map(pair)),
        '## Movement and items',
        bullets(TIPS),
        '## Weapons',
        bullets(WEAPONS.map(({ name, use }) => pair([name, use]))),
        '## Modes',
        bullets(MODES.map(({ name, blurb, length }) => `${pair([name, blurb])}. ${length}.`)),
        '## Maps',
        bullets(MAPS.map(({ name, blurb, size }) => `${pair([name, blurb])}. ${size}.`)),
        '## Bot levels',
        bullets(LEVELS.map(({ name, blurb }) => pair([name, blurb]))),
        '## Themes',
        bullets(
            guideThemes().map(({ id, name, note }) => `[${name}](${SITE}/?theme=${id}): ${note}`),
        ),
        '## Questions',
        ...QUESTIONS.map(({ q, a }) => `### ${q}\n\n${a}`),
    ].join('\n\n')}\n`
}

function section(id: string, title: string, ...body: string[]) {
    return `<section id="${id}"><h2>${title}</h2>${body.join('\n')}</section>`
}

function table(head: string[], rows: readonly (readonly string[])[]) {
    const row = (tag: string, cells: readonly string[]) =>
        `<tr>${cells.map((cell) => `<${tag}>${escape(cell)}</${tag}>`).join('')}</tr>`
    return `<table><thead>${row('th', head)}</thead><tbody>${rows.map((cells) => row('td', cells)).join('')}</tbody></table>`
}

function list(items: string[]) {
    return `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
}

function bullets(items: readonly string[]) {
    return items.map((item) => `- ${item}`).join('\n')
}

function pair([name, text]: readonly string[]) {
    return `${name}: ${text}`
}

function escape(text: string) {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
}
