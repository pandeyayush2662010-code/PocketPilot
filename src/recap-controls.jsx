import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import {Button} from '@astryxdesign/core/Button'
import {HStack} from '@astryxdesign/core/Stack'
import {Text} from '@astryxdesign/core/Text'
import {Theme} from '@astryxdesign/core/theme'
import {createPortal} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {defaultThemeSlug, themes} from './astryx-themes.js'

const theme = themes[defaultThemeSlug]

export function createRecapControls(container) {
  const root = createRoot(container)
  return {
    update({index, length, move, shareActions, exportCard}) {
      root.render(
        <Theme theme={theme} mode="light">
          <HStack gap={3} hAlign="between" vAlign="center">
            <Button className="recap-action" label="Previous" size="lg"
              isDisabled={index === 0} onClick={() => move(index - 1)} />
            <Text type="supporting" color="secondary" aria-live="polite">{index + 1} of {length}</Text>
            <Button className="recap-action recap-primary" label="Next" size="lg" variant="primary"
              isDisabled={index === length - 1} onClick={() => move(index + 1)} />
          </HStack>
          {shareActions && createPortal(
            <Theme theme={theme} mode="light">
              <HStack gap={2} wrap="wrap">
                <Button className="recap-action recap-primary" label="Download image" size="lg" variant="primary"
                  clickAction={() => exportCard('image')} />
                <Button className="recap-action" label="Copy summary" size="lg"
                  clickAction={() => exportCard('text')} />
              </HStack>
            </Theme>,
            shareActions,
            'share-actions'
          )}
        </Theme>
      )
    },
    unmount() {
      root.unmount()
    }
  }
}
