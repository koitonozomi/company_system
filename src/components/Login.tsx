import React, { useState } from 'react';
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from '../firebase';
import { Container, Box, Typography, TextField, Button, Alert } from '@mui/material';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // フォームのデフォルトの動作を防ぐ
    setError('');

    // --- ▼▼▼ デバッグ用コードを追加 ▼▼▼ ---
    console.log("Login button clicked!");
    console.log("Email:", email);
    console.log("Password:", password);
    // --- ▲▲▲ ここまで追加 ▲▲▲ ---

    try {
      // --- ▼▼▼ デバッグ用コードを追加 ▼▼▼ ---
      console.log("Attempting to sign in with Firebase...");
      // --- ▲▲▲ ここまで追加 ▲▲▲ ---
      await signInWithEmailAndPassword(auth, email, password);
      // --- ▼▼▼ デバッグ用コードを追加 ▼▼▼ ---
      console.log("Sign in successful!");
      // --- ▲▲▲ ここまで追加 ▲▲▲ ---
    } catch (err: any) {
      setError("メールアドレスまたはパスワードが間違っています。");
      // --- ▼▼▼ デバッグ用コードを修正 ▼▼▼ ---
      console.error("Firebase Login Error:", err); // エラーオブジェクト全体をログに出力
      // --- ▲▲▲ ここまで修正 ▲▲▲ ---
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Typography component="h1" variant="h5">
          社内ポータルログイン
        </Typography>
        <Box component="form" onSubmit={handleLogin} noValidate sx={{ mt: 1 }}>
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="メールアドレス"
            name="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="パスワード"
            type="password"
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <Alert severity="error" sx={{ width: '100%', mt: 2 }}>{error}</Alert>}
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
          >
            ログイン
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default Login;
