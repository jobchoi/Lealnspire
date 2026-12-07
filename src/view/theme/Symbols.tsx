import type { Dir } from '../../model/types'
import glossary from '../../i18n/glossary.json'
import { getBlockIcon } from './iconRegistry'
export function Symbol({ name, pixel = false, world }: { name: string; pixel?: boolean; world?: string }) {
  const kind = world ?? (pixel ? 'handheld' : undefined)
  const worldSymbols = { space: glossary.forward.id, sea: glossary.forward.id }
  const isVoyage = name === 'space' || name === 'sea'
  const icon = getBlockIcon(isVoyage ? worldSymbols[name] : name, isVoyage ? name : kind)
  if (icon) {
    const { viewBox, fill, stroke, strokeWidth, strokeLinecap, strokeLinejoin, paths } = icon
    return <svg className="theme-symbol" viewBox={viewBox} aria-hidden="true" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap={strokeLinecap} strokeLinejoin={strokeLinejoin}>
      {paths.map(path => <path key={path} d={path} />)}
    </svg>
  }
  const paths: Record<string, string> = {
    target: 'M29 16a13 13 0 1 1-26 0 13 13 0 0 1 26 0M24 16a8 8 0 1 1-16 0 8 8 0 0 1 16 0M19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    breakForEach: 'M3 8h18v16H3zM27 5v22M8 12l9 8M17 12l-9 8',
    forEach: 'M2 8h8v14H2zM12 8h8v14h-8zM22 8h8v14h-8zM4 28h22m-5-4 5 4-5 4',
    on: 'M5 16h8M19 6v20M13 10l6 6-6 6M24 8h4v16h-4',
    diamond: 'M16 3 29 16 16 29 3 16Z',
    circle: 'M29 16a13 13 0 1 1-26 0 13 13 0 0 1 26 0',
    triangle: 'M16 3 30 28H2Z',
    lockClosed: 'M8 14V9a8 8 0 0 1 16 0v5M5 14h22v16H5zM16 20v5',
    lockOpen: 'M8 14V9a8 8 0 0 1 16 0M5 14h22v16H5zM16 20v5',
    return: 'M12 5 3 13l9 8M3 13h17a8 8 0 0 1 0 16',
    set: 'M4 10l12-7 12 7v16H4zM4 10l12 7 12-7M16 17v12',
    change: 'M4 10h24v18H4zM16 13v12M10 19h12',
    star: 'M16 2l4 9 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1z',
    moon: 'M24 4A13 13 0 1 0 28 24 13 13 0 0 1 24 4z',
    if: 'M16 29V18M16 18 5 7M16 18 27 7M5 15V7h8M19 7h8v8',
    while: 'M25 11a10 10 0 1 1-9-6M16 1v9h9',
    clearAhead: 'M2 12h12v14H2zM5 16h1m4 0h1M15 19h12M23 15l4 4-4 4M23 5l3 3 5-6',
    blockedAhead: 'M2 12h12v14H2zM5 16h1m4 0h1M15 19h5M18 16l3 3-3 3M24 4h6v25h-6zM24 10h6M24 20h6',
    yes: 'M5 17l7 7L28 6', no: 'M7 7l18 18M25 7 7 25', skip: 'M5 8l12 8L5 24zM23 7v18',
    prediction: 'M9 22C2 22 1 14 5 11 3 5 11 2 15 6c5-5 13-1 12 4 6 4 2 13-4 12H9zM8 26h1M4 30h1',
    fix: 'M6 23l-1 5 5-1L27 10l-4-4zM19 10l4 4',
    repeatTarget: 'M5 12a12 12 0 0 1 22-3m0-6v7h-7M27 20A12 12 0 0 1 5 23m0 6v-7h7',
    sketchbook: 'M7 3h22v26H7zM3 8h8M3 16h8M3 24h8M15 10h9M15 17h9',
    train: 'M6 22V11h12v11H3v-8h6V5h7v6m2 3h9v8h-9M8 27h1m13 0h1',
    handheld: 'M5 3h22v26H5zM9 7h14v10H9zM9 23h6m-3-3v6m9-4h1',
    run: 'M11 5l16 11-16 11z', step: 'M7 5l16 11L7 27zM27 5v22', reset: 'M7 10a12 12 0 1 1-2 12M7 2v9h9',
    hint: 'M11 23h10m-9 5h8M10 20C-2 5 17-4 24 7q4 7-4 13', stageList: 'M5 7h22M5 16h22M5 25h22',
    nextStage: 'M4 16h24M18 5l11 11-11 11', close: 'M6 6l20 20M26 6 6 26',
    goal: 'M16 2l4 9 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1z',
  }
  return <svg className="theme-symbol" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" filter={kind === 'sketchbook' ? 'url(#sketchbook-rough)' : undefined} shapeRendering={kind === 'handheld' ? 'crispEdges' : undefined} strokeWidth={kind === 'train' ? 4 : kind === 'handheld' ? 3.5 : 2.6} strokeLinecap={pixel ? 'square' : 'round'} strokeLinejoin={pixel ? 'miter' : 'round'}><path d={paths[name] ?? paths.repeatTarget} /></svg>
}
export function Robot({ world, direction }: { world?: string; direction: Dir }) {
 return <svg className="robot-art" viewBox={world === 'handheld' ? '-2 -2 12 12' : '-3 -8 75 65'} aria-hidden="true" style={{transform:`rotate(${{E:0,S:90,W:180,N:270}[direction]}deg)`}}><g fill="#0f380f" filter={world === 'sketchbook' ? 'url(#sketchbook-rough)' : undefined} dangerouslySetInnerHTML={{__html:world === 'handheld' ? "<path d=\"M3 0h2v1H3zM1 1h6v5H1zM0 3h1v2H0zM7 3h1v2H7zM1 6h2v2H1zM5 6h2v2H5z\"/><path d=\"M2 2h1v1H2zM5 2h1v1H5z\" fill=\"#9bbc0f\"/>" : "\n          <rect x=\"6\" y=\"8\" width=\"48\" height=\"38\" rx=\"10\" fill=\"#bfe3ff\" stroke=\"#3b3a36\" stroke-width=\"3\"/>\n          <circle cx=\"22\" cy=\"26\" r=\"4\" fill=\"#3b3a36\"/><circle cx=\"38\" cy=\"26\" r=\"4\" fill=\"#3b3a36\"/>\n          <path d=\"M24 37 q6 5 12 0\" stroke=\"#3b3a36\" stroke-width=\"3\" fill=\"none\"/>\n          <path d=\"M30 8 V0\" stroke=\"#3b3a36\" stroke-width=\"3\"/><circle cx=\"30\" cy=\"0\" r=\"4\" fill=\"#b44320\"/>\n          <path d=\"M56 22 l10 6 -10 6z\" fill=\"#b44320\"/>\n        "}} /></svg>
}

// SVG definitions copied verbatim from the approved HTML concepts; IDs are namespaced.
const conceptDefinitions = `
  <filter id="sketchbook-rough"><feTurbulence baseFrequency=".04" numOctaves="3" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
  <symbol id="sketchbook-arr" viewBox="0 0 26 20"><path d="M2 10 C9 9 16 11 22 10 M16 4 L22 10 L16 16" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></symbol>
`
export function ConceptDefs() { return <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: conceptDefinitions }} /> }
export function Engine() { return <svg className="engine-art" viewBox="0 0 120 92" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"10\" y=\"30\" width=\"80\" height=\"44\" rx=\"10\" fill=\"#dc2626\"/><rect x=\"60\" y=\"8\" width=\"34\" height=\"40\" rx=\"6\" fill=\"#b91c1c\"/><rect x=\"66\" y=\"14\" width=\"22\" height=\"16\" rx=\"4\" fill=\"#bae6fd\"/><rect x=\"18\" y=\"14\" width=\"14\" height=\"20\" fill=\"#1c1917\"/><circle cx=\"25\" cy=\"8\" r=\"7\" fill=\"#e7e5e4\"/><path d=\"M90 60 L112 70 L90 74Z\" fill=\"#facc15\"/><circle cx=\"30\" cy=\"80\" r=\"11\" fill=\"#292524\"/><circle cx=\"72\" cy=\"80\" r=\"11\" fill=\"#292524\"/><circle cx=\"30\" cy=\"80\" r=\"5\" fill=\"#a8a29e\"/><circle cx=\"72\" cy=\"80\" r=\"5\" fill=\"#a8a29e\"/>" }} /> }
const scenes = {"sketchbook": "\n        <g filter=\"url(#sketchbook-rough)\" stroke=\"#3b3a36\" stroke-width=\"3\" fill=\"none\">\n          <path d=\"M8 8 H312 V312 H8 Z\"/>\n          <path d=\"M8 88 H312 M8 168 H312 M8 248 H312 M88 8 V312 M168 8 V312 M248 8 V312\" stroke-width=\"1.5\" stroke-dasharray=\"4 6\"/>\n        </g>\n        \n        <g filter=\"url(#sketchbook-rough)\" stroke=\"#8d7b68\" stroke-width=\"5\" opacity=\".7\">\n          <path d=\"M14 20 l60 60 M14 50 l40 40 M40 14 l40 40 M94 20 l60 60 M94 50 l40 40 M120 14 l40 40 M174 20 l60 60 M200 14 l40 40 M14 100 l60 60 M40 94 l40 40 M94 100 l60 60 M120 94 l40 40 M14 180 l60 60 M40 174 l40 40 M254 180 l60 60 M280 174 l40 40 M174 260 l60 60 M200 254 l40 40 M254 260 l60 60 M280 254 l40 40\"/>\n        </g>\n        \n        <path d=\"M48 288 C80 288 120 288 128 250 C130 220 150 210 208 208 C215 180 220 140 270 128 C285 110 288 80 288 48\" stroke=\"#2e86de\" stroke-width=\"4\" fill=\"none\" stroke-dasharray=\"2 12\" stroke-linecap=\"round\" filter=\"url(#sketchbook-rough)\"/>\n        \n        <path d=\"M288 22 l8 18 20 2 -15 13 5 20 -18 -11 -18 11 5 -20 -15 -13 20 -2z\" fill=\"#f6c343\" stroke=\"#3b3a36\" stroke-width=\"2.5\" filter=\"url(#sketchbook-rough)\"/>\n        \n        <g transform=\"translate(18 252)\" filter=\"url(#sketchbook-rough)\">\n          <rect x=\"6\" y=\"8\" width=\"48\" height=\"38\" rx=\"10\" fill=\"#bfe3ff\" stroke=\"#3b3a36\" stroke-width=\"3\"/>\n          <circle cx=\"22\" cy=\"26\" r=\"4\" fill=\"#3b3a36\"/><circle cx=\"38\" cy=\"26\" r=\"4\" fill=\"#3b3a36\"/>\n          <path d=\"M24 37 q6 5 12 0\" stroke=\"#3b3a36\" stroke-width=\"3\" fill=\"none\"/>\n          <path d=\"M30 8 V0\" stroke=\"#3b3a36\" stroke-width=\"3\"/><circle cx=\"30\" cy=\"0\" r=\"4\" fill=\"#e4572e\"/>\n          <path d=\"M56 22 l10 6 -10 6z\" fill=\"#e4572e\"/>\n        </g>\n      ", "train": "\n      \n      <defs>\n        <g id=\"tile\"><path d=\"M0 0 L40 -20 L80 0 L40 20 Z\"/></g>\n        <g id=\"block\"><path d=\"M0 0 L40 -20 L80 0 L40 20 Z\" fill=\"#a8a29e\"/><path d=\"M0 0 L40 20 L40 44 L0 24 Z\" fill=\"#78716c\"/><path d=\"M80 0 L40 20 L40 44 L80 24 Z\" fill=\"#57534e\"/></g>\n      </defs>\n      <g transform=\"translate(200 40)\">\n        \n        <path d=\"M0 -20 L160 60 L0 140 L-160 60 Z\" fill=\"#a3e635\"/><path d=\"M-160 60 L0 140 L0 168 L-160 88 Z\" fill=\"#92400e\"/><path d=\"M160 60 L0 140 L0 168 L160 88 Z\" fill=\"#78350f\"/>\n        \n        <path d=\"M-80 100 L-40 80 L0 100 L40 80 L80 60 L120 40\" stroke=\"#fde68a\" stroke-width=\"10\" fill=\"none\" stroke-linejoin=\"round\" opacity=\".8\"/>\n        \n        <use href=\"#block\" transform=\"translate(-40 -24) scale(.5)\"/><use href=\"#block\" transform=\"translate(0 -4) scale(.5)\"/><use href=\"#block\" transform=\"translate(-80 -4) scale(.5)\"/>\n        <use href=\"#block\" transform=\"translate(-120 16) scale(.5)\"/><use href=\"#block\" transform=\"translate(40 76) scale(.5)\"/><use href=\"#block\" transform=\"translate(80 56) scale(.5)\"/>\n        \n        <g transform=\"translate(-130 70)\"><rect x=\"-3\" y=\"0\" width=\"6\" height=\"14\" fill=\"#78350f\"/><circle cy=\"-6\" r=\"12\" fill=\"#15803d\"/></g>\n        <g transform=\"translate(130 92)\"><rect x=\"-3\" y=\"0\" width=\"6\" height=\"14\" fill=\"#78350f\"/><circle cy=\"-6\" r=\"12\" fill=\"#16a34a\"/></g>\n        \n        <g transform=\"translate(118 18)\"><path d=\"M-16 8 L0 0 L16 8 L0 16Z\" fill=\"#fca5a5\"/><path d=\"M-16 8 L0 16 L0 30 L-16 22Z\" fill=\"#fef3c7\"/><path d=\"M16 8 L0 16 L0 30 L16 22Z\" fill=\"#fde68a\"/><path d=\"M-18 8 L0 -6 L18 8 L0 0Z\" fill=\"#dc2626\"/><rect x=\"-1\" y=\"-26\" width=\"2\" height=\"18\" fill=\"#1c1917\"/><path d=\"M1 -26h10l-3 4 3 4H1z\" fill=\"#dc2626\"/></g>\n        \n        <g transform=\"translate(-92 92)\"><path d=\"M-12 0 L6 -9 L18 -3 L0 6Z\" fill=\"#2563eb\"/><path d=\"M-12 0 L0 6 L0 14 L-12 8Z\" fill=\"#1d4ed8\"/><path d=\"M18 -3 L0 6 L0 14 L18 5Z\" fill=\"#1e40af\"/><rect x=\"2\" y=\"-20\" width=\"6\" height=\"12\" fill=\"#1e293b\"/><circle cx=\"5\" cy=\"-24\" r=\"4\" fill=\"#fff\" opacity=\".8\"/></g>\n      </g>\n    ", "handheld": "\n          <rect width=\"64\" height=\"64\" fill=\"#9bbc0f\"/>\n          \n          <g fill=\"#306230\">\n            <rect x=\"0\" y=\"0\" width=\"16\" height=\"16\"/><rect x=\"16\" y=\"0\" width=\"16\" height=\"16\"/><rect x=\"32\" y=\"0\" width=\"16\" height=\"16\"/>\n            <rect x=\"0\" y=\"16\" width=\"16\" height=\"16\"/><rect x=\"16\" y=\"16\" width=\"16\" height=\"16\"/>\n            <rect x=\"0\" y=\"32\" width=\"16\" height=\"16\"/><rect x=\"48\" y=\"32\" width=\"16\" height=\"16\"/>\n            <rect x=\"32\" y=\"48\" width=\"16\" height=\"16\"/><rect x=\"48\" y=\"48\" width=\"16\" height=\"16\"/>\n          </g>\n          <g fill=\"#0f380f\"><path d=\"M0 7h16v1H0zM7 0h1v7H7zM0 15h48v1H0zM16 23h16v1H16zM0 39h16v1H0zM48 39h16v1H48zM32 55h32v1H32zM24 16h1v7h-1zM8 32h1v7H8zM56 48h1v7h-1z\"/></g>\n          \n          <g fill=\"#306230\"><rect x=\"23\" y=\"55\" width=\"2\" height=\"2\"/><rect x=\"23\" y=\"39\" width=\"2\" height=\"2\"/><rect x=\"39\" y=\"39\" width=\"2\" height=\"2\"/><rect x=\"39\" y=\"23\" width=\"2\" height=\"2\"/><rect x=\"55\" y=\"23\" width=\"2\" height=\"2\"/></g>\n          \n          <g><rect x=\"52\" y=\"3\" width=\"1\" height=\"11\" fill=\"#0f380f\"/><path d=\"M53 3h6v1h-1v1h1v1h-6z\" fill=\"#0f380f\"/></g>\n          \n          <g transform=\"translate(4 52)\" fill=\"#0f380f\"><path d=\"M3 0h2v1H3zM1 1h6v5H1zM0 3h1v2H0zM7 3h1v2H7zM1 6h2v2H1zM5 6h2v2H5z\"/><path d=\"M2 2h1v1H2zM5 2h1v1H5z\" fill=\"#9bbc0f\"/></g>\n        "}
export function WorldScene({ world }: { world: string }) {
 if (world === 'space' || world === 'sea') return <svg className="world-scene" viewBox="0 0 320 220" aria-hidden="true"><rect width="320" height="220" rx="18" fill={world === 'space' ? '#182749' : '#c7f0f5'} /><path d="M20 150 160 80 300 150 160 215Z" fill={world === 'space' ? '#536891' : '#23828c'} stroke="#fff" strokeWidth="2"/><g transform="translate(110 40) scale(3)"><Symbol name={world} /></g><path d="M260 110V55h25l-8 10 8 10h-25" fill="none" stroke="#f9ba36" strokeWidth="5"/></svg>
 return <svg className="world-scene" viewBox={world === 'train' ? '0 0 400 250' : world === 'sketchbook' ? '0 0 320 320' : '0 0 64 64'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: scenes[world as keyof typeof scenes] }} /> }
