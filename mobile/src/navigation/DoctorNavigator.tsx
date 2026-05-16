import React from 'react';
import { Image } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import DoctorProfileScreen from '../screens/doctor/DoctorProfileScreen';
import ComingSoonScreen from '../screens/common/ComingSoonScreen';

const BLUE = '#1565c0';

export type DoctorTabParamList = {
  Patients: undefined;
  Appointments: undefined;
  DoctorProfile: undefined;
};

const Tab = createBottomTabNavigator<DoctorTabParamList>();

const GeoMedicoLogo = () => (
  <Image
    source={require('../../assets/logo.png')}
    style={{ width: 80, height: 34, marginRight: 10 }}
    resizeMode="contain"
  />
);

export default function DoctorNavigator() {
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: BLUE,
        tabBarInactiveTintColor: '#888',
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#c5d5f5' },
        headerStyle: { backgroundColor: BLUE },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <GeoMedicoLogo />,
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Patients:      focused ? 'people'    : 'people-outline',
            Appointments:  focused ? 'calendar'  : 'calendar-outline',
            DoctorProfile: focused ? 'person'    : 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Patients"
        component={ComingSoonScreen}
        options={{ title: 'My Patients' }}
        initialParams={{ role: 'doctor' } as any}
      />
      <Tab.Screen
        name="Appointments"
        component={ComingSoonScreen}
        options={{ title: t('nav.appointments') }}
        initialParams={{ role: 'doctor' } as any}
      />
      <Tab.Screen
        name="DoctorProfile"
        component={DoctorProfileScreen}
        options={{ title: t('drprofile.title') }}
      />
    </Tab.Navigator>
  );
}
