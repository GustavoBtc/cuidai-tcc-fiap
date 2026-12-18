// Mesma paleta do site (variáveis :root de codigo/styles.css).
export const colors = {
  forest: '#143b32',
  green: '#176c58',
  green2: '#258366',
  greenDark: '#0e5544',
  heroEnd: '#246e56',
  sage: '#e7f2e9',
  cream: '#f7f8f3',
  paper: '#ffffff',
  ink: '#1c3831',
  muted: '#61766d',
  line: '#d7e4da',
  inputLine: '#b9d0c1',
  amber: '#a4612d',
  danger: '#c62828',
  amberBg: '#fff1e2',
  amberText: '#79542d',
  blue: '#476a83',
  doneBg: '#edf1ef',
  doneText: '#5a6e65',
  heroText: '#d2e9da',
  eyebrow: '#b0e5c4',
  sideText: '#cfe2d5',
  focus: '#80c4a6',
  rowActive: '#f5faf6',
  dashed: '#b9d1c0',
  backdrop: 'rgba(16,42,34,0.68)',
};

export const radius = { sm: 9, md: 11, lg: 13, card: 17, hero: 22, pill: 999 };

/** Cabeçalho verde-floresta, como a barra lateral do site. */
export const headerStyle = {
  headerStyle: { backgroundColor: colors.forest },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' as const, color: '#fff' },
  headerShadowVisible: false,
  headerTransparent: false,
};

export const shadow = {
  shadowColor: '#163c2e',
  shadowOpacity: 0.08,
  shadowRadius: 17,
  shadowOffset: { width: 0, height: 10 },
  elevation: 2,
};
