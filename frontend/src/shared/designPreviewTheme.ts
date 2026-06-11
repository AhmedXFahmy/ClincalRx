export const DesignPreviewTheme = {
  colors: {
    charcoal: '#0E0F12',
    slate: '#202123',
    mist: '#F5F7FA',
    steel: '#9EA1AA',
    graphite: '#40434A',
    green: '#10A37F',
    greenDark: '#0B7D62',
    greenSoft: '#E8F7F2',
    azure: '#2B8FFF',
    azureSoft: '#EAF4FF',
    border: '#DDE3EA',
    borderSoft: '#EEF2F6',
  },
  gradients: {
    header: ['#0E0F12', '#10A37F'] as [string, string],
    accent: ['#10A37F', '#2B8FFF'] as [string, string],
  },
  shadows: {
    quiet: {
      shadowColor: '#0E0F12',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 1,
    },
    button: {
      shadowColor: '#10A37F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
  },
};
