import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { SvkLogo } from '../../../design-system/logo/SvkLogo';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import authService from '../../../shared/services/auth.service';
import {
  CUSTOMER_USER_TYPE,
  extractAuthPayload,
  getStoredSessionUser,
  persistCustomerSession,
} from '../../../shared/services/customerSession';

export type PasswordMode = 'set' | 'change';

export interface PasswordSecurityViewProps {
  navigation: any;
  initialMode: PasswordMode;
  initialEmail?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RuleCheck {
  id: string;
  label: string;
  passed: boolean;
}

export const PasswordSecurityView: React.FC<PasswordSecurityViewProps> = ({
  navigation,
  initialMode,
  initialEmail = '',
}) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const {
    isTablet,
    isLandscape,
    isSmallPhone,
    formMaxWidth,
    fs,
    contentPadding,
  } = useResponsive();

  const [mode, setMode] = useState<PasswordMode>(initialMode);
  const [email, setEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [sendingCode, setSendingCode] = useState(false);
  const [codeSentNote, setCodeSentNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{
    title: string;
    message: string;
    status: number;
    email: string;
    tokenUpdated: boolean;
  } | null>(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
      return;
    }
    getStoredSessionUser()
      .then(user => {
        if (!isMountedRef.current || !user) return;
        const storedEmail = user.email || user.Email;
        if (storedEmail && typeof storedEmail === 'string') {
          setEmail(storedEmail);
        }
      })
      .catch(() => {});
  }, [initialEmail]);

  const rules: RuleCheck[] = [
    { id: 'len', label: '8+ characters', passed: newPassword.length >= 8 },
    {
      id: 'upper',
      label: 'Uppercase letter',
      passed: /[A-Z]/.test(newPassword),
    },
    { id: 'num', label: 'Number (0-9)', passed: /\d/.test(newPassword) },
    {
      id: 'sym',
      label: 'Symbol (!@#$...)',
      passed: /[^A-Za-z0-9]/.test(newPassword),
    },
  ];

  const passedCount = rules.filter(r => r.passed).length;
  const strength = (() => {
    if (!newPassword) {
      return { label: '', color: 'transparent', pct: '0%' as const };
    }
    if (newPassword.length < 6 || passedCount <= 1) {
      return {
        label: 'Weak',
        color: tokens.semantic.error,
        pct: '28%' as const,
      };
    }
    if (passedCount === 2) {
      return {
        label: 'Fair',
        color: tokens.semantic.warning,
        pct: '56%' as const,
      };
    }
    if (passedCount === 3) {
      return {
        label: 'Strong',
        color: tokens.brand.primary,
        pct: '82%' as const,
      };
    }
    return {
      label: 'Vault-Grade',
      color: tokens.semantic.success,
      pct: '100%' as const,
    };
  })();

  const passwordsMatch =
    Boolean(newPassword) &&
    Boolean(confirmPassword) &&
    newPassword === confirmPassword;

  const switchMode = (nextMode: PasswordMode) => {
    setMode(nextMode);
    setError('');
    setSuccessInfo(null);
  };

  const handleRequestVerificationCode = async () => {
    Keyboard.dismiss();
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(
        'Enter your registered Customer email address to send a verification code.',
      );
      return;
    }
    setSendingCode(true);
    setError('');
    try {
      await authService.sendOtp(cleanEmail, CUSTOMER_USER_TYPE);
      if (!isMountedRef.current) return;
      setCodeSentNote(`Verification code sent to ${cleanEmail}`);
      Toast.show(`Verification code sent to ${cleanEmail}`, {
        duration: Toast.durations.SHORT,
      });
    } catch (e: any) {
      if (!isMountedRef.current) return;
      setError(
        e?.response?.data?.message ||
          e?.message ||
          'Unable to send verification code right now.',
      );
    } finally {
      if (isMountedRef.current) setSendingCode(false);
    }
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    setError('');
    setSuccessInfo(null);

    const cleanEmail = email.trim();

    if (mode === 'set') {
      if (!EMAIL_REGEX.test(cleanEmail)) {
        setError('Please enter a valid Customer email address.');
        return;
      }
    } else if (!currentPassword || currentPassword.length < 6) {
      setError('Please enter your current password (at least 6 characters).');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (mode === 'change' && currentPassword === newPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const response =
        mode === 'set'
          ? await authService.setPassword({
              email: cleanEmail,
              newPassword,
              confirmPassword,
              otp: otpCode || undefined,
              userType: CUSTOMER_USER_TYPE,
            })
          : await authService.changePassword({
              currentPassword,
              newPassword,
              confirmPassword,
              email: cleanEmail || undefined,
              userType: CUSTOMER_USER_TYPE,
            });

      const body = response?.data ?? {};
      if (body?.success === false) {
        throw new Error(body?.message || 'Password update rejected by server.');
      }

      const extracted = extractAuthPayload(
        response,
        cleanEmail,
        CUSTOMER_USER_TYPE,
      );

      let tokenUpdated = false;
      if (extracted.accessToken || extracted.refreshToken) {
        await persistCustomerSession({
          user: extracted.user,
          accessToken: extracted.accessToken,
          refreshToken: extracted.refreshToken,
          fallbackEmail: cleanEmail,
        });
        tokenUpdated = true;
      }

      if (!isMountedRef.current) return;

      const resolvedMsg =
        extracted.message ||
        body?.message ||
        (mode === 'set'
          ? 'Your Customer account password has been set securely.'
          : 'Your Customer password has been changed successfully.');

      setSuccessInfo({
        title:
          mode === 'set'
            ? 'Password Set Successfully'
            : 'Password Changed Successfully',
        message: resolvedMsg,
        status: response?.status || 200,
        email: cleanEmail,
        tokenUpdated,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpCode('');

      Toast.show(
        mode === 'set'
          ? 'Password set successfully'
          : 'Password changed successfully',
        { duration: Toast.durations.SHORT },
      );
    } catch (e: any) {
      if (!isMountedRef.current) return;
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        (mode === 'set'
          ? 'Unable to set password right now. Please try again.'
          : 'Unable to change password. Check your current password and try again.');
      setError(msg);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;
  const inputBg = tokens.surface.muted;
  const isTwoCol = isTablet || isLandscape;
  const containerMaxWidth = isTwoCol
    ? Math.min(formMaxWidth + 80, 560)
    : formMaxWidth;

  return (
    <MovingBackground style={styles.flex}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top + 10, 20),
              paddingBottom: Math.max(insets.bottom + 36, 44),
              paddingHorizontal: contentPadding,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Navigation Bar */}
          <View style={[styles.topBar, { maxWidth: containerMaxWidth }]}>
            <TouchableOpacity
              onPress={() =>
                navigation.canGoBack()
                  ? navigation.goBack()
                  : navigation.replace('Login')
              }
              style={[
                styles.backBtn,
                {
                  backgroundColor: glassBg,
                  borderColor: glassBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <SvkIcon name="back" size={18} color={tokens.content.primary} />
            </TouchableOpacity>

            <SvkLogo variant="compact" size="sm" showTagline={false} />

            <ThemeTogglePill compact />
          </View>

          {/* Luxury Shield Header */}
          <FadeInSlideView
            delay={40}
            style={[styles.heroBlock, { maxWidth: containerMaxWidth }]}
          >
            <LinearGradient
              colors={tokens.gradients.accent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.shieldMedallion}
            >
              <SvkIcon
                name={mode === 'set' ? 'shieldCheck' : 'lock'}
                size={26}
                color={tokens.brand.accentContrast}
              />
            </LinearGradient>

            <View
              style={[
                styles.eyebrowPill,
                {
                  backgroundColor: tokens.brand.accentSoft,
                  borderColor: tokens.brand.accentBorder,
                },
              ]}
            >
              <PulseAuraDot size={6} color={tokens.brand.rose} />
              <Text
                style={[styles.eyebrowText, { color: tokens.brand.accent }]}
              >
                CUSTOMER VAULT SECURITY
              </Text>
            </View>

            <Text
              style={[
                styles.heading,
                {
                  color: tokens.content.primary,
                  fontSize: fs(isSmallPhone ? 23 : 27),
                },
              ]}
            >
              {mode === 'set' ? 'Set Your Password' : 'Change Password'}
            </Text>
            <Text
              style={[styles.subheading, { color: tokens.content.secondary }]}
            >
              {mode === 'set'
                ? 'Create or reset a strong password for your SVK Customer account without disrupting your session.'
                : 'Rotate your existing password to keep your saved tokens, wallet, and orders safeguarded.'}
            </Text>
          </FadeInSlideView>

          {/* Glass Security Card */}
          <FadeInSlideView
            delay={95}
            style={[
              styles.card,
              {
                maxWidth: containerMaxWidth,
                backgroundColor: glassBg,
                borderColor: glassBorder,
                shadowColor: isDark
                  ? BRAND_COLORS.navy
                  : BRAND_COLORS.primaryDeep,
              },
            ]}
          >
            {/* Mode Switcher */}
            <View
              style={[
                styles.modeTrack,
                {
                  backgroundColor: tokens.surface.secondary,
                  borderColor: tokens.border.subtle,
                },
              ]}
            >
              {(
                [
                  { id: 'change', label: 'Change Password', icon: 'lock' },
                  {
                    id: 'set',
                    label: 'Set / Reset Password',
                    icon: 'shieldCheck',
                  },
                ] as const
              ).map(tab => {
                const active = mode === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => switchMode(tab.id)}
                    accessibilityRole="tab"
                    accessibilityLabel={`${tab.label} Tab`}
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.modeBtn,
                      active && {
                        backgroundColor: tokens.brand.accent,
                      },
                    ]}
                  >
                    <SvkIcon
                      name={tab.icon}
                      size={14}
                      color={
                        active
                          ? tokens.brand.accentContrast
                          : tokens.content.secondary
                      }
                    />
                    <Text
                      style={[
                        styles.modeBtnText,
                        {
                          color: active
                            ? tokens.brand.accentContrast
                            : tokens.content.secondary,
                          fontWeight: active ? '800' : '600',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? (
              <View
                style={[
                  styles.feedbackBanner,
                  {
                    backgroundColor: tokens.semantic.errorSoft,
                    borderColor: tokens.semantic.error,
                  },
                ]}
              >
                <SvkIcon
                  name="alertCircle"
                  size={16}
                  color={tokens.semantic.error}
                />
                <Text
                  style={[
                    styles.feedbackText,
                    { color: tokens.semantic.error },
                  ]}
                >
                  {error}
                </Text>
              </View>
            ) : null}

            {successInfo ? (
              <View
                style={[
                  styles.successCard,
                  {
                    backgroundColor: tokens.semantic.successSoft,
                    borderColor: tokens.semantic.success,
                  },
                ]}
              >
                <View style={styles.successHeader}>
                  <SvkIcon
                    name="checkCircle"
                    size={20}
                    color={tokens.semantic.success}
                  />
                  <Text
                    style={[
                      styles.successTitle,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {successInfo.title}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.successDesc,
                    { color: tokens.content.secondary },
                  ]}
                >
                  {successInfo.message}
                </Text>
                <View style={styles.metaRow}>
                  <Text
                    style={[styles.metaChip, { color: tokens.content.primary }]}
                  >
                    HTTP {successInfo.status}
                  </Text>
                  <Text
                    style={[styles.metaChip, { color: tokens.brand.accent }]}
                  >
                    {CUSTOMER_USER_TYPE}
                  </Text>
                  <Text
                    style={[
                      styles.metaChip,
                      { color: tokens.semantic.success },
                    ]}
                  >
                    {successInfo.tokenUpdated
                      ? 'Token Refreshed'
                      : 'Session Preserved'}
                  </Text>
                </View>
                <ShimmerButton
                  title="Done"
                  variant="accent"
                  onPress={() =>
                    navigation.canGoBack()
                      ? navigation.goBack()
                      : navigation.replace('Login')
                  }
                  style={{ marginTop: 12 }}
                />
              </View>
            ) : (
              <>
                {mode === 'set' ? (
                  <>
                    {/* Customer Email Input + Request Code */}
                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text
                          style={[
                            styles.fieldLabel,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          CUSTOMER EMAIL
                        </Text>
                        <TouchableOpacity
                          onPress={handleRequestVerificationCode}
                          disabled={sendingCode}
                          accessibilityRole="button"
                          accessibilityLabel="Send Password Reset Code"
                        >
                          <Text
                            style={[
                              styles.inlineAction,
                              { color: tokens.brand.accent },
                            ]}
                          >
                            {sendingCode ? 'Sending...' : 'Send Code'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: tokens.border.default,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="mail"
                          size={18}
                          color={tokens.brand.accent}
                        />
                        <TextInput
                          value={email}
                          onChangeText={txt => {
                            setEmail(txt);
                            setError('');
                          }}
                          placeholder="customer@domain.com"
                          placeholderTextColor={tokens.content.tertiary}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          accessibilityLabel="Customer Email Input"
                        />
                      </View>
                      {codeSentNote ? (
                        <Text
                          style={[
                            styles.helperNote,
                            { color: tokens.semantic.success },
                          ]}
                        >
                          {codeSentNote}
                        </Text>
                      ) : null}
                    </View>

                    {/* Optional OTP / Verification Code */}
                    <View style={styles.fieldGroup}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        VERIFICATION CODE (OPTIONAL)
                      </Text>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: tokens.border.default,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="sparkles"
                          size={18}
                          color={tokens.content.tertiary}
                        />
                        <TextInput
                          value={otpCode}
                          onChangeText={txt => {
                            setOtpCode(txt);
                            setError('');
                          }}
                          placeholder="Enter 6-digit OTP if sent"
                          placeholderTextColor={tokens.content.tertiary}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                          keyboardType="number-pad"
                          maxLength={8}
                          accessibilityLabel="Verification Code Input"
                        />
                      </View>
                    </View>
                  </>
                ) : (
                  /* Current Password */
                  <View style={styles.fieldGroup}>
                    <View style={styles.labelRow}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        CURRENT PASSWORD
                      </Text>
                      <TouchableOpacity
                        onPress={() => switchMode('set')}
                        accessibilityRole="button"
                        accessibilityLabel="Switch to Set or Reset Password"
                      >
                        <Text
                          style={[
                            styles.inlineAction,
                            { color: tokens.brand.accent },
                          ]}
                        >
                          Forgot current?
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: inputBg,
                          borderColor: tokens.border.default,
                        },
                      ]}
                    >
                      <SvkIcon
                        name="lock"
                        size={18}
                        color={tokens.content.tertiary}
                      />
                      <TextInput
                        value={currentPassword}
                        onChangeText={txt => {
                          setCurrentPassword(txt);
                          setError('');
                        }}
                        placeholder="Enter current password"
                        placeholderTextColor={tokens.content.tertiary}
                        secureTextEntry={!showCurrent}
                        style={[
                          styles.inputField,
                          { color: tokens.content.primary },
                        ]}
                        accessibilityLabel="Current Password Input"
                      />
                      <TouchableOpacity
                        onPress={() => setShowCurrent(v => !v)}
                        style={styles.eyeBtn}
                        accessibilityLabel="Toggle current password visibility"
                      >
                        <SvkIcon
                          name={showCurrent ? 'eyeOff' : 'eye'}
                          size={18}
                          color={tokens.content.tertiary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* New Password */}
                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    NEW PASSWORD
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: inputBg,
                        borderColor:
                          newPassword.length >= 6
                            ? tokens.border.focus
                            : tokens.border.default,
                      },
                    ]}
                  >
                    <SvkIcon
                      name="shieldCheck"
                      size={18}
                      color={tokens.brand.accent}
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={txt => {
                        setNewPassword(txt);
                        setError('');
                      }}
                      placeholder="Create strong password"
                      placeholderTextColor={tokens.content.tertiary}
                      secureTextEntry={!showNew}
                      style={[
                        styles.inputField,
                        { color: tokens.content.primary },
                      ]}
                      accessibilityLabel="New Password Input"
                    />
                    <TouchableOpacity
                      onPress={() => setShowNew(v => !v)}
                      style={styles.eyeBtn}
                      accessibilityLabel="Toggle new password visibility"
                    >
                      <SvkIcon
                        name={showNew ? 'eyeOff' : 'eye'}
                        size={18}
                        color={tokens.content.tertiary}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Live Strength Meter */}
                  {newPassword ? (
                    <View style={styles.strengthRow}>
                      <View
                        style={[
                          styles.strengthTrack,
                          { backgroundColor: tokens.surface.secondary },
                        ]}
                      >
                        <View
                          style={[
                            styles.strengthFill,
                            {
                              width: strength.pct,
                              backgroundColor: strength.color,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.strengthLabel,
                          { color: strength.color },
                        ]}
                      >
                        {strength.label}
                      </Text>
                    </View>
                  ) : null}

                  {/* Interactive Password Criteria Chips */}
                  <View style={styles.criteriaGrid}>
                    {rules.map(rule => (
                      <View
                        key={rule.id}
                        style={[
                          styles.criteriaPill,
                          {
                            backgroundColor: rule.passed
                              ? tokens.semantic.successSoft
                              : tokens.surface.secondary,
                            borderColor: rule.passed
                              ? tokens.semantic.success
                              : tokens.border.subtle,
                          },
                        ]}
                      >
                        <SvkIcon
                          name={rule.passed ? 'checkCircle' : 'infoCircle'}
                          size={12}
                          color={
                            rule.passed
                              ? tokens.semantic.success
                              : tokens.content.tertiary
                          }
                        />
                        <Text
                          style={[
                            styles.criteriaText,
                            {
                              color: rule.passed
                                ? tokens.semantic.success
                                : tokens.content.tertiary,
                            },
                          ]}
                        >
                          {rule.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Confirm New Password */}
                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    CONFIRM PASSWORD
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: inputBg,
                        borderColor: confirmPassword
                          ? passwordsMatch
                            ? tokens.semantic.success
                            : tokens.semantic.error
                          : tokens.border.default,
                      },
                    ]}
                  >
                    <SvkIcon
                      name={passwordsMatch ? 'checkCircle' : 'lock'}
                      size={18}
                      color={
                        passwordsMatch
                          ? tokens.semantic.success
                          : tokens.content.tertiary
                      }
                    />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={txt => {
                        setConfirmPassword(txt);
                        setError('');
                      }}
                      placeholder="Re-enter new password"
                      placeholderTextColor={tokens.content.tertiary}
                      secureTextEntry={!showConfirm}
                      style={[
                        styles.inputField,
                        { color: tokens.content.primary },
                      ]}
                      accessibilityLabel="Confirm Password Input"
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirm(v => !v)}
                      style={styles.eyeBtn}
                      accessibilityLabel="Toggle confirm password visibility"
                    >
                      <SvkIcon
                        name={showConfirm ? 'eyeOff' : 'eye'}
                        size={18}
                        color={tokens.content.tertiary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <ShimmerButton
                  title={
                    mode === 'set' ? 'Set Customer Password' : 'Update Password'
                  }
                  variant="accent"
                  loading={loading}
                  onPress={handleSubmit}
                  accessibilityLabel="Submit Password Action"
                  rightIcon={
                    <SvkIcon
                      name="shieldCheck"
                      size={17}
                      color={tokens.brand.accentContrast}
                    />
                  }
                  style={{ marginTop: 6 }}
                />

                <ScalePressable
                  onPress={() => switchMode(mode === 'set' ? 'change' : 'set')}
                  style={styles.footerSwitchBtn}
                >
                  <Text
                    style={[
                      styles.footerSwitchText,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    {mode === 'set'
                      ? 'Already know your current password? '
                      : 'Signed in via OTP or forgot current password? '}
                    <Text
                      style={{ color: tokens.brand.accent, fontWeight: '800' }}
                    >
                      {mode === 'set' ? 'Change Password' : 'Set New Password'}
                    </Text>
                  </Text>
                </ScalePressable>
              </>
            )}
          </FadeInSlideView>
        </ScrollView>
      </KeyboardAvoidingView>
    </MovingBackground>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBlock: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 18,
  },
  shieldMedallion: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  heading: {
    fontWeight: '900',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 380,
  },
  card: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.2,
    padding: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 8,
  },
  modeTrack: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 18,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  modeBtnText: {
    fontSize: 12,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  successCard: {
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 16,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  successDesc: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaChip: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 7,
  },
  inlineAction: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  inputField: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    marginLeft: 10,
  },
  eyeBtn: {
    padding: 6,
  },
  helperNote: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  strengthTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 3,
  },
  strengthLabel: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  criteriaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  criteriaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  criteriaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerSwitchBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 4,
  },
  footerSwitchText: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default PasswordSecurityView;
