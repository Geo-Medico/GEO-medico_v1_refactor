import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AshaDashboardScreen  from '../screens/asha/AshaDashboardScreen';
import AshaPatientsScreen   from '../screens/asha/AshaPatientsScreen';
import AshaVisitsScreen     from '../screens/asha/AshaVisitsScreen';
import AshaProfileScreen    from '../screens/asha/AshaProfileScreen';

const GREEN = '#2e7d32';

export type AshaTabParamList = {
  Dashboard: undefined;
  Patients:  undefined;
  Visits:    undefined;
  Profile:   undefined;
};

const Tab = createBottomTabNavigator<AshaTabParamList>();

type IconPair = [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap];
const ICONS: Record<string, IconPair> = {
  Dashboard: ['home',        'home-outline'],
  Patients:  ['people',      'people-outline'],
  Visits:    ['walk',        'walk-outline'],
  Profile:   ['person',      'person-outline'],
};

export default function AshaNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const [active, inactive] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];
        return {
          tabBarActiveTintColor:   GREEN,
          tabBarInactiveTintColor: '#888',
          tabBarStyle:       { backgroundColor: '#fff', borderTopColor: '#c8e6c9' },
          headerStyle:       { backgroundColor: GREEN },
          headerTintColor:   '#fff',
          headerTitleStyle:  { fontWeight: '700' },
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? active : inactive} size={size} color={color} />
          ),
        };
      }}
    >
      <Tab.Screen name="Dashboard" component={AshaDashboardScreen} options={{ title: 'Overview',   tabBarLabel: 'Home' }} />
      <Tab.Screen name="Patients"  component={AshaPatientsScreen}  options={{ title: 'My Patients', tabBarLabel: 'Patients' }} />
      <Tab.Screen name="Visits"    component={AshaVisitsScreen}    options={{ title: 'Home Visits', tabBarLabel: 'Visits' }} />
      <Tab.Screen name="Profile"   component={AshaProfileScreen}   options={{ title: 'My Profile',  tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}
