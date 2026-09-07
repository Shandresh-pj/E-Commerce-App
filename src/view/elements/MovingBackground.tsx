import React from 'react'
import {
  View,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native'
import LinearGradient from 'react-native-linear-gradient'

interface MovingBackgroundProps {
  theme?: 'yellow' | 'dark' | 'yellow-dark'
  children?: React.ReactNode
  style?: StyleProp<ViewStyle>
}

export const MovingBackground: React.FC<MovingBackgroundProps> = ({
  theme = 'dark',
  children,
  style,
}) => {
  const isDark = theme === 'dark' || theme === 'yellow-dark'

  // Theme color variables
  const bgBaseColor = isDark ? '#050816' : '#F6F8FC'
  const gradientBase = isDark
    ? ['#050816', '#081126', '#0D172B']
    : ['#F6F8FC', '#EEF3FA', '#F6F8FC']

  return (
    <View style={[styles.container, { backgroundColor: bgBaseColor }, style]}>
      {/* Static Base Atmospheric Gradient */}
      <LinearGradient
        colors={gradientBase}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Children Content Layer */}
      <View style={styles.content}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
})

export default MovingBackground
