import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Paper, CircularProgress, TextField, Button, Alert, 
  Accordion, AccordionSummary, AccordionDetails, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, Grid, InputAdornment
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, deleteDoc } from "firebase/firestore";
import { db } from '../firebase';

interface FaqProps { isAdmin: boolean; }
interface FAQ { id: string; question: string; answer: string; createdAt: any; }

const Faq: React.FC<FaqProps> = ({ isAdmin }) => {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingFaq, setDeletingFaq] = useState<FAQ | null>(null);
  const [searchTerm, setSearchTerm] = useState(''); // 検索用のState

  useEffect(() => {
    const q = query(collection(db, "faqs"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setFaqs(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as FAQ)));
      setLoading(false);
    }, (err) => { console.error("FAQの取得に失敗しました:", err); setError("FAQの取得に失敗しました。"); setLoading(false); });
    return () => unsubscribe();
  }, []);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion || !newAnswer) { setError("質問と回答の両方を入力してください。"); return; }
    setError(''); setSuccess('');
    try {
      await addDoc(collection(db, "faqs"), { question: newQuestion, answer: newAnswer, createdAt: serverTimestamp() });
      setSuccess("新しいFAQを投稿しました。"); setNewQuestion(''); setNewAnswer('');
      setTimeout(() => setSuccess(''), 3000); // 3秒後に成功メッセージを消す
    } catch (err) { setError("FAQの投稿に失敗しました。"); console.error(err); }
  };
  
  const handleOpenDeleteDialog = (faq: FAQ) => {
    setDeletingFaq(faq);
    setDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setDeletingFaq(null);
    setDeleteDialogOpen(false);
  };

  const handleDeleteFaq = async () => {
    if (!deletingFaq) return;
    try {
      await deleteDoc(doc(db, "faqs", deletingFaq.id));
      setSuccess("FAQを削除しました。");
      handleCloseDeleteDialog();
    } catch (err) {
      setError("FAQの削除に失敗しました。");
      console.error(err);
    }
  };
  
  // 検索ワードでフィルタリング
  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="h5" sx={{ mb: 3 }}>社内FAQ</Typography>
      
      <Grid container spacing={4}>
        {/* FAQリストと検索 */}
        <Grid item xs={12} md={isAdmin ? 8 : 12}>
          <Paper sx={{ p: { xs: 2, md: 3 } }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="質問や回答のキーワードで検索..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
            {loading ? (<Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>) : (
              <Box>
                {filteredFaqs.length > 0 ? (
                  filteredFaqs.map((faq, index) => (
                    <Accordion key={faq.id} defaultExpanded={index === 0}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <Typography sx={{ fontWeight: 'bold' }}>Q. {faq.question}</Typography>
                          {isAdmin && (
                            <IconButton
                              aria-label="delete"
                              size="small"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleOpenDeleteDialog(faq);
                              }}
                              sx={{ ml: 2 }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          )}
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails sx={{ backgroundColor: 'action.hover' }}>
                        <Typography sx={{ whiteSpace: 'pre-wrap' }}>A. {faq.answer}</Typography>
                      </AccordionDetails>
                    </Accordion>
                  ))
                ) : (
                  <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                    <Typography>該当するFAQが見つかりません。</Typography>
                  </Box>
                )}
              </Box>
            )}
          </Paper>
        </Grid>

        {/* 新しいFAQの投稿フォーム (管理者のみ) */}
        {isAdmin && (
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: { xs: 2, md: 3 }, position: 'sticky', top: 88 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>新しいFAQを投稿</Typography>
              <Box component="form" onSubmit={handleAddFaq} noValidate>
                <TextField label="質問" value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} fullWidth margin="normal" required />
                <TextField label="回答" value={newAnswer} onChange={(e) => setNewAnswer(e.target.value)} fullWidth margin="normal" required multiline rows={6} />
                {error && <Alert severity="error" sx={{ mt: 2, mb: 1 }}>{error}</Alert>}
                {success && <Alert severity="success" sx={{ mt: 2, mb: 1 }}>{success}</Alert>}
                <Button type="submit" variant="contained" sx={{ mt: 2 }} fullWidth>投稿する</Button>
              </Box>
            </Paper>
          </Grid>
        )}
      </Grid>
      
      {/* 削除確認ダイアログ */}
      <Dialog open={deleteDialogOpen} onClose={handleCloseDeleteDialog}>
        <DialogTitle>削除の確認</DialogTitle>
        <DialogContent>
          <Typography>本当に以下の質問を削除しますか？</Typography>
          <Typography sx={{ fontWeight: 'bold', mt: 2 }}>Q. {deletingFaq?.question}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog}>キャンセル</Button>
          <Button onClick={handleDeleteFaq} color="error">削除する</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Faq;

