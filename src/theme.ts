import { createTheme } from '@mui/material/styles';

// アプリケーションのカスタムテーマを定義します
const theme = createTheme({
  // カラーパレットの定義
  palette: {
    primary: {
      // メインカラー（ヘッダーやボタンなどで使用）
      main: '#00529B', // 落ち着いたプロフェッショナルな青
      light: '#4c7fb9',
      dark: '#002b6c',
      contrastText: '#ffffff',
    },
    secondary: {
      // アクセントカラー
      main: '#00A9E0', // 明るい水色
      contrastText: '#ffffff',
    },
    background: {
      // 背景色
      default: '#f4f6f8', // 少しグレーがかった白で、目に優しく
      paper: '#ffffff',   // カードなどの背景色
    },
    text: {
      primary: '#344054', // 少し柔らかい黒
      secondary: '#bbbec5ff', // やや薄いグレー
    },
  },
  // タイポグラフィ（フォント）の定義
  typography: {
    fontFamily: [
      '"Noto Sans JP"',
      '"Helvetica Neue"',
      'Arial',
      '"Hiragino Kaku Gothic ProN"',
      '"Hiragino Sans"',
      'Meiryo',
      'sans-serif',
    ].join(','),
    h5: {
      fontWeight: 700,
      color: '#101828',
    },
    h6: {
      fontWeight: 700,
      color: '#101828',
    },
  },
  // 全体的な形状（角の丸み）の定義
  shape: {
    borderRadius: 8,
  },
  // コンポーネントごとのスタイル上書き
  components: {
    // AppBar (ヘッダー) のスタイル
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: '#344054',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', // より繊細な影
        },
      },
    },
    // Drawer (サイドバー) のスタイル
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: 'none', // 右の境界線を消してスッキリさせる
        },
      },
    },
    // Button のスタイル
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', // ボタンの文字を大文字にしない
          fontWeight: 700,
        },
        containedPrimary: {
          boxShadow: 'none', // メインボタンの影をなくす
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    // Paper (カードなど) のスタイル
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)', // 柔らかい影を追加
        },
      },
    },
    // ListItemButton (メニュー項目) のスタイル
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          margin: '4px 8px',
          '&:hover': {
            backgroundColor: '#eef2f6', // ホバー時の色を少し濃く
          },
          '&.Mui-selected': { // 選択されている項目のスタイル
            backgroundColor: '#dbe9f5',
            color: '#00529B',
            '& .MuiListItemIcon-root': {
              color: '#00529B',
            },
          },
        },
      },
    },
    // TextField (入力欄) のスタイル
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#00529B', // ホバー時に枠線をメインカラーに
          },
        },
      },
    },
  },
});

export default theme;
