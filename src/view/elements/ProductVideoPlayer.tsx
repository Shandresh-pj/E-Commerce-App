import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { SvkLoader } from '../../design-system/components/SvkLoader';
import { useTheme } from '../../shared/context/ThemeContext';

let NativeVideoComponent: any = null;
try {
  const mod = require('react-native-video');
  NativeVideoComponent = mod?.default ?? mod;
} catch {
  NativeVideoComponent = null;
}

interface ProductVideoPlayerProps {
  uri: string;
  posterUri?: string;
  width: number;
  height: number;
  isActive?: boolean;
  borderRadius?: number;
  onOpenFullscreen?: () => void;
}

const formatTime = (sec: number): string => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

/**
 * Interactive product video player backed by `react-native-video`, with play/pause,
 * mute/unmute, buffering state, progress bar, and graceful offline fallback.
 */
export const ProductVideoPlayer: React.FC<ProductVideoPlayerProps> = ({
  uri,
  posterUri,
  width,
  height,
  isActive = true,
  borderRadius = 18,
  onOpenFullscreen,
}) => {
  const { tokens } = useTheme();
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!isActive && !paused) {
      setPaused(true);
    }
  }, [isActive, paused]);

  useEffect(() => {
    setHasError(false);
    setPaused(true);
    setCurrentTime(0);
    setDuration(0);
  }, [uri]);

  const progressRatio =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius,
          borderColor: 'rgba(245, 196, 81, 0.35)',
        },
      ]}
      accessibilityLabel="Product Video Player"
    >
      {NativeVideoComponent && !hasError ? (
        <NativeVideoComponent
          key={`${uri}-${retryKey}`}
          source={{ uri }}
          poster={posterUri}
          posterResizeMode="cover"
          resizeMode="contain"
          paused={paused || !isActive}
          muted={muted}
          repeat
          playInBackground={false}
          playWhenInactive={false}
          style={StyleSheet.absoluteFill}
          onLoadStart={() => setBuffering(true)}
          onLoad={(meta: any) => {
            setBuffering(false);
            if (typeof meta?.duration === 'number' && meta.duration > 0) {
              setDuration(meta.duration);
            }
          }}
          onBuffer={(ev: any) => {
            if (typeof ev?.isBuffering === 'boolean') {
              setBuffering(ev.isBuffering);
            }
          }}
          onProgress={(prog: any) => {
            if (typeof prog?.currentTime === 'number') {
              setCurrentTime(prog.currentTime);
            }
          }}
          onError={() => {
            setBuffering(false);
            setHasError(true);
          }}
        />
      ) : (
        <View style={styles.fallbackStage}>
          {posterUri ? (
            <Image
              source={{ uri: posterUri }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : null}
          <LinearGradient
            colors={['rgba(4, 8, 20, 0.55)', 'rgba(4, 8, 20, 0.88)']}
            style={StyleSheet.absoluteFill}
          />
          {hasError ? (
            <View style={styles.errorContent}>
              <SvkIcon name="alertCircle" size={26} color={tokens.brand.gold} />
              <Text style={styles.errorTitle}>Video Unavailable</Text>
              <TouchableOpacity
                onPress={() => {
                  setHasError(false);
                  setRetryKey(k => k + 1);
                }}
                style={styles.retryBtn}
                accessibilityRole="button"
                accessibilityLabel="Retry video playback"
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      )}

      {/* Subtle cinema gradient framing */}
      <LinearGradient
        colors={['rgba(4, 8, 20, 0.45)', 'transparent', 'rgba(4, 8, 20, 0.72)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top Overlay Badges & Controls */}
      <View style={styles.topRow}>
        <View style={styles.videoBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.videoBadgeText}>PRODUCT VIDEO</Text>
        </View>

        <View style={styles.topRightBtns}>
          <TouchableOpacity
            onPress={() => setMuted(m => !m)}
            style={styles.hudBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Unmute video' : 'Mute video'}
          >
            <SvkIcon
              name={muted ? 'volumeMute' : 'volume'}
              size={15}
              color="#FFFFFF"
            />
          </TouchableOpacity>
          {onOpenFullscreen ? (
            <TouchableOpacity
              onPress={onOpenFullscreen}
              style={styles.hudBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fullscreen video"
            >
              <SvkIcon name="maximize" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Center Tap Target / Play Button */}
      {!hasError ? (
        <Pressable
          onPress={() => setPaused(p => !p)}
          style={styles.centerTapArea}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Play product video' : 'Pause product video'}
        >
          {buffering && !paused ? (
            <View style={styles.centerOrb}>
              <SvkLoader variant="inline" size="sm" color="#F6C453" />
            </View>
          ) : paused ? (
            <LinearGradient
              colors={['rgba(246, 196, 83, 0.96)', '#D97706']}
              style={styles.playOrb}
            >
              <SvkIcon name="play" size={22} color="#050816" />
            </LinearGradient>
          ) : null}
        </Pressable>
      ) : null}

      {/* Bottom Controls Scrim */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          onPress={() => setPaused(p => !p)}
          style={styles.miniControlBtn}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Resume video' : 'Pause video'}
        >
          <SvkIcon name={paused ? 'play' : 'pause'} size={13} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(progressRatio * 100)}%` },
            ]}
          />
        </View>

        <Text style={styles.timeText}>
          {formatTime(currentTime)}
          {duration > 0 ? ` / ${formatTime(duration)}` : ''}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#050816',
    borderWidth: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackStage: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContent: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(246, 196, 83, 0.92)',
  },
  retryText: {
    color: '#050816',
    fontSize: 11.5,
    fontWeight: '800',
  },
  topRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(246, 196, 83, 0.35)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  videoBadgeText: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  topRightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTapArea: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  centerOrb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(5, 8, 22, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOrb: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F6C453',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 5,
  },
  miniControlBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#F6C453',
  },
  timeText: {
    color: '#E2E8F0',
    fontSize: 10,
    fontWeight: '700',
    minWidth: 36,
    textAlign: 'right',
  },
});

export default ProductVideoPlayer;
