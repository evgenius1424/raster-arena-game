import type { Drip } from './noir/drips'

export type TileTeam = 'neutral' | 'red' | 'blue'

export interface SolidTiles {
    tileW: number
    tileH: number
    solid(col: number, row: number): boolean
}

export interface SolidGrid extends SolidTiles {
    cols: number
    rows: number
}

export interface MapGrid extends SolidGrid {
    reserved?(col: number, row: number): boolean
    tile?(col: number, row: number): number
    team(col: number, row: number): TileTeam | null
}

export interface Point {
    x: number
    y: number
}

export interface Art {
    canvas: HTMLCanvasElement
    density: number
    pivot: Point
    at?: Point
}

export interface Boot extends Art {
    tucked?: boolean
}

export interface CharacterArt {
    gear?: Art
    hair?: Art
    hairTip?: Art
    head: Art
    torso: Art
    upperArm: Art
    foreArm: Art
    thigh: Art
    shin: Art
    boot: Boot
}

export interface CharacterSizes {
    thigh: number
    shin: number
    torso: number
    upperArm: number
    foreArm: number
    neck: number
    hipY: number
    hipSpread: number
    shoulderSpread: number
    stride: number
    stepLift: number
}

export interface WeaponArt extends Art {
    rearGrip: Point
    frontGrip: Point | null
    muzzle: Point
    reach?: number
}

export type ItemId =
    'health5' | 'health25' | 'health50' | 'health100' | 'armor50' | 'armor100' | 'boost'

export type ProjectileKind = 'rocket' | 'plasma' | 'grenade' | 'bfg'

export interface ProjectileFx {
    light?: LightStyle
    glow: number
    glowSize: number
    trail: 'smoke' | 'sparks' | 'none'
    trailColor: number
    upright?: boolean
}

export interface LightStyle {
    radius: number
    attack: number
    decay: number
    power: number
}

interface ExplosionFx {
    light: LightStyle
    core: number
    fire: number
    edge: number
    smoke: number
    radius: number
    sparks: number
}

interface Beam {
    core: number
    glow: number
    edge?: number
}

export interface FxStyle {
    mark: number
    projectile: Record<ProjectileKind, ProjectileFx>
    explosion: Record<ProjectileKind, ExplosionFx>
    muzzle: Record<number, LightStyle & { color: number }>
    rail: Beam
    shaft: Beam
    impact: number
    melee: number
    hit: number
    death?: number
    dust: number
    debris: number
    scraps?: number[]
    solid?: boolean
    item: Record<ItemId, number>
}

export interface TerrainStyle {
    lava: { crest: string; top: string; deep: string; blotch: string; ember: number }
    portals: [string, string]
    portalFrame: string
    pad: string
    padBase: string
}

export interface UiTokens {
    font: string
    panel: number
    panelEdge: number
    text: number
    dim: number
    accent: number
    health: number
    armor: number
    danger: number
    boost: number
}

type Wave = 'sine' | 'triangle' | 'saw' | 'square' | 'noise'

export interface Voice {
    wave: Wave
    freq: number
    to?: number
    glide?: number
    snap?: [number, number]
    step?: [number, number]
    attack?: number
    hold?: number
    release: number
    curve?: 'exp' | 'lin'
    volume?: number
    duty?: number
    vibrato?: [number, number]
    tremolo?: [number, number]
    fm?: [number, number, number?]
    color?: 'white' | 'pink' | 'brown'
    lowpass?: number | [number, number]
    q?: number
    highpass?: number
    bandpass?: number | [number, number]
    bq?: number
    drive?: number
    crush?: number
    delay?: number
}

export interface SoundPreset {
    voices: Voice[]
    gain?: number
    vary?: number
    spread?: number
    echo?: [number, number]
    limit?: number
    loop?: boolean
    samples?: string[]
    sampleGain?: number
    score?: ScoreNote[]
    tuned?: number
}

export interface ScoreNote {
    instrument: string
    gain: number
    pitch?: number
    root?: boolean
    fixed?: boolean
    tune?: number[]
    delay?: number
    seconds?: number
}

export interface Harmony {
    barSeconds: number
    chords: number[][]
    instruments: Record<string, [midi: number, path: string][]>
}

export interface RoomStyle {
    seconds: number
    tone: number
    early: number
    level: number
}

export type SoundId = (typeof SOUND_IDS)[number]

export const SOUND_IDS = [
    'melee',
    'meleeHit',
    'machine',
    'shotgun',
    'shotgunRack',
    'grenade',
    'rocket',
    'rail',
    'railHum',
    'plasma',
    'shaftStart',
    'shaftLoop',
    'shaftStop',
    'bfg',
    'noAmmo',
    'weaponSwitch',
    'ricochet',
    'rocketFly',
    'plasmaFly',
    'bfgFly',
    'grenadeBounce',
    'explodeRocket',
    'explodeGrenade',
    'explodePlasma',
    'explodeBfg',
    'footstep',
    'jump',
    'land',
    'pain25',
    'pain50',
    'pain75',
    'pain100',
    'death',
    'gib',
    'respawn',
    'pickupHealth5',
    'pickupHealth25',
    'pickupHealth50',
    'pickupMega',
    'pickupArmor',
    'pickupArmorHeavy',
    'pickupWeapon',
    'pickupBoost',
    'boostHum',
    'boostFire',
    'boostWarn',
    'boostEnd',
    'itemRespawn',
    'itemRespawnBig',
    'hit',
    'kill',
    'matchStart',
    'countdownTick',
    'fight',
    'clockWarn',
    'readyUp',
    'leadTaken',
    'leadLost',
    'matchEnd',
    'teleportIn',
    'teleportOut',
    'teleportHum',
    'jumpPad',
    'lavaLoop',
    'lavaSizzle',
    'splashIn',
    'splashOut',
    'ambience',
    'uiTick',
] as const

export interface WeatherStyle {
    color: number
    shade: number
    slant: number
    amount: number
    splashColor: number
    splashMs: number
    snow?: SnowStyle
}

export interface SnowStyle {
    sway: number
    minSpeed: number
    maxSpeed: number
    petals?: boolean
    embers?: boolean
    bubbles?: boolean
}

export interface ThemePack {
    id: string
    name: string
    clearColor: number
    bakeCombatArt?: boolean
    solidBackdrop?: boolean
    bakeMap(map: MapGrid, seed: number, density: number, live?: LiveMap): HTMLCanvasElement
    scoreFace?(ctx: CanvasRenderingContext2D, face: ScoreFace): void
    background(width: number, height: number, density: number): HTMLCanvasElement
    sizes: CharacterSizes
    skinColor(skinId: string): string
    character(skin: string, look: number, shade: number, density: number): CharacterArt
    lookNames?: string[]
    deathPowder?(look: number): number | undefined
    weapon(weaponId: number, density: number): WeaponArt
    weaponName(weaponId: number): string
    boostName: string
    item(id: ItemId, density: number): Art
    projectile(kind: ProjectileKind, density: number): Art
    fx: FxStyle
    terrain: TerrainStyle
    ui: UiTokens
    sound: Record<SoundId, SoundPreset>
    room: RoomStyle
    harmony?: Harmony
    weather?: WeatherStyle
}

export interface Prop extends Point {
    art: Art
    length: number
    weight: number
    cable?: boolean
    hem?: number
    chains?: Art
}

export interface Bulb extends Point {
    color: string
}

export interface Flyover {
    art: Art
    y: number
    bob: number
    crossMs: number
    everyMs: number
}

export interface SceneryLayer {
    canvas: HTMLCanvasElement
    density: number
    depth: number
}

export interface BreezeArt extends Point {
    pin: number
    kind:
        | 'grass'
        | 'blades'
        | 'ivy'
        | 'flame'
        | 'warmth'
        | 'rowan'
        | 'berries'
        | 'leaf'
        | 'plume'
        | 'wing'
        | 'breast'
        | 'sky'
        | 'dome'
        | 'rotor'
        | 'guard'
        | 'fire'
        | 'ripple'
        | 'smoke'
        | 'branch'
        | 'blossom'
        | 'bamboo'
        | 'spray'
        | 'reflection'
        | 'petal'
    reach?: number
    depth?: number
    delay?: number
    gold?: HTMLCanvasElement
    canvas: HTMLCanvasElement
    density: number
}

export interface LiveMap {
    drips?: Drip[]
    windows?: Point[]
    breeze?: BreezeArt[]
    behindTiles?: boolean
    scenery?: SceneryLayer[]
    props: Prop[]
    lamps: (Point & { art: Art; add: boolean })[]
    bulbs: Bulb[]
    flyover?: Flyover
    scoreboard?: Scoreboard
    stands?: Stands[]
    oven?: Point & { flame: Art; ember: Art; pizzas: Art[] }
    sea?: Sea
    cheese?: { strand: Art; drop: Art; spots: CheeseStrand[] }
}

export interface CheeseStrand extends Point {
    fall: number
    length: number
    scale: number
}

// Water behind the map picture, which stays clear where the sea shows.
export interface Sea extends Point {
    width: number
    height: number
    depth: number
    mirror: HTMLCanvasElement
    waves: HTMLCanvasElement
    moon: number
    fire: number
    deep: [number, number, number]
    haze: [number, number, number]
}

export interface ScoreSide {
    label: string
    score: number
    fill: number
}

export interface ScoreFace {
    clock: string
    urgent: boolean
    over: boolean
    sides: [ScoreSide, ScoreSide]
}

export interface Scoreboard extends Point {
    width: number
    height: number
    depth: number
}

export interface Stands {
    depth: number
    fans: Art[]
    seats: (Point & { look: number; scale: number; tint: number })[]
    hop?: number
}
