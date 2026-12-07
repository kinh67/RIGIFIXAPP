import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  ink: '#12231F',
  muted: '#71817B',
  green: '#176B52',
  greenDark: '#104B3B',
  mint: '#E8F4EE',
  paper: '#F6F8F5',
  white: '#FFFFFF',
  line: '#E6EBE6',
  orange: '#F0A44B',
  red: '#C95243',
};

export default function LoginScreen({
  configurationMessage,
  initialEmail,
  initialMessage,
  onLogin,
  onRegister,
  onResetPassword,
}) {
  const [email, setEmail] = useState(initialEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(initialMessage || '');
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
  }, [initialEmail]);

  async function submit() {
    if (loading) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await onLogin(normalizedEmail, password);
    } catch (submitError) {
      setError(submitError.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter your email address above first.');
      return;
    }
    setError('');
    setMessage('');
    setResetting(true);
    try {
      await onResetPassword(normalizedEmail);
      setMessage('If an account exists for this email, a password reset link has been sent.');
    } catch (resetError) {
      setError(resetError.message || 'Unable to send a password reset email.');
    } finally {
      setResetting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.paper} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brand}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>R</Text></View>
          <Text style={styles.brandName}>RIGI<Text style={styles.brandAccent}>FIXAPP</Text></Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR REPAIR, UNDER CONTROL</Text>
          <Text style={styles.title}>Welcome{'\n'}back.</Text>
          <Text style={styles.subtitle}>Sign in to request a repair and follow its progress.</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>EMAIL ADDRESS</Text>
          <TextInput
            accessibilityLabel="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#9AA59F"
            returnKeyType="next"
            style={styles.input}
            value={email}
          />

          <Text style={styles.label}>PASSWORD</Text>
          <View style={styles.passwordField}>
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoComplete="password"
              onChangeText={setPassword}
              onSubmitEditing={submit}
              placeholder="Enter your password"
              placeholderTextColor="#9AA59F"
              returnKeyType="done"
              secureTextEntry={!showPassword}
              style={styles.passwordInput}
              value={password}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              hitSlop={8}
              onPress={() => setShowPassword((visible) => !visible)}
              style={styles.passwordToggle}
            >
              <Text style={styles.passwordToggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" disabled={resetting} onPress={resetPassword} style={styles.forgotButton}>
            <Text style={styles.linkText}>{resetting ? 'Sending reset link…' : 'Forgot password?'}</Text>
          </Pressable>

          {configurationMessage ? (
            <View style={styles.configurationNotice}>
              <Text style={styles.configurationTitle}>Connection information</Text>
              <Text style={styles.configurationText}>{configurationMessage}</Text>
            </View>
          ) : null}
          {message ? <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}
          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}

          <Pressable accessibilityRole="button" disabled={loading} onPress={submit} style={[styles.primaryButton, loading && styles.disabledButton]}>
            <Text style={styles.primaryButtonText}>{loading ? 'Signing in…' : 'Sign in  →'}</Text>
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>New to RIGIFIXAPP?</Text>
            <Pressable accessibilityRole="button" onPress={onRegister} hitSlop={8}>
              <Text style={styles.linkText}>Create an account</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.footnote}>Your trusted team for phone, computer and network repairs.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 28, justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 43 },
  brandMark: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  brandName: { color: COLORS.ink, fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  brandAccent: { color: COLORS.green },
  hero: { marginBottom: 26 },
  eyebrow: { color: COLORS.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: COLORS.ink, fontSize: 39, lineHeight: 43, fontWeight: '800', letterSpacing: -1.2, marginTop: 10 },
  subtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 10, maxWidth: 290 },
  form: { padding: 18, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  label: { color: COLORS.ink, fontSize: 9, fontWeight: '900', letterSpacing: 1, marginBottom: 8, marginTop: 5 },
  input: { height: 48, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', color: COLORS.ink, fontSize: 12, marginBottom: 16 },
  passwordField: { height: 48, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  passwordInput: { flex: 1, height: '100%', padding: 0, color: COLORS.ink, fontSize: 12 },
  passwordToggle: { minHeight: 40, justifyContent: 'center', paddingLeft: 12 },
  passwordToggleText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  forgotButton: { alignSelf: 'flex-end', marginTop: -7, marginBottom: 12 },
  configurationNotice: { borderRadius: 11, backgroundColor: COLORS.mint, padding: 11, marginBottom: 12 },
  configurationTitle: { color: COLORS.greenDark, fontSize: 11, fontWeight: '800', marginBottom: 4 },
  configurationText: { color: COLORS.muted, fontSize: 10, lineHeight: 15 },
  error: { color: COLORS.red, fontSize: 11, lineHeight: 16, marginTop: -4, marginBottom: 12 },
  success: { color: COLORS.green, fontSize: 11, lineHeight: 16, marginBottom: 12 },
  primaryButton: { minHeight: 49, borderRadius: 14, backgroundColor: COLORS.orange, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#263328', fontSize: 13, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 17 },
  switchText: { color: COLORS.muted, fontSize: 11 },
  linkText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  footnote: { color: COLORS.muted, fontSize: 10, textAlign: 'center', lineHeight: 16, marginTop: 17 },
});
