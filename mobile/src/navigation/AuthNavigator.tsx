import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RoleSelectScreen from '../screens/auth/RoleSelectScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import OtpScreen from '../screens/auth/OtpScreen';

export type AuthStackParamList = {
  RoleSelect: undefined;
  Login: { role: string; roleLabel: string; roleColor: string };
  Otp: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} />
      <Stack.Screen name="Login"      component={LoginScreen} />
      <Stack.Screen name="Otp"        component={OtpScreen} />
    </Stack.Navigator>
  );
}
