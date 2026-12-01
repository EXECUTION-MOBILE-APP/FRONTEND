// Navigation: auth gate -> bottom tabs (role-aware) -> pushed detail/form/module screens.
import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme';
import { Loader } from '../components/ui';
import HeaderBell from '../components/HeaderBell';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import ProjectsScreen from '../screens/ProjectsScreen';
import ProjectDetailScreen from '../screens/ProjectDetailScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DailyReportsScreen from '../screens/DailyReportsScreen';
import ReportDetailScreen from '../screens/ReportDetailScreen';
import SubmitUpdateScreen from '../screens/SubmitUpdateScreen';
import MaterialsScreen from '../screens/MaterialsScreen';
import MaterialRequestsScreen from '../screens/MaterialRequestsScreen';
import NewMaterialScreen from '../screens/NewMaterialScreen';
import HandoversScreen from '../screens/HandoversScreen';
import HandoverDetailScreen from '../screens/HandoverDetailScreen';
import DesignRequestsScreen from '../screens/DesignRequestsScreen';
import NewDesignRequestScreen from '../screens/NewDesignRequestScreen';
import WorkScheduleScreen from '../screens/WorkScheduleScreen';
import NewWorkScheduleScreen from '../screens/NewWorkScheduleScreen';
import TeamScreen from '../screens/TeamScreen';
import NewTeamMemberScreen from '../screens/NewTeamMemberScreen';
import MoreScreen from '../screens/MoreScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONS = {
  Dashboard: 'grid-outline',
  Projects: 'business-outline',
  Reports: 'document-text-outline',
  Design: 'color-palette-outline',
  More: 'ellipsis-horizontal',
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);   // clear the Android gesture bar / iPhone home indicator
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '800' },
        headerRight: () => <HeaderBell />,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, height: 56 + bottom, paddingBottom: bottom, paddingTop: 7 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
        tabBarIconStyle: { marginTop: 1 },
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name] || 'ellipse-outline'} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Projects" component={ProjectsScreen} options={{ title: 'My Projects' }} />
      <Tab.Screen name="Reports" component={DailyReportsScreen} options={{ title: 'Daily Reports' }} />
      <Tab.Screen name="Design" component={DesignRequestsScreen} options={{ title: 'Design Requests' }} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, booting } = useAuth();
  if (booting) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Loader label="Loading…" /></View>;

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '800' },
      }}
    >
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
          <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ title: 'Project' }} />
          <Stack.Screen name="MaterialRequests" component={MaterialRequestsScreen} options={{ title: 'Material requests' }} />
          <Stack.Screen name="ReportDetail" component={ReportDetailScreen} options={{ title: 'Daily Update' }} />
          <Stack.Screen name="SubmitUpdate" component={SubmitUpdateScreen} options={{ title: 'Submit Daily Update' }} />
          <Stack.Screen name="Handovers" component={HandoversScreen} options={{ title: 'Handovers' }} />
          <Stack.Screen name="HandoverDetail" component={HandoverDetailScreen} options={{ title: 'Handover' }} />
          <Stack.Screen name="NewMaterial" component={NewMaterialScreen} options={{ title: 'Request Material' }} />
          <Stack.Screen name="DesignRequests" component={DesignRequestsScreen} options={{ title: 'Design Requests' }} />
          <Stack.Screen name="NewDesignRequest" component={NewDesignRequestScreen} options={{ title: 'Raise Design Request' }} />
          <Stack.Screen name="WorkSchedule" component={WorkScheduleScreen} options={{ title: 'Work Schedule' }} />
          <Stack.Screen name="NewWorkSchedule" component={NewWorkScheduleScreen} options={{ title: 'Share Work Schedule' }} />
          <Stack.Screen name="Team" component={TeamScreen} options={{ title: 'Team & Logins' }} />
          <Stack.Screen name="NewTeamMember" component={NewTeamMemberScreen} options={{ title: 'Add Team Member' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Account' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
