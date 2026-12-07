import { createElement } from 'react'
import { defaultTheme, type Theme } from './defaultTheme'
import { Symbol } from './Symbols'
import { t } from '../../i18n/I18n'
import './voyage.css'
function voyage(world: 'space' | 'sea'): Theme {
  return { ...defaultTheme, world,
    blockSymbol: type => createElement(Symbol, { name: type, world }),
    runText: () => t(`themes.${world}.run`),
  }
}
export const space = voyage('space')
export const sea = voyage('sea')
