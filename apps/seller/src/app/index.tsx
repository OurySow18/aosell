import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CatalogueScreen,
  CreateShopScreen,
  LiveOrdersScreen,
  SalesScreen,
  SellerNav,
  SellerUiProvider,
  ShopSetupScreen,
  fonts,
  useIsWide,
  type SellerSection,
} from '@aosell/seller';
import { SellerWorkspaceRepository, isSellerPublic, type AppUser } from '@aosell/core';

import { LanguageSwitcher } from '@/components/language-switcher';
import { SellerAppWorkspace } from '@/components/seller-app-workspace';
import { AppleIcon, GoogleIcon } from '@/components/social-icons';
import { useAppTheme, type AppTheme } from '@/hooks/use-theme';
import { useLocale } from '@/lib/i18n';
import { AppleSignInCanceledError, GoogleSignInCanceledError, useSellerAuth } from '@/providers/seller-auth';

const SECTIONS: readonly SellerSection[] = ['orders', 'catalogue', 'sales', 'shop'];
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export default function SellerHome() {
  const theme = useAppTheme();
  const { isLoading, currentUser, sellerProfile, sellerLoaded } = useSellerAuth();
  const params = useLocalSearchParams<{ section?: string }>();
  const [creatingShop, setCreatingShop] = useState(false);

  if (isLoading || (currentUser && !sellerLoaded)) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </SafeAreaView>
    );
  }
  if (!currentUser) return <SignIn theme={theme} />;
  if (!sellerProfile || creatingShop) {
    return <CreateShop theme={theme} user={currentUser} onSubmitting={setCreatingShop} onFinish={() => setCreatingShop(false)} />;
  }

  const requested = SECTIONS.find((section) => section === params.section);
  const active: SellerSection = requested ?? (isSellerPublic(sellerProfile) ? 'orders' : 'shop');

  return (
    <SellerAppWorkspace user={currentUser} seller={sellerProfile}>
      <SellerNav active={active} onSelect={(section) => router.setParams({ section })} footer={<AccountFooter />}>
        {active === 'orders' ? <LiveOrdersScreen /> : null}
        {active === 'catalogue' ? <CatalogueScreen /> : null}
        {active === 'sales' ? <SalesScreen /> : null}
        {active === 'shop' ? (
          <View style={{ flex: 1 }}>
            <ShopSetupScreen />
            <NarrowAccountBar theme={theme} />
          </View>
        ) : null}
      </SellerNav>
    </SellerAppWorkspace>
  );
}

/** Language and sign-out under the sidebar (tablet / desktop). */
function AccountFooter() {
  const { t } = useLocale();
  const { signOut } = useSellerAuth();
  const theme = useAppTheme();
  return (
    <View style={styles.footer}>
      <LanguageSwitcher theme={theme} onDark />
      <Pressable accessibilityRole="button" onPress={() => void signOut()} style={styles.footerButton}>
        <Text style={styles.footerText}>{t('account.signOut')}</Text>
      </Pressable>
    </View>
  );
}

/** Phones have no sidebar: language and sign-out sit at the bottom of the shop tab. */
function NarrowAccountBar({ theme }: { theme: AppTheme }) {
  const { t } = useLocale();
  const { signOut } = useSellerAuth();
  if (useIsWide()) return null;
  return (
    <View style={[styles.accountBar, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
      <LanguageSwitcher theme={theme} />
      <Pressable accessibilityRole="button" onPress={() => void signOut()} style={styles.footerButton}>
        <Text style={[styles.signOut, { color: theme.colors.secondaryText }]}>{t('account.signOut')}</Text>
      </Pressable>
    </View>
  );
}

/** An account without a seller profile creates its shop here (same rules as "Become a seller" in the customer app). */
function CreateShop({ theme, user, onSubmitting, onFinish }: { theme: AppTheme; user: AppUser; onSubmitting: (busy: boolean) => void; onFinish: () => void }) {
  const { locale } = useLocale();
  const { signOut } = useSellerAuth();
  return (
    <SellerUiProvider theme={theme} locale={locale}>
      <CreateShopScreen
        email={user.email}
        languageSwitcher={(onDark) => <LanguageSwitcher theme={theme} onDark={onDark} />}
        onSignOut={() => void signOut()}
        onSubmit={async (application) => {
          // Keep this screen up when the new profile arrives, so "application sent" stays visible.
          onSubmitting(true);
          try {
            await SellerWorkspaceRepository.createSeller({ id: user.id, email: user.email }, application);
          } catch (error) {
            onSubmitting(false);
            throw error;
          }
        }}
        onFinish={onFinish}
      />
    </SellerUiProvider>
  );
}

function SignIn({ theme }: { theme: AppTheme }) {
  const { t } = useLocale();
  const { signIn, signInWithGoogle, signInWithApple, resetPassword } = useSellerAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | 'apple' | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const emailValid = EMAIL_PATTERN.test(email.trim());

  async function run(kind: 'email' | 'google' | 'apple', task: () => Promise<void>, errorKey: string) {
    setBusy(kind);
    setMessage(null);
    try {
      await task();
    } catch (error) {
      if (!(error instanceof GoogleSignInCanceledError) && !(error instanceof AppleSignInCanceledError)) {
        setMessage({ text: t(errorKey), error: true });
      }
    } finally {
      setBusy(null);
    }
  }

  async function reset() {
    if (!emailValid) return setMessage({ text: t('auth.invalidEmail'), error: true });
    try {
      await resetPassword(email);
      setMessage({ text: t('auth.resetSent'), error: false });
    } catch {
      setMessage({ text: t('auth.resetError'), error: true });
    }
  }

  const input = [styles.input, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface, color: theme.colors.text }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.signInScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.narrowBox}>
            <View style={styles.langRow}>
              <LanguageSwitcher theme={theme} />
            </View>
            <Text accessibilityRole="header" style={[styles.brand, { color: theme.colors.text }]}>
              {t('auth.title')}
            </Text>
            <Text style={[styles.body, { color: theme.colors.textMuted }]}>{t('auth.subtitle')}</Text>

            <Text style={[styles.label, { color: theme.colors.text }]}>{t('auth.emailLabel')}</Text>
            <TextInput
              accessibilityLabel={t('auth.emailLabel')}
              autoCapitalize="none"
              autoComplete="email"
              inputMode="email"
              keyboardType="email-address"
              onChangeText={setEmail}
              style={input}
              value={email}
            />
            <Text style={[styles.label, { color: theme.colors.text }]}>{t('auth.passwordLabel')}</Text>
            <View style={styles.passwordRow}>
              <TextInput
                accessibilityLabel={t('auth.passwordLabel')}
                autoComplete="current-password"
                onChangeText={setPassword}
                onSubmitEditing={() => emailValid && password && void run('email', () => signIn({ email, password }), 'auth.signInError')}
                secureTextEntry={!showPassword}
                style={[input, { flex: 1 }]}
                value={password}
              />
              <Pressable accessibilityRole="button" onPress={() => setShowPassword((value) => !value)} style={styles.show}>
                <Text style={[styles.link, { color: theme.colors.text }]}>{t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}</Text>
              </Pressable>
            </View>
            <Pressable accessibilityRole="button" onPress={() => void reset()} style={styles.forgot}>
              <Text style={[styles.link, { color: theme.colors.text }]}>{t('auth.forgotPassword')}</Text>
            </Pressable>

            {message ? <Text style={[styles.body, { color: message.error ? theme.colors.error : theme.colors.success }]}>{message.text}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !emailValid || !password }}
              disabled={!emailValid || !password || busy !== null}
              onPress={() => void run('email', () => signIn({ email, password }), 'auth.signInError')}
              style={[styles.primary, { backgroundColor: theme.colors.accent, opacity: !emailValid || !password ? 0.5 : 1 }]}>
              {busy === 'email' ? <ActivityIndicator color={theme.colors.onAccent} /> : <Text style={[styles.primaryText, { color: theme.colors.onAccent }]}>{t('auth.signIn')}</Text>}
            </Pressable>

            <Text style={[styles.or, { color: theme.colors.textMuted }]}>{t('auth.or')}</Text>

            <Pressable
              accessibilityRole="button"
              disabled={busy !== null}
              onPress={() => void run('google', signInWithGoogle, 'auth.socialError')}
              style={[styles.secondary, { borderColor: theme.colors.borderStrong, backgroundColor: theme.colors.surface }]}>
              {busy === 'google' ? <ActivityIndicator color={theme.colors.text} /> : <GoogleIcon />}
              <Text style={[styles.secondaryText, { color: theme.colors.text }]}>{t('auth.continueGoogle')}</Text>
            </Pressable>
            {Platform.OS !== 'android' ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy !== null}
                onPress={() => void run('apple', signInWithApple, 'auth.socialError')}
                style={[styles.secondary, { borderColor: '#000000', backgroundColor: '#000000' }]}>
                {busy === 'apple' ? <ActivityIndicator color="#FFFFFF" /> : <AppleIcon />}
                <Text style={[styles.secondaryText, { color: '#FFFFFF' }]}>{t('auth.continueApple')}</Text>
              </Pressable>
            ) : null}
            <Text style={[styles.body, { color: theme.colors.textMuted, textAlign: 'center' }]}>{t('auth.sameAccount')}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  narrowBox: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 10 },
  signInScroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  langRow: { alignItems: 'flex-end' },
  brand: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 36 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, marginTop: 6 },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 16 },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  show: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  forgot: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, textDecorationLine: 'underline' },
  primary: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  or: { fontFamily: fonts.medium, fontSize: 13, textAlign: 'center' },
  secondary: { minHeight: 52, borderRadius: 12, borderWidth: 1.5, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 20 },
  footer: { gap: 10, paddingHorizontal: 10 },
  footerButton: { minHeight: 44, justifyContent: 'center' },
  footerText: { fontFamily: fonts.semi, fontSize: 14, color: '#C9CEDA', textDecorationLine: 'underline' },
  accountBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, borderTopWidth: 1 },
  signOut: { fontFamily: fonts.semi, fontSize: 14, textDecorationLine: 'underline' },
});
