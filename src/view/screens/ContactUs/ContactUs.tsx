import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useForm, Controller } from 'react-hook-form';
import Toast from 'react-native-root-toast';
import { postData } from '../../../shared/services/main-service';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';

interface ContactFormInputs {
  name: string;
  email: string;
  mobile: string;
  city: string;
  pincode: string;
  message: string;
}

const SUPPORT_TOPICS = [
  'Order Status',
  'Returns & Refunds',
  'Payment Help',
  'VIP Concierge',
];

const SUPPORT_CHANNELS: {
  id: string;
  label: string;
  value: string;
  icon: SvkIconName;
  actionType: 'tel' | 'mail' | 'info';
}[] = [
  {
    id: 'call',
    label: 'Priority Line',
    value: '+91 1800-555-7850',
    icon: 'phone',
    actionType: 'tel',
  },
  {
    id: 'email',
    label: 'Concierge Desk',
    value: 'care@svkmart.com',
    icon: 'mail',
    actionType: 'mail',
  },
  {
    id: 'hours',
    label: 'Live Response',
    value: 'Under 5 Mins · 24/7',
    icon: 'clock',
    actionType: 'info',
  },
  {
    id: 'hq',
    label: 'Flagship Atelier',
    value: 'Chennai, India',
    icon: 'mapPin',
    actionType: 'info',
  },
];

const GlassField = ({
  label,
  name,
  control,
  errors,
  rules,
  placeholder,
  keyboardType,
  autoCapitalize,
  maxLength,
}: any) => {
  const { isDark, tokens } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputBg = isDark ? 'rgba(10, 18, 41, 0.85)' : '#F1F5FC';

  return (
    <View style={s.fieldWrap}>
      <Text style={[s.label, { color: tokens.content.secondary }]}>
        {label}
      </Text>
      <Controller
        control={control}
        name={name}
        rules={rules}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[
              s.input,
              {
                backgroundColor: inputBg,
                borderColor: errors[name]
                  ? tokens.semantic.error
                  : focused
                  ? tokens.brand.accent
                  : tokens.border.default,
                color: tokens.content.primary,
              },
            ]}
            placeholder={placeholder}
            placeholderTextColor={tokens.content.tertiary}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              onBlur();
            }}
            onChangeText={onChange}
            value={value}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            maxLength={maxLength}
          />
        )}
      />
      {errors[name] && (
        <Text style={[s.errorText, { color: tokens.semantic.error }]}>
          {errors[name].message}
        </Text>
      )}
    </View>
  );
};

export default function ContactUs() {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const {
    width,
    formMaxWidth,
    maxContentWidth,
    contentPadding,
    isTablet,
    isLandscape,
    isSmallPhone,
  } = useResponsive();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState(SUPPORT_TOPICS[0]);

  const heroFloatY = useSharedValue(0);
  const haloScale = useSharedValue(1);
  const haloOpacity = useSharedValue(0.42);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        heroFloatY.value = withRepeat(
          withSequence(
            withTiming(-5, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          true,
        );
        haloScale.value = withRepeat(
          withSequence(
            withTiming(1.16, { duration: 1850, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.96, { duration: 1850, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        );
        haloOpacity.value = withRepeat(
          withSequence(withTiming(0.85, { duration: 1850 }), withTiming(0.28, { duration: 1850 })),
          -1,
          true,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [haloOpacity, haloScale, heroFloatY]);

  const heroFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: heroFloatY.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
    opacity: haloOpacity.value,
  }));

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactFormInputs>({
    defaultValues: {
      name: '',
      email: '',
      mobile: '',
      city: '',
      pincode: '',
      message: '',
    },
  });

  const handleChannelPress = (ch: (typeof SUPPORT_CHANNELS)[number]) => {
    if (ch.actionType === 'tel') {
      Linking.openURL('tel:+9118005557850').catch(() => {});
    } else if (ch.actionType === 'mail') {
      Linking.openURL('mailto:care@svkmart.com').catch(() => {});
    } else {
      Toast.show(`${ch.label}: ${ch.value}`, { duration: Toast.durations.SHORT });
    }
  };

  const onSubmit = async (data: ContactFormInputs) => {
    setIsLoading(true);
    const payload = {
      Name: data.name,
      Email: data.email,
      Phone: data.mobile,
      Subject: `[${selectedTopic}] ${data.city} - ${data.pincode}`,
      Message: data.message,
    };
    try {
      const response: any = await postData('/ContactUs/Add', payload);
      if (response?.status === 200 || response?.status === 201) {
        Alert.alert('Success', 'Your concierge request has been delivered!');
        reset();
      } else {
        Alert.alert('Error', response?.message || 'Something went wrong.');
      }
    } catch {
      Alert.alert('Error', 'Failed to connect. Please check your internet.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputBg = isDark ? 'rgba(10, 18, 41, 0.85)' : '#F1F5FC';
  const isWideSplit = (isTablet || isLandscape) && width >= 680;
  const containerMaxWidth = isWideSplit ? Math.min(maxContentWidth, 980) : formMaxWidth;

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="SVK MART Concierge"
        subtitle="Dedicated assistance around the clock"
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={[
            s.scrollContent,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 36,
              maxWidth: containerMaxWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[isWideSplit && s.splitRow]}>
            <View style={[isWideSplit && s.splitLeft]}>
              <FadeInSlideView delay={40} style={s.hero}>
                <View style={s.medallionBox}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      s.medallionHalo,
                      {
                        borderColor: tokens.border.gold,
                        backgroundColor: tokens.brand.goldSoft,
                      },
                      haloStyle,
                    ]}
                  />
                  <Animated.View style={heroFloatStyle}>
                    <LinearGradient
                      colors={tokens.gradients.accent}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={s.heroIconBox}
                    >
                      <SvkIcon
                        name="phone"
                        size={28}
                        color={tokens.brand.accentContrast}
                      />
                    </LinearGradient>
                  </Animated.View>
                </View>

                <View
                  style={[
                    s.liveBadge,
                    {
                      backgroundColor: tokens.semantic.successSoft,
                      borderColor: tokens.semantic.success,
                    },
                  ]}
                >
                  <PulseAuraDot size={6} color={tokens.semantic.success} />
                  <Text style={[s.liveBadgeText, { color: tokens.semantic.success }]}>
                    CONCIERGE ONLINE • AVG REPLY &lt; 5 MIN
                  </Text>
                </View>

                <Text
                  style={[
                    s.heroTitle,
                    { color: tokens.content.primary, fontSize: isSmallPhone ? 20 : 23 },
                  ]}
                >
                  How Can We Assist You?
                </Text>
                <Text style={[s.heroSub, { color: tokens.content.secondary }]}>
                  Reach out about orders, returns, payments, or curated picks. Every inquiry receives personal care.
                </Text>
              </FadeInSlideView>

              {/* Quick Contact Channels */}
              <FadeInSlideView delay={85} style={s.channelGrid}>
                {SUPPORT_CHANNELS.map(ch => (
                  <ScalePressable
                    key={ch.id}
                    scaleTo={0.96}
                    onPress={() => handleChannelPress(ch)}
                    style={[
                      s.channelCard,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: tokens.surface.glassBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        s.channelIcon,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <SvkIcon name={ch.icon} size={16} color={tokens.brand.primary} />
                    </View>
                    <Text
                      style={[s.channelLabel, { color: tokens.content.tertiary }]}
                      numberOfLines={1}
                    >
                      {ch.label}
                    </Text>
                    <Text
                      style={[s.channelValue, { color: tokens.content.primary }]}
                      numberOfLines={1}
                    >
                      {ch.value}
                    </Text>
                  </ScalePressable>
                ))}
              </FadeInSlideView>
            </View>

            <FadeInSlideView
              delay={125}
              style={[isWideSplit && s.splitRight]}
            >
              <View
                style={[
                  s.formCard,
                  {
                    backgroundColor: tokens.surface.glassStrong,
                    borderColor: tokens.surface.glassBorder,
                  },
                ]}
              >
                <Text style={[s.label, { color: tokens.content.secondary }]}>
                  Inquiry Topic
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 14 }}
                >
                  {SUPPORT_TOPICS.map(topic => {
                    const active = topic === selectedTopic;
                    return (
                      <Pressable
                        key={topic}
                        onPress={() => setSelectedTopic(topic)}
                        style={[
                          s.topicChip,
                          {
                            backgroundColor: active
                              ? tokens.brand.primary
                              : tokens.surface.secondary,
                            borderColor: active
                              ? tokens.brand.primary
                              : tokens.border.subtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.topicChipText,
                            {
                              color: active
                                ? tokens.brand.onPrimary
                                : tokens.content.secondary,
                            },
                          ]}
                        >
                          {topic}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              <GlassField
                label="Name"
                name="name"
                control={control}
                errors={errors}
                rules={{ required: 'Name is required' }}
                placeholder="Enter your name"
                autoCapitalize="words"
              />
              <GlassField
                label="Email Address"
                name="email"
                control={control}
                errors={errors}
                rules={{
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                }}
                placeholder="Enter email address"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <GlassField
                label="Mobile Number"
                name="mobile"
                control={control}
                errors={errors}
                rules={{
                  required: 'Mobile number is required',
                  pattern: {
                    value: /^[0-9]{10,12}$/,
                    message: 'Enter a valid mobile number',
                  },
                }}
                placeholder="Enter mobile number"
                keyboardType="phone-pad"
              />
              <View style={s.rowFields}>
                <View style={{ flex: 1 }}>
                  <GlassField
                    label="City"
                    name="city"
                    control={control}
                    errors={errors}
                    rules={{ required: 'City is required' }}
                    placeholder="City"
                    autoCapitalize="words"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <GlassField
                    label="Pincode"
                    name="pincode"
                    control={control}
                    errors={errors}
                    rules={{
                      required: 'Pincode is required',
                      pattern: {
                        value: /^[0-9]{6}$/,
                        message: 'Enter 6-digit pincode',
                      },
                    }}
                    placeholder="Pincode"
                    keyboardType="numeric"
                    maxLength={6}
                  />
                </View>
              </View>

              <View style={s.fieldWrap}>
                <Text style={[s.label, { color: tokens.content.secondary }]}>
                  Message
                </Text>
                <Controller
                  control={control}
                  name="message"
                  rules={{ required: 'Message is required' }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[
                        s.input,
                        s.textArea,
                        {
                          backgroundColor: inputBg,
                          borderColor: errors.message
                            ? tokens.semantic.error
                            : tokens.border.default,
                          color: tokens.content.primary,
                        },
                      ]}
                      placeholder="Enter your message"
                      placeholderTextColor={tokens.content.tertiary}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                    />
                  )}
                />
                {errors.message && (
                  <Text style={[s.errorText, { color: tokens.semantic.error }]}>
                    {errors.message.message}
                  </Text>
                )}
              </View>

              <ShimmerButton
                title="Send Message"
                variant={isDark ? 'champagne' : 'sapphire'}
                loading={isLoading}
                onPress={handleSubmit(onSubmit)}
                style={{ marginTop: 6 }}
              />
            </View>
          </FadeInSlideView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </MovingBackground>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 6 },
  splitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  splitLeft: { flex: 0.92 },
  splitRight: { flex: 1.1 },
  hero: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  medallionBox: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  medallionHalo: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 26,
    borderWidth: 1.5,
  },
  heroIconBox: {
    width: 64,
    height: 64,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  liveBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  heroTitle: { fontSize: 22, fontWeight: '900', marginBottom: 6, textAlign: 'center' },
  heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 340 },
  channelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  channelCard: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 12,
  },
  channelIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  channelLabel: { fontSize: 10.5, fontWeight: '700' },
  channelValue: { fontSize: 12.5, fontWeight: '800', marginTop: 2 },
  topicChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 8,
  },
  topicChipText: { fontSize: 12, fontWeight: '700' },
  formCard: {
    borderWidth: 1.2,
    borderRadius: 24,
    padding: 18,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  rowFields: { flexDirection: 'row', gap: 12 },
  fieldWrap: { marginBottom: 14 },
  label: {
    fontSize: 11.5,
    fontWeight: '800',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  textArea: { height: 110, paddingTop: 12 },
  errorText: { fontSize: 11.5, marginTop: 4 },
});
