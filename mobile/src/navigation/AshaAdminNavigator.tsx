import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AshaAdminDashboardScreen  from '../screens/asha/AshaAdminDashboardScreen';
import AshaAdminManageScreen     from '../screens/asha/AshaAdminManageScreen';
import AshaAdminReportsScreen    from '../screens/asha/AshaAdminReportsScreen';
import AshaAdminIncentivesScreen from '../screens/asha/AshaAdminIncentivesScreen';
import AshaProfileScreen         from '../screens/asha/AshaProfileScreen';

const GREEN = '#2e7d32';

export type AshaAdminTabParamList = {
  AdminDashboard:  undefined;
  AdminManage:     undefined;
  AdminReports:    undefined;
  AdminIncentives: undefined;
  AdminProfile:    undefined;
};

const Tab = createBottomTabNavigator<AshaAdminTabParamList>();

type IconPair = [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap];
const ICONS: Record<string, IconPair> = {
  AdminDashboard:  ['home',         'home-outline'],
  AdminManage:     ['people',       'people-outline'],
  AdminReports:    ['bar-chart',    'bar-chart-outline'],
  AdminIncentives: ['cash',         'cash-outline'],
  AdminProfile:    ['person',       'person-outline'],
};

export default function AshaAdminNavigator() {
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
      <Tab.Screen
        name="AdminDashboard"
        component={AshaAdminDashboardScreen}
        options={{ title: 'District Overview', tabBarLabel: 'Dashboard', headerShown: false }}
      />
      <Tab.Screen
        name="AdminManage"
        component={AshaAdminManageScreen}
        options={{ title: 'Manage ASHAs', tabBarLabel: 'Manage ASHAs', headerShown: false }}
      />
      <Tab.Screen
        name="AdminReports"
        component={AshaAdminReportsScreen}
        options={{ title: 'Reports', tabBarLabel: 'Reports', headerShown: false }}
      />
      <Tab.Screen
        name="AdminIncentives"
        component={AshaAdminIncentivesScreen}
        options={{ title: 'Incentives', tabBarLabel: 'Incentives', headerShown: false }}
      />
      <Tab.Screen
        name="AdminProfile"
        component={AshaProfileScreen}
        options={{ title: 'My Profile', tabBarLabel: 'Profile', headerShown: false }}
      />
    </Tab.Navigator>
  );
}
