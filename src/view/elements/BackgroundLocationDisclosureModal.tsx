import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { useTheme } from '../../shared/context/ThemeContext';

interface BackgroundLocationDisclosureModalProps {
  visible: boolean;
  onAgree: () => void;
  onDeny: () => void;
}

export const BackgroundLocationDisclosureModal: React.FC<
  BackgroundLocationDisclosureModalProps
> = ({ visible, onAgree, onDeny }) => {
  const { tokens, isDark } = useTheme();
  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onDeny}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.container}>
          <View
            style={[
              styles.dialogCard,
              {
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.default,
                borderWidth: 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: tokens.brand.primarySoft },
              ]}
            >
              <SvkIcon name="mapPin" size={34} color={tokens.brand.primary} />
            </View>

            <Text style={[styles.title, { color: tokens.content.primary }]}>
              Location Access Disclosure
            </Text>

            <ScrollView
              style={styles.scrollContent}
              contentContainerStyle={styles.scrollInner}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={[
                  styles.description,
                  { color: tokens.content.secondary },
                ]}
              >
                This app collects{' '}
                <Text
                  style={[styles.boldText, { color: tokens.content.primary }]}
                >
                  Location Data
                </Text>{' '}
                to enable features such as live delivery tracking, route
                calculation, and instant local availability{' '}
                <Text
                  style={[
                    styles.highlightText,
                    { color: tokens.semantic.error },
                  ]}
                >
                  even when the app is closed or not in use
                </Text>
                .
              </Text>

              <View style={styles.bulletList}>
                <View style={styles.bulletPoint}>
                  <Text
                    style={[styles.bulletDot, { color: tokens.brand.primary }]}
                  >
                    •
                  </Text>
                  <Text
                    style={[
                      styles.bulletText,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.boldText,
                        { color: tokens.content.primary },
                      ]}
                    >
                      Live Delivery Tracking:
                    </Text>{' '}
                    Tracks position to calculate real-time distance and accurate
                    ETAs.
                  </Text>
                </View>

                <View style={styles.bulletPoint}>
                  <Text
                    style={[styles.bulletDot, { color: tokens.brand.primary }]}
                  >
                    •
                  </Text>
                  <Text
                    style={[
                      styles.bulletText,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.boldText,
                        { color: tokens.content.primary },
                      ]}
                    >
                      Background Updates:
                    </Text>{' '}
                    Collects location updates in the background during active
                    delivery tracking.
                  </Text>
                </View>

                <View style={styles.bulletPoint}>
                  <Text
                    style={[styles.bulletDot, { color: tokens.brand.primary }]}
                  >
                    •
                  </Text>
                  <Text
                    style={[
                      styles.bulletText,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.boldText,
                        { color: tokens.content.primary },
                      ]}
                    >
                      Data Privacy:
                    </Text>{' '}
                    Your location data is securely encrypted and never sold or
                    shared with unauthorized third parties.
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.footnote, { color: tokens.content.tertiary }]}
              >
                You can change location permissions at any time in your device
                settings.
              </Text>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.denyButton,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.08)'
                      : tokens.surface.secondary,
                    borderColor: tokens.border.default,
                  },
                ]}
                onPress={onDeny}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.denyButtonText,
                    { color: tokens.content.secondary },
                  ]}
                >
                  No Thanks
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.agreeButton,
                  { backgroundColor: tokens.brand.primary },
                ]}
                onPress={onAgree}
                activeOpacity={0.8}
              >
                <Text style={styles.agreeButtonText}>Agree & Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    maxWidth: 420,
    maxHeight: '85%',
  },
  dialogCard: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },
  scrollContent: {
    maxHeight: 280,
    marginBottom: 20,
  },
  scrollInner: {
    paddingVertical: 4,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  highlightText: {
    fontWeight: '700',
  },
  boldText: {
    fontWeight: '700',
  },
  bulletList: {
    marginBottom: 14,
  },
  bulletPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    fontSize: 16,
    marginRight: 8,
    marginTop: -2,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  denyButton: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  denyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  agreeButton: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  agreeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
