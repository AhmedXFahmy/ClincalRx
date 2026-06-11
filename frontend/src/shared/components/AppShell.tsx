import { Link, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';

type AppShellProps = {
  children: ReactNode;
  onLogoPress?: () => void;
};

type NavItemProps = {
  href: string;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  isActive: boolean;
  onNavigate: () => void;
};

function NavItem({ href, icon, label, isActive, onNavigate }: NavItemProps) {
  const hoverAnim = useRef(new Animated.Value(0)).current;

  return (
    <Link href={href as any} asChild>
      <Pressable
        onHoverIn={() => Animated.timing(hoverAnim, { toValue: 1, duration: 140, useNativeDriver: true }).start()}
        onHoverOut={() => Animated.timing(hoverAnim, { toValue: 0, duration: 160, useNativeDriver: true }).start()}
        onPress={onNavigate}
        style={({ pressed }) => [
          styles.navPressable,
          pressed && styles.navPressed,
        ]}
      >
        <View style={[styles.navIconBubble, isActive && styles.navIconBubbleActive]}>
          <Feather 
            name={icon} 
            color={isActive ? Theme.colors.forest : Theme.colors.text.muted} 
            size={22} 
          />
        </View>
        <Text style={[styles.navLabel, isActive && styles.navLabelActive]} numberOfLines={2}>{label}</Text>
      </Pressable>
    </Link>
  );
}

export function AppShell({ children, onLogoPress }: AppShellProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 768;
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isCompact);
  
  const pathname = usePathname();

  useEffect(() => {
    setIsSidebarOpen(!isCompact);
  }, [isCompact]);

  function handleNavigate() {
    if (isCompact) {
      setIsSidebarOpen(false);
    }
  }

  return (
    <View style={styles.root}>
      {isCompact && isSidebarOpen ? (
        <Pressable
          accessibilityLabel="Close sidebar overlay"
          onPress={() => setIsSidebarOpen(false)}
          style={styles.backdrop}
        />
      ) : null}

      <View style={[styles.sidebar, !isSidebarOpen && styles.sidebarClosed]}>
        <ScrollView contentContainerStyle={styles.sidebarScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sidebarTopSpacer} />

          <View style={styles.sidebarList}>
            <NavItem href="/" icon="power" label="Evaluate" isActive={pathname === '/'} onNavigate={handleNavigate} />
            <NavItem href="/drugs" icon="package" label="Drugs" isActive={pathname === '/drugs'} onNavigate={handleNavigate} />
            <NavItem href="/protocols" icon="file-text" label={'Protocols &\nGuidelines'} isActive={pathname === '/protocols'} onNavigate={handleNavigate} />
            <NavItem href="/references" icon="book-open" label="References" isActive={pathname === '/references'} onNavigate={handleNavigate} />
            <NavItem href="/testing" icon="shield" label="Validation" isActive={pathname === '/testing'} onNavigate={handleNavigate} />
          </View>
        </ScrollView>
        
        {/* Bottom items */}
        <View style={styles.sidebarBottom}>
            <NavItem href="/profile" icon="user" label="Profile" isActive={pathname === '/profile'} onNavigate={handleNavigate} />
            <NavItem href="/help" icon="help-circle" label="Help" isActive={pathname === '/help'} onNavigate={handleNavigate} />
        </View>
      </View>

      <View style={styles.mainWrapper}>
        <ScrollView
          contentContainerStyle={[styles.content, isCompact && styles.compactContent]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
      
      {/* Mobile menu toggle if needed */}
      {isCompact && !isSidebarOpen && (
         <Pressable 
            style={styles.mobileMenuToggle}
            onPress={() => setIsSidebarOpen(true)}
         >
            <Feather name="menu" size={24} color={Theme.colors.text.main} />
         </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: Theme.colors.background,
    flex: 1,
    flexDirection: 'row',
    height: '100vh' as any,
    minHeight: '100%',
  },
  backdrop: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 20,
  },
  sidebar: {
    backgroundColor: Theme.colors.surface,
    borderRightColor: Theme.colors.border,
    borderRightWidth: 1,
    height: '100%',
    width: 88,
    zIndex: 30,
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  sidebarClosed: {
    display: 'none',
  },
  sidebarScroll: {
    alignItems: 'center',
    paddingBottom: 20,
    width: '100%',
  },
  sidebarTopSpacer: {
    height: 24,
  },
  sidebarList: {
    alignItems: 'center',
    gap: 4,
    width: '100%',
  },
  sidebarBottom: {
    alignItems: 'center',
    borderTopColor: Theme.colors.borderLight,
    borderTopWidth: 1,
    gap: 4,
    paddingBottom: 16,
    paddingTop: 8,
    width: '100%',
  },
  navPressable: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 68,
    width: 76,
  },
  navPressed: {
    opacity: 0.7,
  },
  navIconBubble: {
    alignItems: 'center',
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    marginBottom: 4,
    width: 36,
  },
  navIconBubbleActive: {
    backgroundColor: Theme.colors.forestSoft,
  },
  navLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 13,
    minHeight: 26,
    textAlign: 'center',
  },
  navLabelActive: {
    color: Theme.colors.forest,
    fontWeight: '700',
  },
  mainWrapper: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    boxSizing: 'border-box' as any,
    flexGrow: 1,
  },
  compactContent: {
    paddingTop: 60,
  },
  mobileMenuToggle: {
     position: 'absolute',
     top: 16,
     left: 16,
     zIndex: 10,
     width: 44,
     height: 44,
     backgroundColor: Theme.colors.surface,
     borderRadius: 22,
     alignItems: 'center',
     justifyContent: 'center',
     ...Theme.shadows.soft,
  },
});
