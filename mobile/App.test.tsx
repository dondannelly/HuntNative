import React from 'react'
import { View, StyleSheet, Text } from 'react-native'

// Minimal test app to check if bundling/loading works
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>App Loaded Successfully!</Text>
      <Text style={styles.subtext}>If you see this, bundling is working.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtext: {
    fontSize: 16,
    color: '#666',
  },
})
