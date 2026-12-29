import Svg, { Path } from 'react-native-svg'

/** Berg mit einer Schwungspur entlang der Falllinie */
export const Mountain = ({ height = 300 }: { height?: number }) => (
  <Svg width="100%" height={height} viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Path d="M-60 300 60 150l42 38 60-78 66 74 60-54 170 170z" fill="#1B2D44" />
    <Path d="M20 300 214 40l196 260z" fill="#E6EDF3" />
    <Path d="M214 40 410 300H262l-22-58 26-40-34-46 20-44z" fill="#B9C8D6" />
    <Path d="M212 58c-26 18-30 32-8 44s26 30-6 46-44 38-8 56 34 40-4 62-36 34-26 60" fill="none" stroke="#FF5A1F" strokeWidth={7} strokeLinecap="round" />
  </Svg>
)
