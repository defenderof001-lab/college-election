import { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { ShieldCheck } from 'lucide-react-native';

export default function Splash() {
  const router = useRouter();
  const { loaded, setupComplete } = useApp();
  const opacity = new Animated.Value(0);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [opacity]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      if (setupComplete) {
        router.replace('/main');
      } else {
        router.replace('/setup');
      }
    }, 800);
    return () => clearTimeout(t);
  }, [loaded, setupComplete, router]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.logoCircle}>
          <ShieldCheck size={56} color={theme.primary} strokeWidth={2} />
        </View>
        <Text style={styles.title}>Secure College Election System</Text>
        <Text style={styles.subtitle}>Encrypted • Offline • Tamper-Proof</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: theme.primary,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
  },
});
