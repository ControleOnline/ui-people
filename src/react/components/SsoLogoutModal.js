/*
 * "Sair" of the single login (app-community#2331, prototype "Celular · Sair"): in an SSO session the person
 * chooses between leaving only this app (the other apps stay connected) and leaving every app (central
 * logout). Legacy sessions keep the direct logout. Texts are translation keys of the `people` store.
 */
import React, {useCallback, useMemo, useState} from 'react';
import {Modal, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useStore} from '@store';
import {isSsoSession, readSession} from '@controleonline/ui-common/src/utils/ssoSession';

const tt = (type, key) => global.t?.t?.('people', type, key) || key;

export const SSO_LOGOUT_SCOPES = Object.freeze({local: 'local', all: 'all'});

// request(): SSO session -> opens the choice; legacy session -> calls onLegacyLogout right away.
// choose(scope): central/local logout through the auth store, then onSignedOut (navigation to the login).
export const useSsoLogoutChoice = ({onLegacyLogout, onSignedOut}) => {
  const authStore = useStore('auth');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  const request = useCallback(() => {
    if (isSsoSession(readSession())) setVisible(true);
    else onLegacyLogout?.();
  }, [onLegacyLogout]);

  const choose = useCallback(
    async scope => {
      setBusy(true);
      try {
        await authStore.actions.ssoLogOut({scope});
      } finally {
        setBusy(false);
        setVisible(false);
        onSignedOut?.(scope);
      }
    },
    [authStore.actions, onSignedOut],
  );

  return {visible, busy, request, choose, close: () => setVisible(false)};
};

const SsoLogoutModal = ({choice}) => {
  const themeStore = useStore('theme');
  const colors = themeStore?.getters?.colors || {};
  const styles = useMemo(() => createStyles(colors), [colors]);
  if (!choice?.visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={choice.close}>
      <View style={styles.overlay} testID="sso-logout-modal">
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text style={styles.title}>{tt('label', 'Sair')}</Text>
          <Text style={styles.text}>{tt('message', 'Você quer sair só deste app ou de todos os apps?')}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={choice.busy}
            style={styles.primary}
            testID="sso-logout-local"
            onPress={() => choice.choose(SSO_LOGOUT_SCOPES.local)}>
            <Text style={styles.primaryText}>{tt('label', 'Sair só deste app')}</Text>
            <Text style={styles.primaryHint}>{tt('message', 'Os outros apps continuam conectados.')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={choice.busy}
            style={styles.secondary}
            testID="sso-logout-all"
            onPress={() => choice.choose(SSO_LOGOUT_SCOPES.all)}>
            <Text style={styles.secondaryText}>{tt('label', 'Sair de todos os apps')}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={choice.busy} style={styles.cancel} onPress={choice.close}>
            <Text style={styles.cancelText}>{tt('label', 'Cancelar')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = colors =>
  StyleSheet.create({
    overlay: {flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.modalOverlay},
    sheet: {
      width: '100%',
      maxWidth: 480,
      padding: 24,
      gap: 12,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      backgroundColor: colors.modalBackground || colors.cardBg,
      borderColor: colors.modalBorder || colors.cardBorder,
      borderWidth: 1,
    },
    title: {fontSize: 18, fontWeight: '700', color: colors.modalHeaderText || colors.textPrimary},
    text: {fontSize: 14, color: colors.textSecondary},
    primary: {paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, backgroundColor: colors.buttonBackground},
    primaryText: {fontSize: 15, fontWeight: '600', color: colors.buttonText},
    primaryHint: {fontSize: 12, marginTop: 2, color: colors.buttonText},
    secondary: {paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.buttonBackground},
    secondaryText: {fontSize: 15, fontWeight: '600', color: colors.buttonBackground},
    cancel: {paddingVertical: 10, alignItems: 'center'},
    cancelText: {fontSize: 14, color: colors.linkText || colors.textSecondary},
  });

export default SsoLogoutModal;
