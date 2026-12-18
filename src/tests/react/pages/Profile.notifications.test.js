/**
 * Profile notification actions contract (ui-common#243, ui-people#51):
 * the profile renders ProfileNotificationActions (Testar notificações +
 * Notificações) with the profile button styles, before the logout button.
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
    const logoutIndex = profile.indexOf('onPress={handleLogout}');
    expect(renderIndex).toBeGreaterThan(-1);
    expect(logoutIndex).toBeGreaterThan(renderIndex);
    const render = profile.slice(renderIndex, logoutIndex);
    expect(render).toContain('navigation={navigation}');
    expect(render).toContain('buttonStyle={styles.profileActionButton}');
    expect(render).toContain('buttonTextStyle={styles.profileActionButtonText}');
    expect(render).toContain('iconColor={palette.buttonText}');
  });
});
