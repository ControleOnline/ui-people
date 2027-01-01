/**
 * Profile notification actions contract (ui-common#243, ui-people#51, #57):
 * the profile renders ProfileNotificationActions (a single "Notificações"
 * entry) with the profile button styles, before the logout button, and no
 * longer its own "Configurar notificações de pedidos" button.
 */
const fs = require('fs');
const path = require('path');

const profile = fs.readFileSync(
  path.join(__dirname, '../../../react/pages/Profile.js'),
  'utf8',
);

describe('Profile notification actions (ui-common#243)', () => {
  it('imports ProfileNotificationActions from ui-common', () => {
    expect(profile).toContain(
      "import ProfileNotificationActions from '@controleonline/ui-common/src/react/components/ProfileNotificationActions';",
    );
  });

  it('renders it with navigation and profile button styles before logout', () => {
    const renderIndex = profile.indexOf('<ProfileNotificationActions');
    const logoutIndex = profile.indexOf('onPress={logoutChoice.request}');
    expect(renderIndex).toBeGreaterThan(-1);
    expect(logoutIndex).toBeGreaterThan(renderIndex);
    const render = profile.slice(renderIndex, logoutIndex);
    expect(render).toContain('navigation={navigation}');
    expect(render).toContain('buttonStyle={styles.profileActionButton}');
    expect(render).toContain('buttonTextStyle={styles.profileActionButtonText}');
    expect(render).toContain('iconColor={palette.buttonText}');
  });

  it('has no separate order notifications button (ui-people#57)', () => {
    expect(profile).not.toContain('Configurar notificações de pedidos');
    expect(profile).not.toContain("navigate('ManagerOrderNotificationsPage')");
  });
});
