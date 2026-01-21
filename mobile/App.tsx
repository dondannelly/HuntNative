import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import MapScreen from './src/screens/MapScreen'

export type RootStackParamList = {
  Map: { resortSlug?: string } | undefined
}

const Stack = createNativeStackNavigator<RootStackParamList>()

export default function App() {
  console.log('App component loaded successfully!')
  
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Map"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen 
          name="Map" 
          component={MapScreen}
          initialParams={undefined}
        />
      </Stack.Navigator>
    </NavigationContainer>
  )
}