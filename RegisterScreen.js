import { useState } from 'react';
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
  paper: '#F6F8F5',
  white: '#FFFFFF',
  line: '#E6EBE6',
  orange: '#F0A44B',
  red: '#C95243',
};

export default function RegisterScreen({ onRegister, onLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim() || !phone.trim() || !normalizedEmail || !password || !confirmPassword) {
      setError('Please complete every field to create your account.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onRegister({
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        password,
      });
    } catch (registerError) {
      setError(registerError.message || 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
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
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to sign in" onPress={onLogin} style={styles.backButton}>
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <View style={styles.brand}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>R</Text></View>
            <Text style={styles.brandName}>RIGI<Text style={styles.brandAccent}>FIXAPP</Text></Text>
          </View>
          <View style={styles.spacer} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>GET STARTED WITH RIGIFIX</Text>
          <Text style={styles.title}>Create your{'\n'}account.</Text>
          <Text style={styles.subtitle}>One place to request repairs and keep up with every update.</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>FULL NAME</Text>
          <TextInput
            accessibilityLabel="Full name"
            autoComplete="name"
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor="#9AA59F"
            returnKeyType="next"
            style={styles.input}
            value={name}
          />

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

          <Text style={styles.label}>PHONE NUMBER</Text>
          <TextInput
            accessibilityLabel="Phone number"
            autoComplete="tel"
            keyboardType="phone-pad"
            onChangeText={setPhone}
            placeholder="Best number to reach you"
            placeholderTextColor="#9AA59F"
            returnKeyType="next"
            style={styles.input}
            value={phone}
          />

          <Text style={styles.label}>PASSWORD</Text>
          <View style={styles.passwordField}>
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoComplete="new-password"
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor="#9AA59F"
              returnKeyType="next"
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

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <View style={styles.passwordField}>
            <TextInput
              accessibilityLabel="Confirm password"
              autoCapitalize="none"
              onChangeText={setConfirmPassword}
              onSubmitEditing={submit}
              placeholder="Enter your password again"
              placeholderTextColor="#9AA59F"
              returnKeyType="done"
              secureTextEntry={!showConfirmPassword}
              style={styles.passwordInput}
              value={confirmPassword}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
              hitSlop={8}
              onPress={() => setShowConfirmPassword((visible) => !visible)}
              style={styles.passwordToggle}
            >
              <Text style={styles.passwordToggleText}>{showConfirmPassword ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>

          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}

          <Pressable accessibilityRole="button" disabled={loading} onPress={submit} style={[styles.primaryButton, loading && styles.disabledButton]}>
            <Text style={styles.primaryButtonText}>
              {loading ? 'Creating account…' : 'Create account  →'}
            </Text>
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Already have an account?</Text>
            <Pressable accessibilityRole="button" onPress={onLogin} hitSlop={8}>
              <Text style={styles.linkText}>Sign in</Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.footnote}>By creating an account, you can keep your repair requests together in one place.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 13, paddingBottom: 26 },
  topRow: { height: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { color: COLORS.ink, fontSize: 28, lineHeight: 30, marginTop: -4 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 29, height: 29, borderRadius: 10, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: COLORS.white, fontSize: 17, fontWeight: '900' },
  brandName: { color: COLORS.ink, fontSize: 13, fontWeight: '900', letterSpacing: 0.8 },
  brandAccent: { color: COLORS.green },
  spacer: { width: 35 },
  hero: { marginTop: 27, marginBottom: 20 },
  eyebrow: { color: COLORS.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: COLORS.ink, fontSize: 34, lineHeight: 37, fontWeight: '800', letterSpacing: -0.8, marginTop: 8 },
  subtitle: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  form: { padding: 16, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  label: { color: COLORS.ink, fontSize: 9, fontWeight: '900', letterSpacing: 0.9, marginBottom: 7, marginTop: 3 },
  input: { height: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', color: COLORS.ink, fontSize: 12, marginBottom: 12 },
  passwordField: { height: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  passwordInput: { flex: 1, height: '100%', padding: 0, color: COLORS.ink, fontSize: 12 },
  passwordToggle: { minHeight: 38, justifyContent: 'center', paddingLeft: 12 },
  passwordToggleText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  error: { color: COLORS.red, fontSize: 11, lineHeight: 16, marginTop: -2, marginBottom: 11 },
  success: { color: COLORS.green, fontSize: 11, lineHeight: 16, marginTop: -2, marginBottom: 11 },
  primaryButton: { minHeight: 47, borderRadius: 13, backgroundColor: COLORS.orange, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#263328', fontSize: 12, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 15 },
  switchText: { color: COLORS.muted, fontSize: 11 },
  linkText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  footnote: { color: COLORS.muted, fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 16 },
});
