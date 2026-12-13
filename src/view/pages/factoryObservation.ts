import type { Frame, Pile } from '../../model/factory/types'
import { t } from '../../i18n/I18n'

const piles: Pile[] = ['leaf', 'moon', 'sun']
const label = (key: string) => t(`factory.${key}`)
/** One sentence about what the latest factory frame did (shared by free factory and missions). */
export function factoryObservation(frame: Frame | null, previous: Frame | null) {
  if (!frame) return label('ready')
  if (frame.error) return t(`factory.errors.${frame.error.code}`, { ...frame.error.params, pile: frame.error.params.pile ? label(frame.error.params.pile) : '' })
  if (frame.event === 'end') return label('ended')
  if (frame.event === 'unconnected') return label('unconnected')
  if (frame.event === 'signal') return t('factory.signalDelivered', { signal: frame.context.signal?.signal ?? '' })
  if (frame.event === 'check') return label('checked')
  if (previous && !previous.state.held && frame.state.held) {
    const place = previous.state.belt.some(b => b.id === frame.state.held!.id) ? 'belt' : piles.find(p => previous.state.piles[p].some(b => b.id === frame.state.held!.id)) ?? 'belt'
    return t('factory.took', { place: label(place), shape: frame.state.held.shape })
  }
  if (previous?.state.held && !frame.state.held) {
    const place = piles.find(p => frame.state.piles[p].some(b => b.id === previous.state.held!.id)) ?? 'leaf'
    return t('factory.put', { place: label(place), shape: previous.state.held.shape })
  }
  if (previous && frame.state.A !== previous.state.A) return t('factory.changed', { value: frame.state.A })
  if (typeof frame.value === 'number') return t('factory.read', { value: frame.value })
  return label('observing')
}
