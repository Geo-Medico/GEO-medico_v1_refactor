import React from 'react';
import { Image } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import PatientProfileScreen from '../screens/patient/PatientProfileScreen';
import AppointmentsScreen from '../screens/patient/AppointmentsScreen';
import MedicalRecordsScreen from '../screens/patient/MedicalRecordsScreen';
import HomeScreen from '../screens/patient/HomeScreen';

export type PatientTabParamList = {
  Home: undefined;
  Appointments: undefined;
  Records: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<PatientTabParamList>();

const GeoMedicoLogo = () => (
  <Image
    source={require('../../assets/logo.png')}
    style={{ width: 80, height: 34, marginRight: 10 }}
    resizeMode="contain"
  />
);

export default function PatientNavigator() {
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: '#6a0dad',
        tabBarInactiveTintColor: '#888',
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#e0d4f5' },
        headerStyle: { backgroundColor: '#6a0dad' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <GeoMedicoLogo />,
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home:         focused ? 'home'           : 'home-outline',
            Appointments: focused ? 'calendar'       : 'calendar-outline',
            Records:      focused ? 'folder-open'    : 'folder-open-outline',
            Profile:      focused ? 'person'         : 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home"         component={HomeScreen}          options={{ title: t('nav.home'), tabBarLabel: t('nav.home') }} />
      <Tab.Screen name="Appointments" component={AppointmentsScreen}  options={{ title: t('nav.appointments'), tabBarLabel: t('nav.appointments') }} />
      <Tab.Screen name="Records"      component={MedicalRecordsScreen} options={{ title: t('records.title'), tabBarLabel: t('nav.records') }} />
      <Tab.Screen name="Profile"      component={PatientProfileScreen} options={{ title: t('profile.title'), tabBarLabel: t('nav.profile') }} />
    </Tab.Navigator>
  );
}
