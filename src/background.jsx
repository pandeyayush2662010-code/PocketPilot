import { createRoot } from 'react-dom/client'
import Dither from './Dither'

createRoot(document.getElementById('waves')).render(
  <Dither
    waveColor="#bcbcbc"
    backgroundColor="transparent"
    ditherMode="bayer"
    colorNum={4}
    pixelSize={2}
    waveFrequency={3}
    waveAmplitude={0.3}
    disableAnimation
    enableMouseInteraction={false}
    clickRipple={false}
    intro={false}
    dpr={1}
  />
)
