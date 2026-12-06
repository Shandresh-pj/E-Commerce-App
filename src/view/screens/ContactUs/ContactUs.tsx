import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { postData } from '../../../shared/services/main-service';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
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
                  : tokens.border.default,
                color: tokens.content.primary,
              },
            ]}
            placeholder={placeholder}
            placeholderTextColor={tokens.content.tertiary}
            onBlur={onBlur}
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
  const { formMaxWidth, contentPadding } = useResponsive();
  const [isLoading, setIsLoading] = useState(false);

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

  const onSubmit = async (data: ContactFormInputs) => {
    setIsLoading(true);
    const payload = {
      Name: data.name,
      Email: data.email,
      Phone: data.mobile,
      Subject: `${data.city} - ${data.pincode}`,
      Message: data.message,
    };
    try {
      const response: any = await postData('/ContactUs/Add', payload);
      if (response?.status === 200) {
        Alert.alert('Success', 'Your message has been sent successfully!');
        reset();
      } else {
        Alert.alert('Error', response.message || 'Something went wrong.');
      }
    } catch {
      Alert.alert('Error', 'Failed to connect. Please check your internet.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputBg = isDark ? 'rgba(10, 18, 41, 0.85)' : '#F1F5FC';

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Concierge Support"
        subtitle="We're here whenever you need us"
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
              maxWidth: formMaxWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FadeInSlideView delay={50} style={s.hero}>
            <View
              style={[
                s.heroIconBox,
                {
                  backgroundColor: tokens.brand.goldSoft,
                  borderColor: tokens.border.gold,
                },
              ]}
            >
              <SvkIcon name="phone" size={30} color={tokens.content.gold} />
            </View>
            <Text style={[s.heroTitle, { color: tokens.content.primary }]}>
              Get in Touch
            </Text>
            <Text style={[s.heroSub, { color: tokens.content.secondary }]}>
              Reach out about anything related to your orders or experiences. We
              respond promptly with care.
            </Text>
          </FadeInSlideView>

          <FadeInSlideView delay={110}>
            <View
              style={[
                s.formCard,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
            >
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
        </ScrollView>
      </KeyboardAvoidingView>
    </MovingBackground>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 6 },
  hero: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  heroIconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 1.2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroTitle: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 320 },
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
