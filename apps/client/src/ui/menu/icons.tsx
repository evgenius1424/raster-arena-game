const PATHS = {
    play: 'M7 4.5v15l12-7.5z',
    friends:
        'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M18.5 8v6M15.5 11h6',
    link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200',
    mode: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',
    bots: 'M5 9h14v10H5zM12 9V5M12 5h.01M9 13.500v1.500M15 13.500v1.500M2.500 13v3M21.500 13v3',
    level: 'M4 20v-4h4v4M10 20v-9h4v9M16 20V5h4v15',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500v-5M9 19.500v-5',
    keys: 'M3 7h18v10H3zM7 10.500h.01M11 10.500h.01M15 10.500h.01M8 14h8',
    sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
    screen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    name: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c0-4 3.300-6.500 7.500-6.500s7.500 2.500 7.500 6.500',
    aim: 'M12 5v14M8 8.500 12 4.500l4 4M8 15.500l4 4 4-4',
    swap: 'M4 8h14M14.500 4.500 18 8l-3.500 3.500M20 16H6M9.500 12.500 6 16l3.500 3.500',
    signal: 'M5 19v-3M10 19v-7M15 19V9M20 19V5',
    leave: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
    download: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14',
    restart: 'M4.500 12a7.500 7.500 0 1 0 2.300-5.400M4.500 4v4h4',
    check: 'M5 12.500 10 17.500 19 7',
}

type IconName = keyof typeof PATHS

export function Icon({ name }: { name: IconName }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={PATHS[name]} />
        </svg>
    )
}
