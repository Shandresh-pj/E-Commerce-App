import React from 'react';
import PasswordSecurityView from './PasswordSecurityView';

export const ChangePasswordScreen: React.FC<{
  navigation: any;
  route?: any;
}> = ({ navigation, route }) => (
  <PasswordSecurityView
    navigation={navigation}
    initialMode="change"
    initialEmail={route?.params?.email || ''}
  />
);

export default ChangePasswordScreen;
