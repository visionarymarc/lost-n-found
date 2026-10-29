# React Bits components

Source: https://github.com/DavidHDev/react-bits/tree/e12c22192ac7b4b452c5e2feb9b586d74765d696/src/ts-default

SpotlightCard and GradientText are vendored from the official TypeScript/CSS variants. See LICENSE.md for the upstream MIT + Commons Clause terms and copyright notice.

Local adaptations: synchronize animation settings in effects for React Compiler, respond to live reduced-motion preference changes, and place styles in the components cascade layer. GradientText is static by default; animation requires the explicit `animated` prop to avoid continuous idle repaints. Application colors and spotlight intensity are configured by SpotlightPanel.
