import { React, ReactNative } from "@vendetta/metro/common";
import { semanticColors } from "@vendetta/ui";
import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import { showToast } from "@vendetta/ui/toasts";
import { findByStoreName } from "@vendetta/metro";
import { addCurrentAccount, switchAccount } from "./AccountActions.js";

const UserStore = findByStoreName("UserStore");
const colors = {
  ground: semanticColors.BACKGROUND_PRIMARY ?? "#313338",
  surface: semanticColors.BACKGROUND_SECONDARY ?? "#2b2d31",
  raised: semanticColors.BACKGROUND_TERTIARY ?? "#1f2124",
  text: semanticColors.HEADER_PRIMARY ?? "#f2f3f5",
  muted: semanticColors.HEADER_SECONDARY ?? "#b5bac1",
  accent: semanticColors.BRAND_500 ?? "#5865f2",
  danger: semanticColors.TEXT_DANGER ?? "#f23f43",
  rule: semanticColors.BACKGROUND_MODIFIER_ACCENT ?? "#3f4147",
};

if (!storage.accounts) storage.accounts = {};
if (!storage.accountOrder) storage.accountOrder = [];
if (!storage.settings) storage.settings = {};
Object.assign(storage.settings, {
  enableCLI: storage.settings.enableCLI ?? storage.settings.showAccountNames !== false,
  confirmBeforeDelete: storage.settings.confirmBeforeDelete ?? true,
  addToSidebar: storage.settings.addToSidebar ?? true,
  enableNativeSwitcher: storage.settings.enableNativeSwitcher ?? true,
});
delete storage.settings.enableUnsafeFeatures;
delete storage.settings.exportPasswordHash;
delete storage.settings.showAccountNames;

const textStyle = (size = 15, color = colors.text, weight = "400") => ({
  color,
  fontSize: size,
  fontWeight: weight,
});

function SettingRow({ label, description, value, onChange }) {
  return React.createElement(ReactNative.View, {
    style: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: 64,
      paddingHorizontal: 14,
      paddingVertical: 10,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.rule,
    },
  }, [
    React.createElement(ReactNative.View, { key: "copy", style: { flex: 1, paddingRight: 12 } }, [
      React.createElement(ReactNative.Text, { key: "label", style: textStyle(15, colors.text, "500") }, label),
      React.createElement(ReactNative.Text, { key: "description", style: { ...textStyle(13, colors.muted), marginTop: 4 } }, description),
    ]),
    React.createElement(ReactNative.Switch, {
      key: "toggle",
      value,
      onValueChange: onChange,
      accessibilityLabel: label,
    }),
  ]);
}

function AccountRow({ account, current, switching, onSwitch, onRemove }) {
  const avatar = account.avatar
    ? `https://cdn.discordapp.com/avatars/${account.id}/${account.avatar}.png?size=80`
    : `https://cdn.discordapp.com/embed/avatars/${Number(account.discriminator || 0) % 6}.png`;
  const label = account.displayName || account.globalName || account.username || "Discord account";

  return React.createElement(ReactNative.View, {
    key: account.id,
    style: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 76,
      marginBottom: 8,
      paddingLeft: 12,
      paddingRight: 8,
      borderRadius: 8,
      backgroundColor: current ? colors.raised : colors.surface,
    },
  }, [
    React.createElement(ReactNative.TouchableOpacity, {
      key: "select",
      onPress: onSwitch,
      disabled: current || switching || !account.token,
      accessibilityRole: "button",
      accessibilityLabel: current ? `${label}, current account` : `Switch to ${label}`,
      accessibilityState: { selected: current, disabled: current || switching || !account.token },
      activeOpacity: 0.72,
      style: { flex: 1, minHeight: 68, flexDirection: "row", alignItems: "center" },
    }, [
      React.createElement(ReactNative.Image, {
        key: "avatar",
        source: { uri: avatar },
        style: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.raised },
      }),
      React.createElement(ReactNative.View, { key: "details", style: { flex: 1, marginLeft: 12, marginRight: 8 } }, [
        React.createElement(ReactNative.Text, {
          key: "name",
          numberOfLines: 1,
          style: textStyle(16, colors.text, current ? "600" : "500"),
        }, label),
        React.createElement(ReactNative.Text, {
          key: "status",
          numberOfLines: 1,
          style: { ...textStyle(13, current ? colors.accent : colors.muted), marginTop: 3 },
        }, current ? "Current account" : switching ? "Switching…" : !account.token ? "Sign in again through Discord" : account.username || "Tap to switch"),
      ]),
      current
        ? React.createElement(ReactNative.Text, {
            key: "current",
            accessibilityLabel: "Current account",
            style: { ...textStyle(13, colors.accent, "600"), marginRight: 8 },
          }, "Current")
        : React.createElement(ReactNative.Text, {
            key: "switch",
            style: { ...textStyle(20, colors.muted), marginRight: 10 },
          }, account.token ? "›" : "!"),
    ]),
    React.createElement(ReactNative.TouchableOpacity, {
      key: "remove",
      onPress: onRemove,
      accessibilityRole: "button",
      accessibilityLabel: `Manage ${label}`,
      hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
      style: { minWidth: 44, minHeight: 48, alignItems: "center", justifyContent: "center" },
    }, React.createElement(ReactNative.Text, { style: textStyle(20, colors.muted) }, "•••")),
  ]);
}

export default function AccountsManager() {
  useProxy(storage);
  const [showSettings, setShowSettings] = React.useState(false);
  const [switchingTo, setSwitchingTo] = React.useState(null);
  const currentUser = UserStore?.getCurrentUser?.();
  const currentUserId = currentUser?.id;
  const accounts = storage.accountOrder
    .filter((id) => storage.accounts[id])
    .map((id) => ({ ...storage.accounts[id], id: storage.accounts[id].id || id }));

  const saveCurrentAccount = () => {
    const result = addCurrentAccount(storage);
    if (result.error) {
      showToast(result.error, 1);
      return;
    }
    showToast(result.exists ? "This account is already saved" : `Saved ${result.account.username}`, 0);
  };

  const promptToAddAccount = () => ReactNative.Alert.alert(
    "Add account",
    "Sign in to the other account using Discord's own account menu. Complete any two-factor check in Discord, then return here and save the current account.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Save current account", onPress: saveCurrentAccount },
    ],
  );

  const removeAccount = (account) => {
    const remove = () => {
      delete storage.accounts[account.id];
      storage.accountOrder = storage.accountOrder.filter((id) => id !== account.id);
      showToast("Account removed from switcher", 0);
    };
    if (!storage.settings.confirmBeforeDelete) return remove();
    return ReactNative.Alert.alert(
      "Remove saved account?",
      `${account.displayName || account.username} will be removed from this switcher. Discord will keep its sign-in session.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: remove },
      ],
    );
  };

  const switchTo = async (account) => {
    if (switchingTo || account.id === currentUserId) return;
    setSwitchingTo(account.id);
    try {
      await switchAccount(account);
      showToast(`Switched to ${account.displayName || account.username}`, 0);
    } catch {
      showToast("Could not switch account. Sign in to it again through Discord.", 1);
    } finally {
      setSwitchingTo(null);
    }
  };

  if (showSettings) {
    return React.createElement(ReactNative.View, {
      style: { flex: 1, backgroundColor: colors.ground, paddingHorizontal: 16, paddingTop: 12 },
    }, [
      React.createElement(ReactNative.View, {
        key: "header",
        style: { flexDirection: "row", alignItems: "center", minHeight: 52, marginBottom: 16 },
      }, [
        React.createElement(ReactNative.TouchableOpacity, {
          key: "back",
          onPress: () => setShowSettings(false),
          accessibilityRole: "button",
          accessibilityLabel: "Back to accounts",
          style: { minWidth: 44, minHeight: 44, justifyContent: "center" },
        }, React.createElement(ReactNative.Text, { style: textStyle(26) }, "‹")),
        React.createElement(ReactNative.Text, { key: "title", style: textStyle(22, colors.text, "600") }, "Settings"),
      ]),
      React.createElement(SettingRow, {
        key: "native",
        label: "Discord account switcher",
        description: "Enable Discord's built-in mobile account menu. Restart Discord to apply.",
        value: storage.settings.enableNativeSwitcher,
        onChange: (value) => {
          storage.settings.enableNativeSwitcher = value;
          showToast("Restart Discord to apply this setting", 0);
        },
      }),
      React.createElement(SettingRow, {
        key: "confirm",
        label: "Confirm account removal",
        description: "Ask before removing a saved account from this list.",
        value: storage.settings.confirmBeforeDelete,
        onChange: (value) => { storage.settings.confirmBeforeDelete = value; },
      }),
      React.createElement(SettingRow, {
        key: "sidebar",
        label: "Show in Discord settings",
        description: "Keep Account Switcher in the settings list.",
        value: storage.settings.addToSidebar,
        onChange: (value) => { storage.settings.addToSidebar = value; },
      }),
    ]);
  }

  return React.createElement(ReactNative.View, {
    style: { flex: 1, backgroundColor: colors.ground, paddingHorizontal: 16, paddingTop: 12 },
  }, [
    React.createElement(ReactNative.View, {
      key: "header",
      style: { flexDirection: "row", alignItems: "center", minHeight: 52, marginBottom: 10 },
    }, [
      React.createElement(ReactNative.View, { key: "titles", style: { flex: 1 } }, [
        React.createElement(ReactNative.Text, { key: "title", style: textStyle(22, colors.text, "600") }, "Accounts"),
        React.createElement(ReactNative.Text, { key: "current", style: { ...textStyle(13, colors.muted), marginTop: 3 } },
          currentUser?.username ? `Current: ${currentUser.username}` : "No active Discord account"),
      ]),
      React.createElement(ReactNative.TouchableOpacity, {
        key: "settings",
        onPress: () => setShowSettings(true),
        accessibilityRole: "button",
        accessibilityLabel: "Account switcher settings",
        style: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
      }, React.createElement(ReactNative.Text, { style: textStyle(14, colors.muted, "500") }, "Settings")),
    ]),
    React.createElement(ReactNative.ScrollView, {
      key: "list",
      style: { flex: 1 },
      contentContainerStyle: { paddingTop: 6, paddingBottom: 96 },
      keyboardShouldPersistTaps: "handled",
    }, accounts.length
      ? accounts.map((account) => React.createElement(AccountRow, {
          key: account.id,
          account,
          current: account.id === currentUserId,
          switching: switchingTo === account.id,
          onSwitch: () => switchTo(account),
          onRemove: () => removeAccount(account),
        }))
      : React.createElement(ReactNative.View, {
          style: { minHeight: 120, justifyContent: "center", paddingHorizontal: 8 },
        }, [
          React.createElement(ReactNative.Text, { key: "empty", style: textStyle(16, colors.text, "500") }, "No saved accounts"),
          React.createElement(ReactNative.Text, {
            key: "hint",
            style: { ...textStyle(14, colors.muted), marginTop: 8, lineHeight: 20 },
          }, "Sign into another account with Discord, then return here and add the current account."),
        ])),
    React.createElement(ReactNative.View, {
      key: "footer",
      style: {
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 16,
        paddingTop: 10,
        backgroundColor: colors.ground,
      },
    }, React.createElement(ReactNative.TouchableOpacity, {
      onPress: promptToAddAccount,
      accessibilityRole: "button",
      accessibilityLabel: "Add account",
      activeOpacity: 0.78,
      style: {
        minHeight: 48,
        borderRadius: 6,
        backgroundColor: colors.text,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
      },
    }, [
      React.createElement(ReactNative.Text, { key: "plus", style: textStyle(20, colors.ground, "500") }, "+"),
      React.createElement(ReactNative.Text, { key: "label", style: { ...textStyle(16, colors.ground, "600"), marginLeft: 8 } }, "Add account"),
    ])),
  ]);
}
