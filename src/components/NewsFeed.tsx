import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Paper, CircularProgress, Alert, Divider } from '@mui/material';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from '../firebase';
import type { Employee } from '../types';

interface NewsArticle { id: string; title: string; content: string; author: string; createdAt: any; }
interface NewsFeedProps { user: Employee; isAdmin: boolean; }

const NewsFeed: React.FC<NewsFeedProps> = ({ user, isAdmin }) => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setArticles(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as NewsArticle)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handlePostArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim() === '' || content.trim() === '') { setError('タイトルと内容を入力してください。'); return; }
    setError('');
    await addDoc(collection(db, "news"), { title, content, author: user.name, createdAt: serverTimestamp() });
    setTitle(''); setContent('');
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 800 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>社内ニュース</Typography>
      {isAdmin && (
        <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
          <Typography variant="h6">新しいニュースを投稿</Typography>
          <Box component="form" onSubmit={handlePostArticle}>
            <TextField label="タイトル" value={title} onChange={(e) => setTitle(e.target.value)} fullWidth margin="normal" />
            <TextField label="内容" value={content} onChange={(e) => setContent(e.target.value)} fullWidth margin="normal" multiline rows={4} />
            {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
            <Button type="submit" variant="contained" sx={{ mt: 2 }}>投稿</Button>
          </Box>
        </Paper>
      )}
      {loading ? <CircularProgress /> : (
        // --- ▼▼▼ 空の状態を追加 ▼▼▼ ---
        articles.length > 0 ? (
          articles.map((article) => (
            <Paper key={article.id} elevation={2} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6">{article.title}</Typography>
              <Typography variant="caption" color="text.secondary">
                投稿者: {article.author} - {new Date(article.createdAt?.toDate()).toLocaleString('ja-JP')}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{article.content}</Typography>
            </Paper>
          ))
        ) : (
          <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
            <Typography sx={{ textAlign: 'center', color: 'text.secondary' }}>まだニュース記事はありません。</Typography>
          </Paper>
        )
        // --- ▲▲▲ ここまで変更 ▲▲▲ ---
      )}
    </Box>
  );
};

export default NewsFeed;
