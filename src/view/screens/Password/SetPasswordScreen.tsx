import React from 'react';
import PasswordSecurityView from './PasswordSecurityView';

export const SetPasswordScreen: React.FC<{ navigation: any; route?: any }> = ({
  navigation,
  route,
}) => (
  <PasswordSecurityView
    navigation={navigation}
    initialMode="set"
    initialEmail={route?.params?.email || ''}
  />
);

export default SetPasswordScreen;
