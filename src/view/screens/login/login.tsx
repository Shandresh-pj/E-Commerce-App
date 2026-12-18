import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Keyboard,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  DimensionValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import Toast from 'react-native-root-toast';
import { SvkLogo } from '../../../design-system/logo/SvkLogo';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  FadeInSlideView,
  ShimmerButton,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { LOGIN_SUCCESS } from '../../../shared/redux/constants/types';
import authService, {
  EmailCheckResult,
} from '../../../shared/services/auth.service';
import {
  CUSTOMER_USER_TYPE,
  extractAuthPayload,
  persistCustomerSession,
} from '../../../shared/services/customerSession';
import { fetchUserRolePermissions } from '../../../shared/utils/permissionHelper';

const GoogleIcon = ({ size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <Path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <Path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      fill="#FBBC05"
    />
    <Path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      fill="#EA4335"
    />
  </Svg>
);

const AppleIcon = ({ color = '#FFFFFF', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.39c.67-.82 1.13-1.96.99-3.1-.97.04-2.16.65-2.85 1.46-.62.72-1.16 1.88-1.01 3.01 1.09.08 2.2-.55 2.87-1.37z" />
  </Svg>
);

type AuthMode = 'login' | 'signup';
type LoginMethod = 'otp' | 'password';
type AuthStep = 'form' | 'otp';

const DOMAIN_SUGGESTIONS = [
  '@gmail.com',
  '@outlook.com',
  '@yahoo.com',
  '@icloud.com',
];
const MAX_RESEND_ATTEMPTS = 3;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const Login = ({ navigation, route, dispatch }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { width, isTablet, formMaxWidth, contentPadding, fs } = useResponsive();

  const [mode, setMode] = useState<AuthMode>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('otp');
  const [step, setStep] = useState<AuthStep>('form');
  const [tabTrackWidth, setTabTrackWidth] = useState(0);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);

  // Customer Email Check State
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailCheckResult, setEmailCheckResult] = useState<
    (EmailCheckResult & { email: string }) | null
  >(null);

  // OTP Fields & Resend Rate Limiter
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState<number>(0);
  const otpInputs = useRef<Array<TextInput | null>>([]);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const [resendTimer, setResendTimer] = useState(30);
  const [resendCount, setResendCount] = useState(0);
  const [resendLocked, setResendLocked] = useState(false);

  const cardWidth = Math.min(width - contentPadding * 2, formMaxWidth);
  const otpBoxWidth = Math.max(38, Math.min((cardWidth - 88) / 6, 52));

  // UI & Loading States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetStatusMsg, setResetStatusMsg] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);

  // Reanimated Tab Pill & Card Transition
  const tabSlide = useSharedValue(0);
  const stepMotion = useSharedValue(1);
  const exitProgress = useSharedValue(0);

  useEffect(() => {
    tabSlide.value = withSpring(mode === 'login' ? 0 : 1, {
      damping: 18,
      stiffness: 220,
    });
  }, [mode, tabSlide]);

  useEffect(() => {
    stepMotion.value = 0;
    stepMotion.value = withTiming(1, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [step, stepMotion]);

  const pillWidth = tabTrackWidth > 8 ? (tabTrackWidth - 8) / 2 : 0;

  const animatedTabPillStyle = useAnimatedStyle(() => ({
    width: pillWidth > 0 ? pillWidth : '48%',
    transform: [{ translateX: tabSlide.value * pillWidth }],
  }));

  const animatedStepCardStyle = useAnimatedStyle(() => ({
    opacity: (0.85 + stepMotion.value * 0.15) * (1 - exitProgress.value * 0.92),
    transform: [
      { translateX: (1 - stepMotion.value) * 14 },
      { translateY: exitProgress.value * -14 },
      { scale: 1 - exitProgress.value * 0.04 },
    ],
  }));

  // Countdown timer for OTP
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (step === 'otp' && resendTimer > 0) {
      interval = setInterval(() => setResendTimer(prev => prev - 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, resendTimer]);

  const finalizeAuthenticatedSession = useCallback(
    async (
      extracted: ReturnType<typeof extractAuthPayload>,
      fallbackEmail: string,
      welcomeMessage: string,
    ) => {
      const mergedSession = await persistCustomerSession({
        user: extracted.user,
        accessToken: extracted.accessToken,
        refreshToken: extracted.refreshToken,
        fallbackEmail,
      });

      if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test') {
        fetchUserRolePermissions().catch(() => {});
      }

      if (dispatch) {
        dispatch({ type: LOGIN_SUCCESS, payload: { user: mergedSession } });
      }

      if (isMountedRef.current) {
        setPassword('');
        setConfirmPassword('');
        setOtp(['', '', '', '', '', '']);
        setError('');
        exitProgress.value = withTiming(1, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
        });
      }

      Toast.show(welcomeMessage || 'Welcome to SVK MART', {
        duration: Toast.durations.SHORT,
      });

      const redirectTo = route?.params?.redirectTo;
      const redirectTab = route?.params?.redirectTab;
      const redirectParams = route?.params?.redirectParams;
      if (redirectTo === 'Home' && redirectTab) {
        navigation?.replace?.('Home', { screen: redirectTab });
      } else if (redirectTo && redirectTo !== 'Login') {
        navigation?.replace?.(redirectTo, redirectParams);
      } else {
        navigation?.replace?.('Home');
      }
    },
    [dispatch, exitProgress, navigation, route?.params],
  );

  const runEmailCheck = useCallback(async (targetEmail: string) => {
    const clean = targetEmail.trim();
    if (!EMAIL_REGEX.test(clean)) {
      setError('Please enter a valid email address to check');
      return null;
    }

    if (isMountedRef.current) {
      setCheckingEmail(true);
      setError('');
    }
    try {
      const res = await authService.checkCustomerEmail(
        clean,
        CUSTOMER_USER_TYPE,
      );
      // Never retain raw tokens from email-status lookup or bypass credential verification
      const typedResult: EmailCheckResult & { email: string } = {
        ...res,
        accessToken: null,
        refreshToken: null,
        email: clean,
      };
      if (!isMountedRef.current) return typedResult;
      setEmailCheckResult(typedResult);
      return typedResult;
    } catch (e: any) {
      if (isMountedRef.current) {
        const msg =
          e?.response?.data?.message ||
          e?.message ||
          'Unable to verify customer email right now.';
        setError(msg);
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setCheckingEmail(false);
      }
    }
  }, []);

  const calculatePasswordStrength = (pass: string) => {
    if (!pass) return { label: '', color: 'transparent', width: '0%' };
    if (pass.length < 6)
      return { label: 'Weak', color: tokens.semantic.error, width: '33%' };
    if (pass.length < 10 || !/\d/.test(pass) || !/[A-Z]/.test(pass)) {
      return { label: 'Medium', color: tokens.semantic.warning, width: '66%' };
    }
    return { label: 'Strong', color: tokens.semantic.success, width: '100%' };
  };

  const passStrength = calculatePasswordStrength(password);

  const validateForm = () => {
    setError('');
    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name');
        return false;
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Please enter a valid email address');
        return false;
      }
      if (phone.length < 10) {
        setError('Please enter a valid 10-digit mobile number');
        return false;
      }
      if (!password || password.length < 6) {
        setError('Password must be at least 6 characters');
        return false;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return false;
      }
      if (!agreedToTerms) {
        setError('You must agree to the Terms of Service');
        return false;
      }
    } else if (loginMethod === 'otp') {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Please enter a valid email address to receive OTP');
        return false;
      }
    } else {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Please enter a valid email address');
        return false;
      }
      if (!password || password.length < 6) {
        setError('Please enter a valid password (at least 6 characters)');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!validateForm()) return;

    const cleanEmail = email.trim();
    setLoading(true);
    setError('');

    try {
      const currentCheck =
        emailCheckResult?.email === cleanEmail ? emailCheckResult : null;

      if (mode === 'signup') {
        if (currentCheck?.foundEndpoint && currentCheck.registered) {
          setError(
            currentCheck.message ||
              'This Customer email is already registered. Please switch to Sign In.',
          );
          return;
        }

        try {
          const regRes: any = await authService.register({
            name: fullName.trim(),
            email: cleanEmail,
            password,
            mobilenumber: phone.trim(),
            userType: CUSTOMER_USER_TYPE,
            role_id: 8,
          });
          let extracted = extractAuthPayload(
            regRes,
            cleanEmail,
            CUSTOMER_USER_TYPE,
          );

          if (regRes?.data?.success === false) {
            setError(
              extracted.message || 'Registration could not be completed.',
            );
            return;
          }

          // When /auth/register returns created user without a JWT, immediately exchange credentials for a session token
          if (!extracted.accessToken && regRes?.data?.requiresOtp !== true) {
            try {
              const autoLoginRes: any = await authService.loginNew({
                email: cleanEmail,
                password,
                userType: CUSTOMER_USER_TYPE,
              });
              const loginExtracted = extractAuthPayload(
                autoLoginRes,
                cleanEmail,
                CUSTOMER_USER_TYPE,
              );
              if (loginExtracted.accessToken) {
                extracted = loginExtracted;
              }
            } catch {
              // If auto-login fails, fall through cleanly to OTP or login feedback
            }
          }

          if (extracted.accessToken) {
            setEmailCheckResult({
              foundEndpoint: true,
              registered: true,
              exists: true,
              userType: extracted.userType,
              message: extracted.message || 'Customer account registered.',
              user: extracted.user,
              accessToken: null,
              refreshToken: null,
              expiresIn: extracted.expiresIn,
              status: extracted.status,
              rawData: null,
              email: cleanEmail,
            });
            await finalizeAuthenticatedSession(
              extracted,
              cleanEmail,
              'Welcome to SVK MART!',
            );
            return;
          }

          // Send verification OTP cleanly before showing the OTP verification view
          try {
            await authService.sendOtp(cleanEmail, CUSTOMER_USER_TYPE);
          } catch {
            // Non-fatal if OTP delivery unavailable
          }
          setStep('otp');
          setResendTimer(30);
          Toast.show(
            extracted.message ||
              `Account created! Verification code sent to ${cleanEmail}`,
            { duration: Toast.durations.SHORT },
          );
        } catch (e: any) {
          const status = e?.response?.status;
          const msg =
            e?.response?.data?.message ||
            e?.message ||
            'Registration failed. Please check your details.';
          if (status === 409) {
            setEmailCheckResult({
              foundEndpoint: true,
              registered: true,
              exists: true,
              userType: CUSTOMER_USER_TYPE,
              message: msg,
              user: null,
              accessToken: null,
              refreshToken: null,
              expiresIn: null,
              status: 409,
              rawData: e?.response?.data ?? null,
              email: cleanEmail,
            });
          }
          setError(msg);
          return;
        }
      } else if (loginMethod === 'otp') {
        if (currentCheck?.foundEndpoint && !currentCheck.registered) {
          setError(
            currentCheck.message ||
              'This email is not registered yet. Please switch to Create Account.',
          );
          return;
        }

        try {
          const response: any = await authService.sendOtp(
            cleanEmail,
            CUSTOMER_USER_TYPE,
          );
          if (response?.data?.success === false) {
            throw new Error(response.data.message || 'Unable to send OTP');
          }
        } catch (e: any) {
          setError(
            e?.response?.data?.message || e?.message || 'Unable to send OTP',
          );
          return;
        }
        setStep('otp');
        setResendTimer(30);
      } else {
        if (currentCheck?.foundEndpoint && !currentCheck.registered) {
          setError(
            currentCheck.message ||
              'This email is not registered yet. Please register to create a Customer account.',
          );
          return;
        }
        try {
          const res: any = await authService.loginNew({
            email: cleanEmail,
            password,
            userType: CUSTOMER_USER_TYPE,
          });
          const extracted = extractAuthPayload(
            res,
            cleanEmail,
            CUSTOMER_USER_TYPE,
          );

          if (res?.data?.success === false || !extracted.user) {
            setError(
              extracted.message ||
                'Login failed. Please check your credentials.',
            );
            return;
          }

          await finalizeAuthenticatedSession(
            extracted,
            cleanEmail,
            'Welcome back to SVK MART!',
          );
        } catch (e: any) {
          setError(
            e?.response?.data?.message ||
              e?.message ||
              'Invalid email or password',
          );
          return;
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error. Please try again.');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleVerifyOtpWithCode = async (enteredOtp: string) => {
    Keyboard.dismiss();
    if (enteredOtp.length < 6) return;

    const cleanEmail = email.trim();
    setLoading(true);
    setError('');

    try {
      const res: any = await authService.verifyOtp(
        cleanEmail,
        enteredOtp,
        CUSTOMER_USER_TYPE,
      );
      const extracted = extractAuthPayload(res, cleanEmail, CUSTOMER_USER_TYPE);

      if (res?.data?.success === false || !extracted.user) {
        setError(
          extracted.message || 'OTP verification failed. Please try again.',
        );
        return;
      }

      await finalizeAuthenticatedSession(
        extracted,
        cleanEmail,
        'OTP Verified — Welcome to SVK MART!',
      );
    } catch (e: any) {
      setError(
        e?.response?.data?.message ||
          e?.message ||
          'Invalid OTP verification code',
      );
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    Keyboard.dismiss();
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError(
        'Enter your Customer email address above to continue with Google.',
      );
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res: any = await authService.googleLogin({
        email: cleanEmail,
        name: fullName.trim() || cleanEmail.split('@')[0],
        userType: CUSTOMER_USER_TYPE,
      });
      const extracted = extractAuthPayload(res, cleanEmail, CUSTOMER_USER_TYPE);
      if (res?.data?.success === false || !extracted.user) {
        setError(extracted.message || 'Google authentication did not succeed.');
        return;
      }
      await finalizeAuthenticatedSession(
        extracted,
        cleanEmail,
        'Welcome to SVK MART!',
      );
    } catch (e: any) {
      setError(
        e?.response?.data?.message ||
          e?.message ||
          'Google Sign-In unavailable right now.',
      );
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleVerifyOtp = () => {
    handleVerifyOtpWithCode(otp.join(''));
  };

  const handleResendOtp = async () => {
    if (resendCount >= MAX_RESEND_ATTEMPTS) {
      setResendLocked(true);
      setError(
        'Maximum 3 resend attempts reached. Please try resending after 24 hours.',
      );
      return;
    }

    const nextCount = resendCount + 1;
    setResendCount(nextCount);
    setResendTimer(30);
    setError('');

    try {
      await authService.sendOtp(email);
    } catch {
      if (__DEV__) {
        console.warn('OTP resend failed');
      }
    }

    if (nextCount >= MAX_RESEND_ATTEMPTS) {
      setResendLocked(true);
      setError(
        'Maximum 3 resend attempts reached. Please try resending after 24 hours.',
      );
    } else {
      Toast.show(
        `Resend attempt ${nextCount}/${MAX_RESEND_ATTEMPTS}. Verification code sent to ${email}`,
        {
          duration: Toast.durations.SHORT,
        },
      );
    }
  };

  const handleForgotSubmit = async () => {
    if (!forgotEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) return;
    setResetStatusMsg('');
    try {
      await authService.forgotPassword({ email: forgotEmail });
    } catch {
      if (__DEV__) {
        console.warn('Forgot password request failed');
      }
    }
    setForgotSent(true);
  };

  const handleResetWithTokenSubmit = async () => {
    const cleanToken = resetTokenInput.trim();
    if (!cleanToken || !resetNewPass || resetNewPass.length < 6) {
      setResetStatusMsg('Enter a valid reset token and a password (min 6 characters).');
      return;
    }
    setResetSubmitting(true);
    setResetStatusMsg('');
    try {
      const res: any = await authService.resetPassword({
        token: cleanToken,
        password: resetNewPass,
        newPassword: resetNewPass,
      });
      if (res?.data?.success === false) {
        setResetStatusMsg(res?.data?.message || 'Reset failed. Check token and try again.');
        return;
      }
      Toast.show('Password reset successfully. Sign in with your new password.', {
        duration: Toast.durations.SHORT,
      });
      setForgotModalVisible(false);
      setForgotSent(false);
      setResetTokenInput('');
      setResetNewPass('');
    } catch (err: any) {
      setResetStatusMsg(err?.response?.data?.message || 'Unable to reset password.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const cardBg = tokens.surface.glassStrong;
  const cardBorder = tokens.surface.glassBorder;
  const inputBg = tokens.surface.muted;
  const inputBorder = tokens.border.default;
  const trackBg = tokens.surface.secondary;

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
              paddingBottom: Math.max(insets.bottom + 28, 36),
              paddingHorizontal: contentPadding,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Utility Bar */}
          <View style={[styles.topBar, { maxWidth: isTablet ? 640 : width }]}>
            {navigation.canGoBack() ? (
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={[
                  styles.backBtn,
                  {
                    backgroundColor: tokens.surface.glassStrong,
                    borderColor: tokens.surface.glassBorder,
                  },
                ]}
                accessibilityLabel="Go back"
              >
                <SvkIcon name="back" size={18} color={tokens.content.primary} />
              </TouchableOpacity>
            ) : (
              <View style={{ width: 38 }} />
            )}

            <ThemeTogglePill />
          </View>

          {/* Brand Header */}
          <FadeInSlideView delay={60} style={styles.brandHeader}>
            <SvkLogo
              variant="primary"
              size="lg"
              mode={isDark ? 'dark' : 'light'}
              showTagline={true}
            />
            <Text
              style={[styles.welcomeNote, { color: tokens.content.secondary }]}
            >
              {mode === 'signup'
                ? 'Join SVK MART for handpicked luxury & priority care'
                : 'Welcome back to SVK MART — your curated world awaits'}
            </Text>
            <View style={styles.customerPolicyChipWrap}>
              <View
                style={[
                  styles.customerPolicyChip,
                  {
                    backgroundColor: tokens.brand.goldSoft,
                    borderColor: tokens.border.gold,
                  },
                ]}
              >
                <SvkIcon
                  name="shieldCheck"
                  size={12}
                  color={tokens.content.gold}
                />
                <Text
                  style={[
                    styles.customerPolicyText,
                    { color: tokens.content.gold },
                  ]}
                >
                  Customer Account • Manual Logout Only
                </Text>
              </View>
            </View>
          </FadeInSlideView>

          {/* Main Auth Glass Card */}
          <Animated.View
            style={[
              { width: '100%', maxWidth: formMaxWidth },
              animatedStepCardStyle,
            ]}
          >
            <FadeInSlideView
              delay={140}
              style={[
                styles.authCard,
                {
                  maxWidth: formMaxWidth,
                  backgroundColor: cardBg,
                  borderColor: cardBorder,
                },
              ]}
            >
              {step === 'form' ? (
                <>
                  {/* Mode Selector */}
                  <View
                    style={[styles.tabTrack, { backgroundColor: trackBg }]}
                    onLayout={e => setTabTrackWidth(e.nativeEvent.layout.width)}
                  >
                    <Animated.View
                      style={[
                        styles.tabPill,
                        { backgroundColor: tokens.brand.primary },
                        animatedTabPillStyle,
                      ]}
                    />
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        setMode('login');
                        setError('');
                      }}
                      style={styles.tabBtn}
                      accessibilityRole="tab"
                      accessibilityLabel="Sign In Tab"
                    >
                      <Text
                        style={[
                          styles.tabText,
                          {
                            color:
                              mode === 'login'
                                ? tokens.brand.onPrimary
                                : tokens.content.secondary,
                          },
                          mode === 'login' && styles.tabTextActive,
                        ]}
                      >
                        Sign In
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        setMode('signup');
                        setError('');
                      }}
                      style={styles.tabBtn}
                      accessibilityRole="tab"
                      accessibilityLabel="Create Account Tab"
                    >
                      <Text
                        style={[
                          styles.tabText,
                          {
                            color:
                              mode === 'signup'
                                ? tokens.brand.onPrimary
                                : tokens.content.secondary,
                          },
                          mode === 'signup' && styles.tabTextActive,
                        ]}
                      >
                        Create Account
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Login Method Switcher */}
                  {mode === 'login' && (
                    <View style={styles.loginMethodRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          setLoginMethod('otp');
                          setError('');
                        }}
                        style={[
                          styles.methodChip,
                          {
                            backgroundColor:
                              loginMethod === 'otp'
                                ? tokens.brand.primarySoft
                                : inputBg,
                            borderColor:
                              loginMethod === 'otp'
                                ? tokens.brand.primary
                                : inputBorder,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="mail"
                          size={14}
                          color={
                            loginMethod === 'otp'
                              ? tokens.brand.primary
                              : tokens.content.secondary
                          }
                        />
                        <Text
                          style={[
                            styles.methodChipText,
                            {
                              color:
                                loginMethod === 'otp'
                                  ? tokens.brand.primary
                                  : tokens.content.secondary,
                            },
                            loginMethod === 'otp' && { fontWeight: '700' },
                          ]}
                        >
                          Email OTP
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          setLoginMethod('password');
                          setError('');
                        }}
                        style={[
                          styles.methodChip,
                          {
                            backgroundColor:
                              loginMethod === 'password'
                                ? tokens.brand.primarySoft
                                : inputBg,
                            borderColor:
                              loginMethod === 'password'
                                ? tokens.brand.primary
                                : inputBorder,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="lock"
                          size={14}
                          color={
                            loginMethod === 'password'
                              ? tokens.brand.primary
                              : tokens.content.secondary
                          }
                        />
                        <Text
                          style={[
                            styles.methodChipText,
                            {
                              color:
                                loginMethod === 'password'
                                  ? tokens.brand.primary
                                  : tokens.content.secondary,
                            },
                            loginMethod === 'password' && { fontWeight: '700' },
                          ]}
                        >
                          Password
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <Text
                    style={[
                      styles.formSubtitle,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    {mode === 'signup'
                      ? 'Create your SVK account for exclusive collections & real-time tracking.'
                      : loginMethod === 'otp'
                      ? 'Enter your email address to receive an instant 6-digit verification code'
                      : 'Sign in securely with your email address and password'}
                  </Text>

                  {/* Error Banner */}
                  {error ? (
                    <View
                      style={[
                        styles.errorBanner,
                        { backgroundColor: tokens.semantic.errorSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.errorText,
                          { color: tokens.semantic.error },
                        ]}
                      >
                        {error}
                      </Text>
                    </View>
                  ) : null}

                  {/* Full Name (Signup) */}
                  {mode === 'signup' && (
                    <View style={styles.inputWrap}>
                      <Text
                        style={[
                          styles.inputLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        Full Name
                      </Text>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="user"
                          size={18}
                          color={tokens.content.tertiary}
                        />
                        <TextInput
                          value={fullName}
                          onChangeText={setFullName}
                          placeholder="Alex Morgan"
                          placeholderTextColor={tokens.content.tertiary}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                          autoCapitalize="words"
                        />
                      </View>
                    </View>
                  )}

                  {/* Email Address + Check Registered Status */}
                  <View style={styles.inputWrap}>
                    <View style={styles.labelRow}>
                      <Text
                        style={[
                          styles.inputLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        Email Address
                      </Text>
                      <Text
                        style={[
                          styles.roleTagLabel,
                          { color: tokens.brand.accent },
                        ]}
                      >
                        Customer Check
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.inputBox,
                        { backgroundColor: inputBg, borderColor: inputBorder },
                      ]}
                    >
                      <SvkIcon
                        name="mail"
                        size={18}
                        color={tokens.content.tertiary}
                      />
                      <TextInput
                        value={email}
                        onChangeText={txt => {
                          setEmail(txt);
                          if (
                            emailCheckResult &&
                            emailCheckResult.email !== txt.trim()
                          ) {
                            setEmailCheckResult(null);
                          }
                        }}
                        placeholder="alex.morgan@domain.com"
                        placeholderTextColor={tokens.content.tertiary}
                        style={[
                          styles.inputField,
                          { color: tokens.content.primary },
                        ]}
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />
                      <TouchableOpacity
                        onPress={() => runEmailCheck(email)}
                        disabled={checkingEmail}
                        style={[
                          styles.checkEmailBtn,
                          {
                            backgroundColor: emailCheckResult?.registered
                              ? tokens.semantic.successSoft
                              : tokens.brand.primarySoft,
                            borderColor: emailCheckResult?.registered
                              ? tokens.semantic.success
                              : tokens.brand.primary,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Check Email Registration"
                      >
                        {checkingEmail ? (
                          <SvkLoader
                            variant="inline"
                            size="sm"
                            color={tokens.brand.primary}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.checkEmailBtnText,
                              {
                                color: emailCheckResult?.registered
                                  ? tokens.semantic.success
                                  : tokens.brand.primary,
                              },
                            ]}
                          >
                            {emailCheckResult?.registered
                              ? '✓ Registered'
                              : 'Check'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>

                    {/* Customer Email Check Response Card */}
                    {emailCheckResult && (
                      <FadeInSlideView
                        delay={0}
                        offsetY={8}
                        style={[
                          styles.checkStatusCard,
                          {
                            backgroundColor: emailCheckResult.registered
                              ? tokens.semantic.successSoft
                              : emailCheckResult.foundEndpoint
                              ? tokens.brand.goldSoft
                              : tokens.surface.secondary,
                            borderColor: emailCheckResult.registered
                              ? tokens.semantic.success
                              : emailCheckResult.foundEndpoint
                              ? tokens.border.gold
                              : tokens.border.default,
                          },
                        ]}
                      >
                        <View style={styles.checkStatusTopRow}>
                          <SvkIcon
                            name={
                              emailCheckResult.registered
                                ? 'shieldCheck'
                                : 'infoCircle'
                            }
                            size={15}
                            color={
                              emailCheckResult.registered
                                ? tokens.semantic.success
                                : tokens.content.gold
                            }
                          />
                          <Text
                            style={[
                              styles.checkStatusTitle,
                              {
                                color: emailCheckResult.registered
                                  ? tokens.semantic.success
                                  : tokens.content.primary,
                              },
                            ]}
                          >
                            {emailCheckResult.registered
                              ? `Registered ${
                                  emailCheckResult.userType ||
                                  CUSTOMER_USER_TYPE
                                }`
                              : emailCheckResult.foundEndpoint
                              ? 'New Customer Email'
                              : 'Email Format Ready'}
                          </Text>

                          {emailCheckResult.foundEndpoint &&
                            emailCheckResult.registered &&
                            mode === 'signup' && (
                              <TouchableOpacity
                                onPress={() => {
                                  setMode('login');
                                  setError('');
                                }}
                                style={[
                                  styles.checkSwitchPill,
                                  { backgroundColor: tokens.brand.primary },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.checkSwitchPillText,
                                    { color: tokens.brand.onPrimary },
                                  ]}
                                >
                                  Sign In →
                                </Text>
                              </TouchableOpacity>
                            )}

                          {emailCheckResult.foundEndpoint &&
                            !emailCheckResult.registered &&
                            mode === 'login' && (
                              <TouchableOpacity
                                onPress={() => {
                                  setMode('signup');
                                  setError('');
                                }}
                                style={[
                                  styles.checkSwitchPill,
                                  { backgroundColor: tokens.brand.primary },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.checkSwitchPillText,
                                    { color: tokens.brand.onPrimary },
                                  ]}
                                >
                                  Register →
                                </Text>
                              </TouchableOpacity>
                            )}
                        </View>
                        <Text
                          style={[
                            styles.checkStatusMsg,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {emailCheckResult.message}
                        </Text>
                      </FadeInSlideView>
                    )}

                    {email.length > 2 && !email.includes('@') && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.chipRow}
                      >
                        {DOMAIN_SUGGESTIONS.map(domain => (
                          <TouchableOpacity
                            key={domain}
                            onPress={() => setEmail(email + domain)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: tokens.brand.goldSoft,
                                borderColor: tokens.border.gold,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                { color: tokens.content.gold },
                              ]}
                            >
                              {domain}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>

                  {/* Mobile Phone (Signup) */}
                  {mode === 'signup' && (
                    <View style={styles.inputWrap}>
                      <Text
                        style={[
                          styles.inputLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        Mobile Number
                      </Text>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="phone"
                          size={18}
                          color={tokens.content.tertiary}
                        />
                        <TextInput
                          value={phone}
                          onChangeText={setPhone}
                          placeholder="+91 98765 43210"
                          placeholderTextColor={tokens.content.tertiary}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                          keyboardType="phone-pad"
                        />
                      </View>
                    </View>
                  )}

                  {/* Password Field */}
                  {(mode === 'signup' ||
                    (mode === 'login' && loginMethod === 'password')) && (
                    <View style={styles.inputWrap}>
                      <View style={styles.labelRow}>
                        <Text
                          style={[
                            styles.inputLabel,
                            {
                              color: tokens.content.secondary,
                              marginBottom: 0,
                            },
                          ]}
                        >
                          Password
                        </Text>
                        {mode === 'login' && (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 12,
                            }}
                          >
                            <TouchableOpacity
                              onPress={() =>
                                navigation.navigate('SetPassword', {
                                  email: email.trim(),
                                })
                              }
                              accessibilityRole="button"
                              accessibilityLabel="Open Set Password Page"
                            >
                              <Text
                                style={[
                                  styles.forgotLink,
                                  { color: tokens.brand.accent },
                                ]}
                              >
                                Set / Change
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => setForgotModalVisible(true)}
                            >
                              <Text
                                style={[
                                  styles.forgotLink,
                                  { color: tokens.content.gold },
                                ]}
                              >
                                Forgot Password?
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                            marginTop: 6,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="lock"
                          size={18}
                          color={tokens.content.tertiary}
                        />
                        <TextInput
                          value={password}
                          onChangeText={setPassword}
                          placeholder="••••••••••••"
                          placeholderTextColor={tokens.content.tertiary}
                          secureTextEntry={!showPassword}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                        />
                        <TouchableOpacity
                          onPress={() => setShowPassword(!showPassword)}
                          style={styles.eyeBtn}
                        >
                          <SvkIcon
                            name={showPassword ? 'eyeOff' : 'eye'}
                            size={18}
                            color={
                              showPassword
                                ? tokens.brand.gold
                                : tokens.content.tertiary
                            }
                          />
                        </TouchableOpacity>
                      </View>

                      {mode === 'signup' && password.length > 0 && (
                        <View style={styles.strengthRow}>
                          <View
                            style={[
                              styles.strengthTrack,
                              { backgroundColor: tokens.border.default },
                            ]}
                          >
                            <View
                              style={[
                                styles.strengthFill,
                                {
                                  width: passStrength.width as DimensionValue,
                                  backgroundColor: passStrength.color,
                                },
                              ]}
                            />
                          </View>
                          <Text
                            style={[
                              styles.strengthLabel,
                              { color: passStrength.color },
                            ]}
                          >
                            {passStrength.label}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Confirm Password (Signup) */}
                  {mode === 'signup' && (
                    <View style={styles.inputWrap}>
                      <Text
                        style={[
                          styles.inputLabel,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        Confirm Password
                      </Text>
                      <View
                        style={[
                          styles.inputBox,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="lock"
                          size={18}
                          color={tokens.content.tertiary}
                        />
                        <TextInput
                          value={confirmPassword}
                          onChangeText={setConfirmPassword}
                          placeholder="••••••••••••"
                          placeholderTextColor={tokens.content.tertiary}
                          secureTextEntry={!showPassword}
                          style={[
                            styles.inputField,
                            { color: tokens.content.primary },
                          ]}
                        />
                      </View>
                    </View>
                  )}

                  {/* Terms (Signup) */}
                  {mode === 'signup' && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setAgreedToTerms(!agreedToTerms)}
                      style={styles.termsRow}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          { borderColor: tokens.border.strong },
                          agreedToTerms && {
                            backgroundColor: tokens.brand.primary,
                            borderColor: tokens.brand.primary,
                          },
                        ]}
                      >
                        {agreedToTerms && (
                          <Text style={styles.checkMark}>✓</Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.termsText,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        I agree to the{' '}
                        <Text
                          style={{
                            color: tokens.content.gold,
                            fontWeight: '700',
                          }}
                        >
                          Terms of Service
                        </Text>{' '}
                        and{' '}
                        <Text
                          style={{
                            color: tokens.content.gold,
                            fontWeight: '700',
                          }}
                        >
                          Privacy Policy
                        </Text>
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* Main CTA Button */}
                  <ShimmerButton
                    title={
                      mode === 'signup'
                        ? 'Create Account'
                        : loginMethod === 'otp'
                        ? 'Send Verification Code'
                        : 'Sign In Securely'
                    }
                    variant={isDark ? 'champagne' : 'sapphire'}
                    loading={loading}
                    onPress={handleSubmit}
                    style={{ marginTop: 6 }}
                  />

                  {/* Social Divider */}
                  <View style={styles.socialDivider}>
                    <View
                      style={[
                        styles.dividerLine,
                        { backgroundColor: tokens.border.default },
                      ]}
                    />
                    <Text
                      style={[
                        styles.dividerText,
                        { color: tokens.content.tertiary },
                      ]}
                    >
                      OR CONTINUE WITH
                    </Text>
                    <View
                      style={[
                        styles.dividerLine,
                        { backgroundColor: tokens.border.default },
                      ]}
                    />
                  </View>

                  {/* Social Buttons */}
                  <View style={styles.socialRow}>
                    <TouchableOpacity
                      onPress={handleGoogleSignIn}
                      style={[
                        styles.socialBtn,
                        { backgroundColor: inputBg, borderColor: inputBorder },
                      ]}
                      accessibilityLabel="Sign in with Google"
                    >
                      <GoogleIcon size={20} />
                      <Text
                        style={[
                          styles.socialBtnText,
                          { color: tokens.content.primary },
                        ]}
                      >
                        Google
                      </Text>
                    </TouchableOpacity>

                    {Platform.OS === 'ios' && (
                      <TouchableOpacity
                        onPress={handleGoogleSignIn}
                        style={[
                          styles.socialBtn,
                          {
                            backgroundColor: inputBg,
                            borderColor: inputBorder,
                          },
                        ]}
                        accessibilityLabel="Sign in with Apple"
                      >
                        <AppleIcon size={20} color={tokens.content.primary} />
                        <Text
                          style={[
                            styles.socialBtnText,
                            { color: tokens.content.primary },
                          ]}
                        >
                          Apple
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              ) : step === 'otp' ? (
                /* OTP Verification Step */
                <View style={styles.otpContainer}>
                  <View
                    style={[
                      styles.shieldBadge,
                      {
                        backgroundColor: tokens.brand.goldSoft,
                        borderColor: tokens.border.gold,
                      },
                    ]}
                  >
                    <SvkIcon
                      name="shieldCheck"
                      size={28}
                      color={tokens.brand.gold}
                    />
                  </View>

                  <Text
                    style={[
                      styles.otpTitle,
                      { color: tokens.content.primary, fontSize: fs(22) },
                    ]}
                  >
                    Verify Security Code
                  </Text>

                  <View
                    style={[
                      styles.emailPill,
                      { backgroundColor: inputBg, borderColor: inputBorder },
                    ]}
                  >
                    <Text
                      style={[
                        styles.emailPillText,
                        { color: tokens.content.gold },
                      ]}
                      numberOfLines={1}
                    >
                      {email || 'alex.morgan@domain.com'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setStep('form');
                        setError('');
                      }}
                      style={[
                        styles.emailEditBtn,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.emailEditBtnText,
                          { color: tokens.brand.primary },
                        ]}
                      >
                        Edit
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text
                    style={[
                      styles.otpSubtitle,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Enter the 6-digit verification code sent to your email
                    address.
                  </Text>

                  {error ? (
                    <View
                      style={[
                        styles.errorBanner,
                        { backgroundColor: tokens.semantic.errorSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.errorText,
                          { color: tokens.semantic.error },
                        ]}
                      >
                        {error}
                      </Text>
                    </View>
                  ) : null}

                  {/* Responsive OTP Input Grid */}
                  <View style={styles.otpBoxRow}>
                    {otp.map((digit, idx) => {
                      const isFocused = focusedOtpIndex === idx;
                      const isFilled = digit.length > 0;
                      const isComplete = otp.join('').length === 6;

                      return (
                        <View
                          key={idx}
                          style={[
                            styles.otpBoxWrapper,
                            { width: otpBoxWidth, height: otpBoxWidth * 1.15 },
                          ]}
                        >
                          <TextInput
                            ref={ref => {
                              otpInputs.current[idx] = ref;
                            }}
                            value={digit}
                            onFocus={() => setFocusedOtpIndex(idx)}
                            onChangeText={val => {
                              const newOtp = [...otp];
                              newOtp[idx] = val;
                              setOtp(newOtp);
                              if (val && idx < 5) {
                                otpInputs.current[idx + 1]?.focus();
                                setFocusedOtpIndex(idx + 1);
                              }
                              if (newOtp.join('').length === 6) {
                                handleVerifyOtpWithCode(newOtp.join(''));
                              }
                            }}
                            onKeyPress={({ nativeEvent }) => {
                              if (
                                nativeEvent.key === 'Backspace' &&
                                !digit &&
                                idx > 0
                              ) {
                                otpInputs.current[idx - 1]?.focus();
                                setFocusedOtpIndex(idx - 1);
                              }
                            }}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                            style={[
                              styles.otpBox,
                              {
                                width: '100%',
                                height: '100%',
                                backgroundColor: inputBg,
                                borderColor: isComplete
                                  ? tokens.semantic.success
                                  : isFilled
                                  ? tokens.brand.gold
                                  : isFocused
                                  ? tokens.brand.primary
                                  : inputBorder,
                                color: isComplete
                                  ? tokens.semantic.success
                                  : isFilled
                                  ? tokens.content.gold
                                  : tokens.content.primary,
                              },
                            ]}
                          />
                        </View>
                      );
                    })}
                  </View>

                  {/* Resend Countdown Card */}
                  <View
                    style={[
                      styles.resendCard,
                      { backgroundColor: inputBg, borderColor: inputBorder },
                    ]}
                  >
                    <View style={styles.attemptMeter}>
                      <Text
                        style={[
                          styles.attemptMeterLabel,
                          { color: tokens.content.tertiary },
                        ]}
                      >
                        Attempts:
                      </Text>
                      <View style={styles.attemptDots}>
                        {[1, 2, 3].map(num => (
                          <View
                            key={num}
                            style={[
                              styles.attemptDot,
                              { backgroundColor: tokens.border.default },
                              num <= resendCount && {
                                backgroundColor: tokens.semantic.error,
                              },
                            ]}
                          />
                        ))}
                      </View>
                    </View>

                    {resendLocked ? (
                      <Text
                        style={[
                          styles.lockoutText,
                          { color: tokens.semantic.error },
                        ]}
                      >
                        Maximum 3 resend attempts reached. Please try after 24
                        hours.
                      </Text>
                    ) : resendTimer > 0 ? (
                      <View style={styles.timerBadge}>
                        <SvkIcon
                          name="clock"
                          size={13}
                          color={tokens.content.secondary}
                        />
                        <Text
                          style={[
                            styles.timerBadgeText,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          Resend code in{' '}
                          <Text
                            style={{
                              color: tokens.content.gold,
                              fontWeight: '800',
                            }}
                          >
                            {resendTimer}s
                          </Text>
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={handleResendOtp}
                        style={[
                          styles.resendBtnActive,
                          {
                            backgroundColor: tokens.brand.goldSoft,
                            borderColor: tokens.border.gold,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="refreshCw"
                          size={13}
                          color={tokens.content.gold}
                        />
                        <Text
                          style={[
                            styles.resendBtnActiveText,
                            { color: tokens.content.gold },
                          ]}
                        >
                          Resend Code to Email
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <ShimmerButton
                    title={
                      otp.join('').length === 6
                        ? 'Verify & Continue'
                        : 'Verify Code'
                    }
                    variant={isDark ? 'champagne' : 'sapphire'}
                    loading={loading}
                    onPress={handleVerifyOtp}
                    style={{ marginTop: 14 }}
                  />
                </View>
              ) : null}
            </FadeInSlideView>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={forgotModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.default,
              },
            ]}
          >
            <Text
              style={[styles.modalTitle, { color: tokens.content.primary }]}
            >
              Reset Password
            </Text>
            <Text
              style={[
                styles.modalSubtitle,
                { color: tokens.content.secondary },
              ]}
            >
              Enter your registered email address below to receive a secure
              password reset link.
            </Text>

            {forgotSent ? (
              <View style={styles.modalSuccessBox}>
                <Text
                  style={[
                    styles.modalSuccessText,
                    { color: tokens.semantic.success },
                  ]}
                >
                  Reset link sent! Enter your email reset token below or continue
                  with OTP password setup.
                </Text>
                <TextInput
                  value={resetTokenInput}
                  onChangeText={setResetTokenInput}
                  placeholder="Paste reset token from email (optional)"
                  placeholderTextColor={tokens.content.tertiary}
                  style={[
                    styles.modalInput,
                    {
                      color: tokens.content.primary,
                      borderColor: tokens.border.default,
                      backgroundColor: tokens.surface.muted,
                      marginBottom: 8,
                    },
                  ]}
                  autoCapitalize="none"
                />
                <TextInput
                  value={resetNewPass}
                  onChangeText={setResetNewPass}
                  placeholder="New password (min 6 chars)"
                  placeholderTextColor={tokens.content.tertiary}
                  secureTextEntry
                  style={[
                    styles.modalInput,
                    {
                      color: tokens.content.primary,
                      borderColor: tokens.border.default,
                      backgroundColor: tokens.surface.muted,
                      marginBottom: 8,
                    },
                  ]}
                />
                {resetStatusMsg ? (
                  <Text
                    style={{
                      color: tokens.semantic.error,
                      fontSize: 12,
                      marginBottom: 8,
                      textAlign: 'center',
                    }}
                  >
                    {resetStatusMsg}
                  </Text>
                ) : null}
                {resetTokenInput.trim() ? (
                  <TouchableOpacity
                    onPress={handleResetWithTokenSubmit}
                    disabled={resetSubmitting}
                    style={[
                      styles.modalCloseBtn,
                      { backgroundColor: tokens.semantic.success, marginBottom: 8 },
                    ]}
                  >
                    <Text style={styles.modalCloseBtnText}>
                      {resetSubmitting ? 'Resetting...' : 'Reset Password'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={() => {
                    setForgotModalVisible(false);
                    setForgotSent(false);
                    navigation.navigate('SetPassword', {
                      email: forgotEmail.trim() || email.trim(),
                    });
                  }}
                  style={[
                    styles.modalCloseBtn,
                    { backgroundColor: tokens.brand.accent, marginBottom: 8 },
                  ]}
                >
                  <Text
                    style={[
                      styles.modalCloseBtnText,
                      { color: tokens.brand.accentContrast },
                    ]}
                  >
                    Open Set Password
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setForgotModalVisible(false);
                    setForgotSent(false);
                  }}
                  style={[
                    styles.modalCloseBtn,
                    { backgroundColor: tokens.brand.primary },
                  ]}
                >
                  <Text style={styles.modalCloseBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.inputWrap}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Email Address
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      { backgroundColor: inputBg, borderColor: inputBorder },
                    ]}
                  >
                    <SvkIcon
                      name="mail"
                      size={18}
                      color={tokens.content.tertiary}
                    />
                    <TextInput
                      value={forgotEmail}
                      onChangeText={setForgotEmail}
                      placeholder="alex.morgan@domain.com"
                      placeholderTextColor={tokens.content.tertiary}
                      style={[
                        styles.inputField,
                        { color: tokens.content.primary },
                      ]}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    onPress={() => setForgotModalVisible(false)}
                    style={styles.modalCancelBtn}
                  >
                    <Text
                      style={[
                        styles.modalCancelText,
                        { color: tokens.content.secondary },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setForgotModalVisible(false);
                      navigation.navigate('SetPassword', {
                        email: forgotEmail.trim() || email.trim(),
                      });
                    }}
                    style={[
                      styles.modalSubmitBtn,
                      {
                        backgroundColor: tokens.brand.accentSoft,
                        borderWidth: 1,
                        borderColor: tokens.brand.accentBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalSubmitText,
                        { color: tokens.brand.accent },
                      ]}
                    >
                      Set New
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleForgotSubmit}
                    style={[
                      styles.modalSubmitBtn,
                      { backgroundColor: tokens.brand.primary },
                    ]}
                  >
                    <Text style={styles.modalSubmitText}>Send Link</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </MovingBackground>
  );
};

export default Login;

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
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  welcomeNote: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 10,
    textAlign: 'center',
  },
  authCard: {
    width: '100%',
    borderRadius: 28,
    padding: 22,
    borderWidth: 1.2,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  tabTrack: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 24,
    padding: 4,
    position: 'relative',
    marginBottom: 16,
  },
  tabPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 20,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  loginMethodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  methodChip: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  formSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 19,
  },
  errorBanner: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputWrap: {
    marginBottom: 14,
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  forgotLink: {
    fontSize: 12.5,
    fontWeight: '700',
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
    fontSize: 15,
    marginLeft: 10,
    fontWeight: '500',
  },
  eyeBtn: {
    padding: 6,
  },
  chipRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  strengthTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: 8,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  termsText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  socialDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    marginHorizontal: 12,
    letterSpacing: 0.6,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  /* OTP Step */
  otpContainer: {
    alignItems: 'center',
    paddingVertical: 6,
    width: '100%',
  },
  shieldBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  otpTitle: {
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 18,
    marginBottom: 8,
    maxWidth: '92%',
  },
  emailPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    marginRight: 8,
  },
  emailEditBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  emailEditBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  otpSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 18,
  },
  otpBoxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 18,
  },
  otpBoxWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBox: {
    borderRadius: 14,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
  },
  resendCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    marginBottom: 4,
  },
  attemptMeter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  attemptMeterLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginRight: 6,
  },
  attemptDots: {
    flexDirection: 'row',
    gap: 4,
  },
  attemptDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  timerBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  resendBtnActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  resendBtnActiveText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  lockoutText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  customerPolicyChipWrap: {
    marginTop: 10,
    alignItems: 'center',
  },
  customerPolicyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  customerPolicyText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  roleTagLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6,
  },
  checkEmailBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkEmailBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  checkStatusCard: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  checkStatusTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkStatusTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
  },
  checkStatusMsg: {
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  checkSwitchPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  checkSwitchPillText: {
    fontSize: 11,
    fontWeight: '800',
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 13.5,
    marginBottom: 20,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 14,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalSuccessBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  modalSuccessText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalCloseBtn: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 14,
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalInput: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
});
