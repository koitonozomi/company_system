import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Paper, Button, IconButton, List, ListItem, ListItemText, ListItemButton,
  Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, Snackbar, Alert, Grid, Divider, TextField, Tabs, Tab
} from '@mui/material';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from '../firebase';
import type { Employee, CompanyDocument } from '../types';
import AddIcon from '@mui/icons-material/Add';
import DescriptionIcon from '@mui/icons-material/Description';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import jsPDF from 'jspdf';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { marked } from 'marked';
import TurndownService from 'turndown';
// @ts-ignore
import { NotoSansJP } from '../fonts/NotoSansJP-normal';

// --- Markdown用カスタムコンポーネント (エラー修正) ---
const CustomH1 = ({ node, ...props }: any) => <Typography variant="h4" sx={{ mt: 4, mb: 2, borderBottom: '1px solid #eee', pb: 1 }} id={`heading-${props.sourcepos?.start.line}`} {...props} />;
const CustomH2 = ({ node, ...props }: any) => <Typography variant="h5" sx={{ mt: 3, mb: 1 }} id={`heading-${props.sourcepos?.start.line}`} {...props} />;
const CustomH3 = ({ node, ...props }: any) => <Typography variant="h6" sx={{ mt: 3, mb: 1 }} id={`heading-${props.sourcepos?.start.line}`} {...props} />;
const CustomP = ({ node, ...props }: any) => <Typography variant="body1" sx={{ lineHeight: 1.8, mb: 2 }} {...props} />;
const CustomLi = ({ node, ...props }: any) => <li><Typography variant="body1" component="span" {...props} /></li>;
const CustomA = ({ node, ...props }: any) => <a style={{color: '#00529B'}} {...props} />;

// --- コンポーネント本体 ---
const DocumentLibrary: React.FC<{ user: Employee }> = ({ user }) => {
  const [documents, setDocuments] = useState<CompanyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<CompanyDocument | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CompanyDocument | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState(''); // 常にMarkdown形式で保持
  const [editMode, setEditMode] = useState<'markdown' | 'wysiwyg'>('wysiwyg');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' } | null>(null);
  const printableContentRef = useRef<HTMLDivElement>(null);
  const turndownService = new TurndownService();

  // Firestoreからドキュメントリストを取得
  useEffect(() => {
    const q = query(collection(db, "company_documents"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as CompanyDocument));
      setDocuments(docsData);
      setLoading(false);
    }, (error) => {
      console.error("ドキュメントの取得に失敗しました:", error);
      setSnackbar({ open: true, message: 'ドキュメントの取得に失敗しました。', severity: 'error' });
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 目次を生成
  const tableOfContents = useMemo(() => {
    if (!selectedDoc) return [];
    const matches = selectedDoc.content.matchAll(/^(#{1,3})\s+(.*)$/gm);
    return Array.from(matches).map((match, index) => ({
      level: match[1].length,
      text: match[2],
      id: `heading-${index}`,
    }));
  }, [selectedDoc]);

  // ダイアログを開く処理
  const handleOpenDialog = (docToEdit: CompanyDocument | null = null) => {
    setEditingDoc(docToEdit);
    setDocTitle(docToEdit ? docToEdit.title : '');
    setDocContent(docToEdit ? docToEdit.content : '');
    setEditMode('wysiwyg');
    setDialogOpen(true);
  };

  // ドキュメントを保存する処理 (新規・更新)
  const handleSaveDocument = async () => {
    if (!docTitle.trim() || !docContent.trim()) {
      setSnackbar({ open: true, message: 'タイトルと内容の両方を入力してください。', severity: 'error' });
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingDoc) {
        const docRef = doc(db, "company_documents", editingDoc.id);
        await updateDoc(docRef, { title: docTitle, content: docContent });
        setSnackbar({ open: true, message: 'ドキュメントを更新しました。', severity: 'success' });
      } else {
        await addDoc(collection(db, "company_documents"), {
          title: docTitle, content: docContent, createdAt: serverTimestamp(),
        });
        setSnackbar({ open: true, message: '新しい規程・書類を追加しました。', severity: 'success' });
      }
      setDialogOpen(false);
    } catch (error) {
      console.error("保存に失敗しました:", error);
      setSnackbar({ open: true, message: '保存中にエラーが発生しました。', severity: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // ドキュメントを削除する処理
  const handleDelete = async (documentId: string, documentTitle: string) => {
    if (!window.confirm(`「${documentTitle}」を本当に削除しますか？`)) return;
    try {
      await deleteDoc(doc(db, "company_documents", documentId));
      setSnackbar({ open: true, message: 'ドキュメントを削除しました。', severity: 'success' });
      if (selectedDoc?.id === documentId) setSelectedDoc(null);
    } catch (error) {
      console.error("削除に失敗しました:", error);
      setSnackbar({ open: true, message: '削除中にエラーが発生しました。', severity: 'error' });
    }
  };

  // PDFをエクスポートする処理
  const handleExportPdf = () => {
    const contentElement = printableContentRef.current;
    if (!contentElement || !selectedDoc) return;
    
    setSnackbar({ open: true, message: 'PDFを生成中です...', severity: 'success' });

    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4'
    });
    
    try {
      doc.addFileToVFS('NotoSansJP-normal.ttf', NotoSansJP);
      doc.addFont('NotoSansJP-normal.ttf', 'NotoSansJP', 'normal');
      doc.setFont('NotoSansJP');
    } catch (e) {
       console.error("日本語フォントの読み込みに失敗しました。", e);
    }

    doc.setFontSize(22);
    doc.text(selectedDoc.title, 15, 20);

    doc.html(contentElement, {
      callback: function (pdf) {
        pdf.save(`${selectedDoc.title}.pdf`);
      },
      x: 15,
      y: 35,
      width: 180,
      windowWidth: contentElement.scrollWidth,
      autoPaging: 'text'
    });
  };
  
  const handleEditModeChange = (_event: React.SyntheticEvent, newMode: 'markdown' | 'wysiwyg') => {
    if (editMode === newMode) return;
    setEditMode(newMode);
  };
  
  const handleQuillChange = (html: string) => {
    const markdown = turndownService.turndown(html);
    setDocContent(markdown);
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // --- 表示部分 ---

  if (selectedDoc) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => setSelectedDoc(null)} sx={{ mb: 2 }}>
          一覧に戻る
        </Button>
        <Grid container spacing={3}>
          <Grid item xs={12} md={3} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Paper sx={{ p: 2, position: 'sticky', top: '88px', maxHeight: 'calc(100vh - 120px)', overflowY: 'auto' }}>
              <Typography variant="h6" sx={{ mb: 1 }}>目次</Typography>
              <List dense>
                {tableOfContents.length > 0 ? tableOfContents.map(item => (
                  <ListItem key={item.id} disablePadding>
                    <ListItemButton onClick={() => scrollToSection(item.id)} sx={{ pl: item.level }}>
                      <ListItemText primary={item.text} />
                    </ListItemButton>
                  </ListItem>
                )) : <Typography variant="body2" color="text.secondary">目次はありません。</Typography>}
              </List>
            </Paper>
          </Grid>
          <Grid item xs={12} md={9}>
            <Paper sx={{ p: { xs: 2, sm: 3, md: 4 } }} >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h4" component="h1">{selectedDoc.title}</Typography>
                <Box>
                    {user.isAdmin && (
                        <Button variant="outlined" size="small" startIcon={<EditIcon />} onClick={() => handleOpenDialog(selectedDoc)} sx={{mr: 1}}>
                            編集
                        </Button>
                    )}
                    <Button variant="outlined" size="small" startIcon={<PictureAsPdfIcon />} onClick={handleExportPdf}>
                        PDF
                    </Button>
                </Box>
              </Box>
              <Divider sx={{ mb: 3 }}/>
              <Box>
                 <div ref={printableContentRef}>
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: CustomH1,
                          h2: CustomH2,
                          h3: CustomH3,
                          p: CustomP,
                          li: CustomLi,
                          a: CustomA,
                        }}
                    >
                        {selectedDoc.content}
                    </ReactMarkdown>
                 </div>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">規程・書類</Typography>
        {user.isAdmin && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
            新規作成
          </Button>
        )}
      </Box>
      
      {loading ? ( <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> ) : (
        <Grid container spacing={2}>
          {documents.length > 0 ? (
            documents.map((docItem) => (
              <Grid item xs={12} sm={6} md={4} key={docItem.id}>
                 <Paper 
                  onClick={() => setSelectedDoc(docItem)} 
                  sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%', cursor: 'pointer', '&:hover': { boxShadow: 6, transform: 'translateY(-4px)' }, transition: 'all 0.2s ease-in-out' }}
                >
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1.5 }}>
                      <DescriptionIcon sx={{ mr: 1.5, mt: 0.5, color: 'primary.main' }} />
                      <Typography variant="h6" component="h3" sx={{ color: 'text.primary', fontWeight: 'bold', wordBreak: 'break-word', lineHeight: 1.4 }}>
                        {docItem.title}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      作成日: {docItem.createdAt?.toDate().toLocaleDateString()}
                    </Typography>
                  </Box>
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                     {user.isAdmin && (
                      <>
                        <IconButton size="small" color="primary" onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleOpenDialog(docItem); }} title="編集">
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleDelete(docItem.id, docItem.title); }} title="削除">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </>
                    )}
                  </Box>
                </Paper>
              </Grid>
            ))
          ) : (
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ p: 4, textAlign: 'center', color: 'text.secondary', border: '1px dashed grey' }}>
                <Typography>まだ規程・書類はありません。</Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      {/* 新規作成・編集ダイアログ */}
      <Dialog open={dialogOpen} onClose={() => !isSubmitting && setDialogOpen(false)} fullWidth maxWidth="lg">
        <DialogTitle>{editingDoc ? '規程・書類の編集' : '規程・書類の新規作成'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column' }}>
            <TextField
                autoFocus margin="dense" label="タイトル" type="text" fullWidth variant="outlined"
                value={docTitle} onChange={(e) => setDocTitle(e.target.value)} sx={{ mt: 1, mb: 2 }}
            />
            <Tabs value={editMode} onChange={handleEditModeChange} sx={{mb: 2}}>
                <Tab label="リッチテキスト" value="wysiwyg" />
                <Tab label="Markdown" value="markdown" />
            </Tabs>
            <Box sx={{ flexGrow: 1, height: '60vh', border: '1px solid #ccc', borderRadius: 1, overflow: 'hidden' }}>
                {editMode === 'wysiwyg' ? (
                     <ReactQuill 
                        theme="snow" 
                        value={marked.parse(docContent) as string}
                        onChange={handleQuillChange}
                        modules={{
                            toolbar: [
                            [{ 'header': [1, 2, 3, false] }],
                            ['bold', 'italic', 'underline'],
                            [{'list': 'ordered'}, {'list': 'bullet'}], ['link']
                            ],
                        }}
                        style={{ height: 'calc(100% - 42px)' }}
                    />
                ) : (
                    <TextField
                        multiline
                        fullWidth
                        value={docContent}
                        onChange={(e) => setDocContent(e.target.value)}
                        variant="outlined"
                        sx={{ height: '100%', '& .MuiOutlinedInput-root, & .MuiInputBase-input': { height: '100%', alignItems: 'flex-start' }, '& .MuiInputBase-input': { fontFamily: 'monospace' }}}
                    />
                )}
            </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={isSubmitting}>キャンセル</Button>
          <Button onClick={handleSaveDocument} variant="contained" disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={24} /> : '保存する'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {snackbar && (
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert onClose={() => setSnackbar(null)} severity={snackbar.severity} sx={{ width: '100%' }}>{snackbar.message}</Alert>
        </Snackbar>
      )}
    </Box>
  );
};

export default DocumentLibrary;

