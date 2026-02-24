import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { colors } from '../theme';
import DashboardScreen from '../screens/DashboardScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import IncomeScreen from '../screens/IncomeScreen';
import BudgetScreen from '../screens/BudgetScreen';
import CreditCardsScreen from '../screens/CreditCardsScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ label, focused }: { label: string; focused: boolean }) => {
  const icons: Record<string, string> = {
    Dashboard: '📊',
    Expenses: '💸',
    Income: '💰',
    Budget: '🎯',
    Cards: '💳',
  };
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 20 }}>{icons[label]}</Text>
      <Text
        style={{
          fontSize: 10,
          color: focused ? colors.primary : colors.textDim,
          fontWeight: focused ? '600' : '400',
        }}
      >
        {label}
      </Text>
    </View>
  );
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: 72,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarShowLabel: false,
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ tabBarIcon: ({ focused }) => <TabIcon label="Dashboard" focused={focused} /> }}
        />
        <Tab.Screen
          name="Expenses"
          component={ExpensesScreen}
          options={{ tabBarIcon: ({ focused }) => <TabIcon label="Expenses" focused={focused} /> }}
        />
        <Tab.Screen
          name="Income"
          component={IncomeScreen}
          options={{ tabBarIcon: ({ focused }) => <TabIcon label="Income" focused={focused} /> }}
        />
        <Tab.Screen
          name="Budget"
          component={BudgetScreen}
          options={{ tabBarIcon: ({ focused }) => <TabIcon label="Budget" focused={focused} /> }}
        />
        <Tab.Screen
          name="Cards"
          component={CreditCardsScreen}
          options={{ tabBarIcon: ({ focused }) => <TabIcon label="Cards" focused={focused} /> }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
