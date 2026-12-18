import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import {
  createProfile,
  updateMyProfile,
} from '../../../shared/services/main-service';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';
import { launchImageLibrary } from 'react-native-image-picker';
import { buildImageUrl } from '../../../shared/utils/imageHelper';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';

const EditProfileScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { formMaxWidth, contentPadding } = useResponsive();
  const d = route.params?.profile ?? {};

  const initName =
    d?.name ||
    `${d?.FirstName ?? ''}${d?.LastName ? ' ' + d.LastName : ''}`.trim();

  const [fullName, setFullName] = useState(initName);
  const [email, setEmail] = useState(d?.email || d?.Email || '');
  const [mobile, setMobile] = useState(
    d?.mobilenumber || d?.MobileNumber || '',
  );
  const [saving, setSaving] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(() => {
    const imgPath = d?.image || d?.Image;
    if (!imgPath || typeof imgPath !== 'string') return null;
    if (imgPath.startsWith('file://') || imgPath.startsWith('content://'))
      return imgPath;
    return buildImageUrl(imgPath, initName, 'product');
  });

  const initials = (fullName.trim()[0] || 'A').toUpperCase();

  const pickImage = () => {
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.8, selectionLimit: 1 },
      res => {
        const asset = res.assets?.[0];
        if (asset?.uri) {
          setAvatarUri(asset.uri);
          setImageError(false);
        }
      },
    );
  };

  const onSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Name required', 'Please enter your full name.');
      return;
    }
    const isCreateMode =
      route.params?.mode === 'create' ||
      (!d?.id && !d?.Id && !d?._id && !d?.userId);
    const access = await authorizeClientFlow(
      'Profile',
      isCreateMode ? 'CREATE' : 'UPDATE',
      { requireAuth: true },
    );
    if (!access.allowed) {
      Alert.alert(
        access.code === 'AUTH_REQUIRED' ? 'Sign In Required' : 'Access Restricted',
        access.reason || 'Profile update is restricted.',
      );
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', fullName.trim());
      if (email.trim()) {
        formData.append('email', email.trim());
      }
      if (mobile.trim()) {
        formData.append('mobilenumber', mobile.trim());
      }
      if (d?.address || d?.Address) {
        formData.append('address', String(d?.address || d?.Address));
      }

      if (avatarUri && !avatarUri.startsWith('http')) {
        const filename = avatarUri.split('/').pop() || 'avatar.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('image', {
          uri:
            Platform.OS === 'android' &&
            !avatarUri.startsWith('file://') &&
            !avatarUri.startsWith('content://')
              ? `file://${avatarUri}`
              : avatarUri,
          name: filename,
          type,
        } as any);
      }

      let res = await updateMyProfile(
        formData,
        d?.id || d?.Id || d?._id || d?.userId,
      );
      if ((!res || res.status === 404) && isCreateMode) {
        res = await createProfile(formData);
      }
      const status = res?.status;
      const msg =
        res?.data?.message ||
        (status === 200 || status === 201
          ? isCreateMode
            ? 'Profile created!'
            : 'Profile updated!'
          : 'Update failed.');
      if (status === 200 || status === 201) {
        Alert.alert('Success', msg, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', msg);
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const inputBg = isDark ? 'rgba(10, 18, 41, 0.86)' : '#F1F5FC';

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <AppHeader
          title="Edit Profile"
          subtitle="Keep your account details updated"
        />

        <ScrollView
          contentContainerStyle={[
            s.scroll,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 110,
              maxWidth: formMaxWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FadeInSlideView delay={50} style={s.avatarBlock}>
            <TouchableOpacity
              style={s.avatarWrap}
              onPress={pickImage}
              activeOpacity={0.85}
            >
              {avatarUri && !imageError ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={s.avatarImg}
                  onError={() => setImageError(true)}
                />
              ) : (
                <LinearGradient
                  colors={['#3B82F6', '#1D4ED8']}
                  style={s.avatarFallback}
                >
                  <Text style={s.avatarText}>{initials}</Text>
                </LinearGradient>
              )}
              <View
                style={[
                  s.cameraBadge,
                  {
                    backgroundColor: tokens.brand.gold,
                    borderColor: tokens.surface.base,
                  },
                ]}
              >
                <SvkIcon name="sparkles" size={14} color="#050816" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={pickImage}>
              <Text style={[s.changePhoto, { color: tokens.content.brand }]}>
                Change photo
              </Text>
            </TouchableOpacity>
          </FadeInSlideView>

          <FadeInSlideView delay={110}>
            <View
              style={[
                s.card,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
            >
              <View style={s.fieldWrap}>
                <Text
                  style={[s.fieldLabel, { color: tokens.content.secondary }]}
                >
                  FULL NAME
                </Text>
                <View
                  style={[
                    s.inputBox,
                    {
                      backgroundColor: inputBg,
                      borderColor: tokens.border.default,
                    },
                  ]}
                >
                  <SvkIcon
                    name="user"
                    size={18}
                    color={tokens.content.tertiary}
                  />
                  <TextInput
                    style={[s.input, { color: tokens.content.primary }]}
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Your full name"
                    placeholderTextColor={tokens.content.tertiary}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={s.fieldWrap}>
                <Text
                  style={[s.fieldLabel, { color: tokens.content.secondary }]}
                >
                  MOBILE NUMBER
                </Text>
                <View
                  style={[
                    s.inputBox,
                    {
                      backgroundColor: inputBg,
                      borderColor: tokens.border.default,
                    },
                  ]}
                >
                  <SvkIcon
                    name="phone"
                    size={18}
                    color={tokens.content.tertiary}
                  />
                  <TextInput
                    style={[s.input, { color: tokens.content.primary }]}
                    value={mobile}
                    onChangeText={setMobile}
                    placeholder="Mobile number"
                    placeholderTextColor={tokens.content.tertiary}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={[s.fieldWrap, { marginBottom: 0 }]}>
                <Text
                  style={[s.fieldLabel, { color: tokens.content.secondary }]}
                >
                  EMAIL ADDRESS
                </Text>
                <View
                  style={[
                    s.inputBox,
                    {
                      backgroundColor: inputBg,
                      borderColor: tokens.border.default,
                    },
                  ]}
                >
                  <SvkIcon
                    name="mail"
                    size={18}
                    color={tokens.content.tertiary}
                  />
                  <TextInput
                    style={[s.input, { color: tokens.content.primary }]}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@email.com"
                    placeholderTextColor={tokens.content.tertiary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>
          </FadeInSlideView>

          <FadeInSlideView delay={150}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('ChangePassword', { email: email.trim() })
              }
              activeOpacity={0.85}
              style={[
                s.card,
                {
                  marginTop: 14,
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: tokens.brand.accentSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SvkIcon name="lock" size={18} color={tokens.brand.accent} />
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 14.5,
                      fontWeight: '800',
                      color: tokens.content.primary,
                    }}
                  >
                    Password & Security
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '500',
                      color: tokens.content.secondary,
                    }}
                  >
                    Change or set your Customer password
                  </Text>
                </View>
              </View>
              <SvkIcon
                name="chevronRight"
                size={17}
                color={tokens.content.tertiary}
              />
            </TouchableOpacity>
          </FadeInSlideView>
        </ScrollView>

        <View
          style={[
            s.saveBar,
            {
              backgroundColor: tokens.surface.glassStrong,
              borderTopColor: tokens.surface.glassBorder,
              paddingBottom: Math.max(insets.bottom + 12, 20),
            },
          ]}
        >
          <View
            style={{
              maxWidth: formMaxWidth,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <ShimmerButton
              title="Save Changes"
              variant={isDark ? 'champagne' : 'sapphire'}
              loading={saving}
              onPress={onSave}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingTop: 12 },
  avatarBlock: { alignItems: 'center', paddingVertical: 16 },
  avatarWrap: {
    width: 98,
    height: 98,
    borderRadius: 49,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallback: {
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 2,
    borderColor: '#F6C453',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 2,
    borderColor: '#F6C453',
  },
  avatarText: { fontSize: 34, fontWeight: '800', color: '#FFFFFF' },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
  },
  changePhoto: { fontSize: 14, fontWeight: '700', marginTop: 10 },
  card: {
    borderRadius: 24,
    borderWidth: 1.2,
    padding: 18,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '600', padding: 0 },
  saveBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
});

export default EditProfileScreen;
