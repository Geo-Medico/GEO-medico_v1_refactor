import React from 'react';
import { Image } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import HospitalProfileScreen from '../screens/hospital/HospitalProfileScreen';
import ComingSoonScreen from '../screens/common/ComingSoonScreen';

const TEAL = '#00695c';

export type HospitalTabParamList = {
  Dashboard: undefined;
  Doctors: undefined;
  HospitalProfile: undefined;
};

const Tab = createBottomTabNavigator<HospitalTabParamList>();

const GeoMedicoLogo = () => (
  <Image
    source={require('../../assets/logo.png')}
    style={{ width: 80, height: 34, marginRight: 10 }}
    resizeMode="contain"
  />
);

export default function HospitalNavigator() {
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: TEAL,
        tabBarInactiveTintColor: '#888',
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#b2dfdb' },
        headerStyle: { backgroundColor: TEAL },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <GeoMedicoLogo />,
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard:       focused ? 'grid'       : 'grid-outline',
            Doctors:         focused ? 'medical'    : 'medical-outline',
            HospitalProfile: focused ? 'business'   : 'business-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={ComingSoonScreen}
        options={{ title: 'Dashboard' }}
        initialParams={{ role: 'hospital_admin' } as any}
      />
      <Tab.Screen
        name="Doctors"
        component={ComingSoonScreen}
        options={{ title: 'Doctors' }}
        initialParams={{ role: 'hospital_admin' } as any}
      />
      <Tab.Screen
        name="HospitalProfile"
        component={HospitalProfileScreen}
        options={{ title: t('hprofile.title') }}
      />
    </Tab.Navigator>
  );
}
