import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-root-toast';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import {
  FadeInSlideView,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';

const LANGUAGES = [
  { code: 'en', native: 'English', name: 'English' },
  { code: 'hi', native: 'हिन्दी', name: 'Hindi' },
  { code: 'te', native: 'తెలుగు', name: 'Telugu' },
  { code: 'ta', native: 'தமிழ்', name: 'Tamil' },
  { code: 'kn', native: 'ಕನ್ನಡ', name: 'Kannada' },
  { code: 'ml', native: 'മലയാളം', name: 'Malayalam' },
  { code: 'mr', native: 'मराठी', name: 'Marathi' },
  { code: 'bn', native: 'বাংলা', name: 'Bengali' },
];

const LanguageScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { formMaxWidth, contentPadding } = useResponsive();
  const [selected, setSelected] = useState('en');

  useEffect(() => {
    getAsyncData('app_language').then(v => {
      if (v && typeof v === 'string') setSelected(v);
    });
  }, []);

  const save = () => {
    setAsyncData('app_language', selected as any);
    const label = LANGUAGES.find(l => l.code === selected)?.name || 'English';
    Toast.show(`Language set to ${label}`, { duration: Toast.durations.SHORT });
    navigation.goBack();
  };

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Language"
        subtitle="Choose your preferred reading language"
      />

      <ScrollView
        contentContainerStyle={[
          s.scroll,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 100,
            maxWidth: formMaxWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
          CHOOSE YOUR LANGUAGE
        </Text>
        <FadeInSlideView delay={60}>
          <View
            style={[
              s.card,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          >
            {LANGUAGES.map((l, i) => {
              const active = selected === l.code;
              return (
                <TouchableOpacity
                  key={l.code}
                  style={[
                    s.row,
                    i < LANGUAGES.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: tokens.border.subtle,
                    },
                    active && { backgroundColor: tokens.brand.primarySoft },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setSelected(l.code)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.native, { color: tokens.content.primary }]}>
                      {l.native}
                    </Text>
                    <Text style={[s.name, { color: tokens.content.secondary }]}>
                      {l.name}
                    </Text>
                  </View>
                  <View
                    style={[
                      s.radio,
                      { borderColor: tokens.border.strong },
                      active && {
                        backgroundColor: tokens.brand.primary,
                        borderColor: tokens.brand.primary,
                      },
                    ]}
                  >
                    {active && <Text style={s.radioTick}>✓</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </FadeInSlideView>

        <Text style={[s.note, { color: tokens.content.tertiary }]}>
          You can change your language anytime from profile settings.
        </Text>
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
          style={{ maxWidth: formMaxWidth, width: '100%', alignSelf: 'center' }}
        >
          <ShimmerButton
            title="Save Changes"
            variant={isDark ? 'champagne' : 'sapphire'}
            onPress={save}
          />
        </View>
      </View>
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingTop: 8 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 10,
  },
  card: { borderRadius: 22, borderWidth: 1.2, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 15 },
  native: { fontSize: 16, fontWeight: '800' },
  name: { fontSize: 12.5, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioTick: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  note: { fontSize: 12, textAlign: 'center', marginTop: 16 },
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

export default LanguageScreen;
