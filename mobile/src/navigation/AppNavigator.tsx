import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import PatientNavigator from './PatientNavigator';
import DoctorNavigator from './DoctorNavigator';
import HospitalNavigator from './HospitalNavigator';
import EmergencyScreen from '../screens/patient/EmergencyScreen';
import ComingSoonScreen from '../screens/common/ComingSoonScreen';
import { ActivityIndicator, View } from 'react-native';

export type RootStackParamList = {
  Auth: undefined;
  PatientApp: undefined;
  DoctorApp: undefined;
  HospitalApp: undefined;
  OtherPortal: undefined;
};

export type PatientStackParamList = {
  PatientTabs: undefined;
  Emergency: undefined;
};

const Root = createNativeStackNavigator<RootStackParamList>();
const PatientStack = createNativeStackNavigator<PatientStackParamList>();

/** Roles that have a full patient portal */
const PATIENT_ROLES = new Set(['patient']);
const DOCTOR_ROLES  = new Set(['doctor']);
const HOSPITAL_ROLES = new Set(['hospital_admin']);

function PatientStackNavigator() {
  return (
    <PatientStack.Navigator screenOptions={{ headerShown: false }}>
      <PatientStack.Screen name="PatientTabs" component={PatientNavigator} />
      <PatientStack.Screen name="Emergency"   component={EmergencyScreen} />
    </PatientStack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f4ff' }}>
        <ActivityIndicator size="large" color="#6a0dad" />
      </View>
    );
  }

  const isPatient  = user && PATIENT_ROLES.has(user.role);
  const isDoctor   = user && DOCTOR_ROLES.has(user.role);
  const isHospital = user && HOSPITAL_ROLES.has(user.role);

  return (
    <NavigationContainer>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Root.Screen name="Auth"        component={AuthNavigator} />
        ) : isPatient ? (
          <Root.Screen name="PatientApp"  component={PatientStackNavigator} />
        ) : isDoctor ? (
          <Root.Screen name="DoctorApp"   component={DoctorNavigator} />
        ) : isHospital ? (
          <Root.Screen name="HospitalApp" component={HospitalNavigator} />
        ) : (
          <Root.Screen name="OtherPortal" component={ComingSoonScreen} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
