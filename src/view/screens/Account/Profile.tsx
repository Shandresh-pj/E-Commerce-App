import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  Pressable,
  Image,
  Modal,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { buildImageUrl } from '../../../shared/utils/imageHelper';
import { getAsyncData } from '../../../shared/utils/storage';
import {
  clearRuntimeCaches,
  deleteProfile,
  fetchMyProfile,
  fetchMyWishlist,
  subscribeWishlistUpdates,
} from '../../../shared/services/main-service';
import {
  authorizeClientFlow,
  clearCachedPermissions,
  fetchUserRolePermissions,
  hasMenuPermission,
  PermissionEntry,
} from '../../../shared/utils/permissionHelper';
import authService from '../../../shared/services/auth.service';
import { isCustomerUser } from '../../../shared/services/customerSession';
import { LOGOUT } from '../../../shared/redux/constants/types';

interface MenuItemDef {
  label: string;
  icon: SvkIconName;
  route: string;
  menuPermission?: string;
}

interface MenuSectionDef {
  title: string;
  items: MenuItemDef[];
}

export const ProfileScreen = ({ navigation, dispatch }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark, themeMode, setTheme } = useTheme();
  const { width, maxContentWidth, contentPadding, isTablet, isLandscape } =
    useResponsive();

  const [refreshing, setRefreshing] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [rawProfile, setRawProfile] = useState<any>(null);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [permissions, setPermissions] = useState<PermissionEntry[] | null>(
    null,
  );
  const [canAccessProfile, setCanAccessProfile] = useState<boolean>(true);
  const [isCustomerSessionActive, setIsCustomerSessionActive] =
    useState<boolean>(false);

  const [user, setUser] = useState<{
    name: string;
    email: string;
    phone: string;
    avatar: string | null;
  }>({
    name: 'SVK Member',
    email: 'member@svkmart.com',
    phone: '+1 555 000 0000',
    avatar: null,
  });

  const loadProfile = useCallback(async () => {
    try {
      const perms = await fetchUserRolePermissions();
      setPermissions(perms);
      const isProfileAllowed =
        perms && perms.length > 0 ? hasMenuPermission(perms, 'Profile') : true;
      setCanAccessProfile(isProfileAllowed);

      if (!isProfileAllowed) {
        setUser({
          name: 'Access Restricted',
          email: 'Profile view disabled by admin',
          phone: '—',
          avatar: null,
        });
        setRawProfile(null);
        return;
      }

      const stored = await getAsyncData('user');
      const storedUser = stored?.user || stored || {};
      setIsCustomerSessionActive(isCustomerUser(stored));

      const initialName =
        storedUser?.name ||
        storedUser?.fullname ||
        storedUser?.fullName ||
        `${storedUser?.FirstName || ''} ${storedUser?.LastName || ''}`.trim() ||
        storedUser?.username ||
        'SVK Member';

      const initialEmail =
        storedUser?.email || storedUser?.Email || 'member@svkmart.com';
      const initialPhone =
        storedUser?.mobilenumber ||
        storedUser?.mobileNumber ||
        storedUser?.phone ||
        storedUser?.phoneNumber ||
        storedUser?.MobileNumber ||
        'Not specified';

      let initialAvatar =
        storedUser?.image || storedUser?.Image || storedUser?.avatar || null;
      if (initialAvatar && typeof initialAvatar === 'string') {
        if (!initialAvatar.startsWith('file://')) {
          initialAvatar = buildImageUrl(initialAvatar, initialName, 'product');
        }
      }

      setUser({
        name: initialName,
        email: initialEmail,
        phone: initialPhone,
        avatar: initialAvatar,
      });
      setRawProfile(storedUser);

      try {
        const apiData = await fetchMyProfile();
        if (apiData) {
          setRawProfile(apiData);
          const resolvedName =
            apiData.name ||
            apiData.fullname ||
            apiData.fullName ||
            `${apiData.FirstName || ''} ${apiData.LastName || ''}`.trim() ||
            apiData.username ||
            initialName;

          const resolvedEmail = apiData.email || apiData.Email || initialEmail;
          const resolvedPhone =
            apiData.mobilenumber ||
            apiData.mobileNumber ||
            apiData.phone ||
            apiData.phoneNumber ||
            apiData.MobileNumber ||
            initialPhone;

          let resolvedAvatar =
            apiData.image ||
            apiData.Image ||
            apiData.avatar ||
            apiData.avatarUrl ||
            null;
          if (resolvedAvatar && typeof resolvedAvatar === 'string') {
            if (!resolvedAvatar.startsWith('file://')) {
              resolvedAvatar = buildImageUrl(
                resolvedAvatar,
                resolvedName,
                'product',
              );
            }
          }

          setUser({
            name: resolvedName,
            email: resolvedEmail,
            phone: resolvedPhone,
            avatar: resolvedAvatar,
          });
          setImageError(false);
        }
      } catch {
        // Non-fatal API profile refresh error
      }
    } catch {
      // Non-fatal profile loading error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeWishlistUpdates(list => {
      if (Array.isArray(list)) setWishlistCount(list.length);
    });
    return unsub;
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      fetchMyWishlist()
        .then(list => {
          if (Array.isArray(list)) setWishlistCount(list.length);
        })
        .catch(() => {});
    }, [loadProfile]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProfile();
  };

  const handleEditProfilePress = () => {
    if (!canAccessProfile) {
      Alert.alert(
        'Access Restricted',
        'Profile editing is restricted for your role by the administrator.',
        [{ text: 'OK' }],
      );
      return;
    }
    navigation.navigate('EditProfile', { profile: rawProfile || user });
  };

  const handleConfirmLogout = async () => {
    setShowLogoutAlert(false);
    clearRuntimeCaches();
    await clearCachedPermissions();
    await authService.manualLogout();
    if (dispatch) {
      dispatch({ type: LOGOUT });
    }
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const handleDeleteAccount = async () => {
    const access = await authorizeClientFlow('Profile', 'DELETE', {
      requireAuth: true,
    });
    if (!access.allowed) {
      Alert.alert(
        'Access Restricted',
        access.reason || 'Account deletion is not permitted for your role.',
      );
      return;
    }
    const profileId =
      rawProfile?.id ?? rawProfile?.Id ?? rawProfile?._id ?? rawProfile?.userId;
    Alert.alert(
      'Delete Account',
      'This will permanently remove your profile and saved preferences. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteProfile(profileId);
            if (!result.success) {
              Alert.alert(
                'Unable to Delete',
                result.message || 'Could not delete profile right now.',
              );
              return;
            }
            await authService.manualLogout();
            if (dispatch) {
              dispatch({ type: LOGOUT });
            }
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          },
        },
      ],
    );
  };

  const rawMenuSections: MenuSectionDef[] = [
    {
      title: 'Shopping & Orders',
      items: [
        {
          label: 'My Orders',
          icon: 'truck',
          route: 'MyOrders',
          menuPermission: 'Orders',
        },
        {
          label: 'Wishlist',
          icon: 'heart',
          route: 'WishList',
          menuPermission: 'Wishlist',
        },
        {
          label: 'Saved Addresses',
          icon: 'mapPin',
          route: 'Addresses',
          menuPermission: 'Addresses',
        },
        {
          label: 'Payment Methods',
          icon: 'card',
          route: 'PaymentMethods',
          menuPermission: 'Checkout',
        },
      ],
    },
    {
      title: 'Rewards & Privileges',
      items: [
        {
          label: 'SVK Wallet',
          icon: 'wallet',
          route: 'Wallet',
          menuPermission: 'Wallet',
        },
        {
          label: 'Coupons & Offers',
          icon: 'tag',
          route: 'Coupons',
          menuPermission: 'Coupons',
        },
      ],
    },
    {
      title: 'Account & Security',
      items: [
        { label: 'Change Password', icon: 'lock', route: 'ChangePassword' },
        {
          label: 'Set / Reset Password',
          icon: 'shieldCheck',
          route: 'SetPassword',
        },
      ],
    },
    {
      title: 'Preferences & Support',
      items: [
        { label: 'Notifications', icon: 'bell', route: 'Notifications' },
        { label: 'Language', icon: 'globe', route: 'Language' },
        { label: 'Legal & Policies', icon: 'shieldCheck', route: 'Legal' },
        { label: 'Contact Us', icon: 'phone', route: 'ContactUs' },
      ],
    },
  ];

  const filteredMenuSections = rawMenuSections
    .map(section => ({
      ...section,
      items: section.items.filter(item => {
        if (!item.menuPermission) return true;
        if (!permissions || permissions.length === 0) return true;
        return hasMenuPermission(permissions, item.menuPermission);
      }),
    }))
    .filter(section => section.items.length > 0);

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;

  const useTwoColMenu = (isTablet || isLandscape) && width >= 680;
  const initials =
    user.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase() || 'U';

  const topSafeInset = Math.max(insets.top, StatusBar.currentHeight || 0);

  return (
    <MovingBackground style={{ flex: 1 }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <View
        pointerEvents="none"
        style={[
          styles.statusBarShield,
          {
            height: topSafeInset,
            backgroundColor: isDark ? '#050816' : '#F8FAFC',
          },
        ]}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingTop: Math.max(topSafeInset + 8, 16),
            paddingBottom: insets.bottom + 115,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={tokens.brand.primary}
            colors={[tokens.brand.primary, tokens.brand.gold]}
          />
        }
      >
        {/* Profile Identity Card */}
        <FadeInSlideView delay={40}>
          <ScalePressable onPress={handleEditProfilePress} scaleTo={0.985}>
            <View
              style={[
                styles.profileCard,
                { backgroundColor: glassBg, borderColor: glassBorder },
              ]}
            >
              {user.avatar && !imageError ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={styles.avatar}
                  onError={() => setImageError(true)}
                />
              ) : (
                <LinearGradient
                  colors={tokens.gradients.primary}
                  style={styles.avatarFallback}
                >
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </LinearGradient>
              )}

              <View style={styles.profileInfo}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Text
                    style={[styles.name, { color: tokens.content.primary }]}
                  >
                    {user.name}
                  </Text>
                  <View
                    style={[
                      styles.vipBadge,
                      {
                        backgroundColor: canAccessProfile
                          ? tokens.brand.gold
                          : tokens.content.tertiary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.vipText,
                        {
                          color: canAccessProfile
                            ? tokens.brand.onGold
                            : tokens.brand.onPrimary,
                        },
                      ]}
                    >
                      {canAccessProfile
                        ? isCustomerSessionActive
                          ? 'CUSTOMER • PERSISTENT'
                          : 'VIP MEMBER'
                        : 'VIEW ONLY'}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[styles.email, { color: tokens.content.secondary }]}
                  numberOfLines={1}
                >
                  {user.email}
                </Text>
                <Text
                  style={[styles.phone, { color: tokens.content.tertiary }]}
                  numberOfLines={1}
                >
                  {user.phone}
                </Text>
              </View>

              <View
                style={[
                  styles.editBtn,
                  { backgroundColor: tokens.brand.primarySoft },
                ]}
              >
                <SvkIcon
                  name={canAccessProfile ? 'chevronRight' : 'lock'}
                  size={17}
                  color={tokens.brand.primary}
                />
              </View>
            </View>
          </ScalePressable>
        </FadeInSlideView>

        {/* Appearance Mode Card */}
        <FadeInSlideView delay={90}>
          <View
            style={[
              styles.themeCard,
              { backgroundColor: glassBg, borderColor: glassBorder },
            ]}
          >
            <Text
              style={[
                styles.themeHeaderLabel,
                { color: tokens.content.secondary },
              ]}
            >
              APPEARANCE THEME
            </Text>
            <View
              style={[
                styles.themePillsRow,
                { backgroundColor: tokens.surface.secondary },
              ]}
            >
              {(
                [
                  { mode: 'light', label: 'Light', icon: 'sun' as SvkIconName },
                  { mode: 'dark', label: 'Dark', icon: 'moon' as SvkIconName },
                  {
                    mode: 'system',
                    label: 'Auto',
                    icon: 'sparkles' as SvkIconName,
                  },
                ] as const
              ).map(item => {
                const isActive = themeMode === item.mode;
                return (
                  <Pressable
                    key={item.mode}
                    onPress={() => setTheme(item.mode)}
                    style={[
                      styles.themePill,
                      isActive && [
                        styles.themePillActive,
                        { backgroundColor: tokens.brand.primary },
                      ],
                    ]}
                  >
                    <SvkIcon
                      name={item.icon}
                      size={14}
                      color={
                        isActive
                          ? tokens.brand.onPrimary
                          : tokens.content.secondary
                      }
                    />
                    <Text
                      style={[
                        styles.themePillText,
                        {
                          color: isActive
                            ? tokens.brand.onPrimary
                            : tokens.content.secondary,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </FadeInSlideView>

        {/* Quick Settings Highlights (Wishlist, Orders, Wallet) */}
        <FadeInSlideView delay={75} style={styles.quickAccessRow}>
          {[
            {
              label: 'Wishlist',
              value: `${wishlistCount} saved`,
              icon: 'heartFilled' as SvkIconName,
              accent: tokens.brand.rose,
              route: 'WishList',
            },
            {
              label: 'Orders',
              value: 'Track & Reorder',
              icon: 'bag' as SvkIconName,
              accent: tokens.brand.primary,
              route: 'MyOrders',
            },
            {
              label: 'Wallet',
              value: 'Rewards & Cash',
              icon: 'wallet' as SvkIconName,
              accent: tokens.brand.gold,
              route: 'Wallet',
            },
          ].map(card => (
            <ScalePressable
              key={card.label}
              scaleTo={0.96}
              onPress={() => navigation.navigate(card.route)}
              style={[
                styles.quickTile,
                {
                  backgroundColor: glassBg,
                  borderColor: glassBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.quickTileIcon,
                  { backgroundColor: tokens.surface.secondary },
                ]}
              >
                <SvkIcon name={card.icon} size={17} color={card.accent} />
              </View>
              <Text
                style={[styles.quickTileLabel, { color: tokens.content.primary }]}
                numberOfLines={1}
              >
                {card.label}
              </Text>
              <Text
                style={[styles.quickTileSub, { color: tokens.content.tertiary }]}
                numberOfLines={1}
              >
                {card.value}
              </Text>
            </ScalePressable>
          ))}
        </FadeInSlideView>

        {/* Menu Sections */}
        <View style={useTwoColMenu ? styles.menuGridWide : undefined}>
          {filteredMenuSections.map((section, sIdx) => (
            <FadeInSlideView
              key={sIdx}
              delay={130 + sIdx * 45}
              style={[
                styles.sectionContainer,
                useTwoColMenu && styles.sectionWideItem,
              ]}
            >
              <Text
                style={[styles.sectionTitle, { color: tokens.content.secondary }]}
              >
                {section.title}
              </Text>
              <View
                style={[
                  styles.menuCard,
                  { backgroundColor: glassBg, borderColor: glassBorder },
                ]}
              >
                {section.items.map((item, iIdx) => (
                  <Pressable
                    key={iIdx}
                    onPress={() =>
                      navigation.navigate(item.route, { email: user.email })
                    }
                    style={({ pressed }) => [
                      styles.menuItem,
                      iIdx < section.items.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: tokens.border.subtle,
                      },
                      pressed && {
                        backgroundColor: isDark
                          ? 'rgba(255, 255, 255, 0.05)'
                          : 'rgba(37, 99, 235, 0.04)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.menuIconBox,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <SvkIcon
                        name={item.icon}
                        size={17}
                        color={tokens.brand.primary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.menuItemLabel,
                        { color: tokens.content.primary },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.route === 'WishList' && wishlistCount > 0 && (
                      <View
                        style={[
                          styles.menuCountPill,
                          { backgroundColor: tokens.brand.goldSoft },
                        ]}
                      >
                        <PulseAuraDot size={5} color={tokens.brand.rose} />
                        <Text
                          style={[
                            styles.menuCountPillText,
                            { color: tokens.content.gold },
                          ]}
                        >
                          {wishlistCount} saved
                        </Text>
                      </View>
                    )}
                    <SvkIcon
                      name="chevronRight"
                      size={16}
                      color={tokens.content.tertiary}
                    />
                  </Pressable>
                ))}
              </View>
            </FadeInSlideView>
          ))}
        </View>

        {/* Sign Out */}
        <FadeInSlideView delay={280}>
          <ScalePressable onPress={() => setShowLogoutAlert(true)}>
            <View style={styles.logoutBtn}>
              <SvkIcon name="logout" size={18} color="#FFFFFF" />
              <Text style={styles.logoutBtnText}>Sign Out</Text>
            </View>
          </ScalePressable>
          <TouchableOpacity
            onPress={handleDeleteAccount}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Delete Account"
            style={{
              marginTop: 12,
              alignSelf: 'center',
              paddingVertical: 8,
              paddingHorizontal: 16,
            }}
          >
            <Text
              style={{
                color: tokens.semantic.error,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Delete Account
            </Text>
          </TouchableOpacity>
        </FadeInSlideView>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutAlert}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowLogoutAlert(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowLogoutAlert(false)}
          />
          <View
            style={[
              styles.alertCard,
              {
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.default,
              },
            ]}
          >
            <View style={styles.alertIconCircle}>
              <SvkIcon name="logout" size={26} color="#EF4444" />
            </View>

            <Text
              style={[styles.alertTitle, { color: tokens.content.primary }]}
            >
              Sign Out?
            </Text>
            <Text
              style={[styles.alertMessage, { color: tokens.content.secondary }]}
            >
              Are you sure you want to sign out of your account? You can sign
              back in anytime.
            </Text>

            <View style={styles.alertButtonRow}>
              <TouchableOpacity
                style={[
                  styles.alertBtnSecondary,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : '#F1F5F9',
                    borderColor: tokens.border.default,
                  },
                ]}
                onPress={() => setShowLogoutAlert(false)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.alertBtnSecondaryText,
                    { color: tokens.content.primary },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.alertBtnPrimary}
                onPress={handleConfirmLogout}
                activeOpacity={0.85}
              >
                <Text style={styles.alertBtnPrimaryText}>Yes, Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </MovingBackground>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  statusBarShield: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  scrollContent: {},
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 22,
    borderWidth: 1.2,
    marginBottom: 14,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginRight: 14,
    borderWidth: 2,
    borderColor: '#F6C453',
  },
  avatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginRight: 14,
    borderWidth: 2,
    borderColor: '#F6C453',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileInfo: { flex: 1 },
  name: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  vipBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  vipText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  email: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  phone: {
    fontSize: 11.5,
    marginTop: 1,
    fontWeight: '500',
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeCard: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.2,
    marginBottom: 16,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  themeHeaderLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 10,
  },
  themePillsRow: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  themePill: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  themePillActive: {
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  quickAccessRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  quickTile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 12,
    alignItems: 'center',
  },
  quickTileIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickTileLabel: { fontSize: 12.5, fontWeight: '800' },
  quickTileSub: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  menuGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sectionWideItem: {
    width: '48.8%',
  },
  menuCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginRight: 6,
  },
  menuCountPillText: { fontSize: 10.5, fontWeight: '800' },
  themePillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  menuCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuItemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  logoutBtn: {
    width: '100%',
    height: 52,
    backgroundColor: '#EF4444',
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginLeft: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  alertCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1.2,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
  },
  alertIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
  },
  alertButtonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  alertBtnSecondary: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBtnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  alertBtnPrimary: {
    flex: 1.2,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
