import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Button, TextField, List, ListItem, ListItemText, Divider, Chip, Dialog, DialogTitle, DialogContent, DialogActions, Alert, IconButton, Stack, Snackbar, CircularProgress } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, where, doc, updateDoc, deleteDoc, arrayUnion } from "firebase/firestore";
import { db } from '../firebase';
import type { Employee } from '../types';

// (Propsと型の定義は変更なし)
interface WorkflowProps { user: Employee; isAdmin: boolean; }
interface ApplicationType { id: string; name: string; deadline: any; createdAt: any; }
interface Comment { text: string; authorName: string; authorId: string; createdAt: any; }
interface Application { id: string; typeName: string; typeId: string; userName: string; userId: string; startDate: string; endDate: string; reason: string; status: '申請中' | '承認' | '却下'; submittedAt: any; comments: Comment[]; }

const Workflow: React.FC<WorkflowProps> = ({ user, isAdmin }) => {
  // (useStateの定義は変更なし)
  const [appTypes, setAppTypes] = useState<ApplicationType[]>([]);
  const [allApplications, setAllApplications] = useState<Application[]>([]);
  const [newTypeName, setNewTypeName] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [myApplications, setMyApplications] = useState<Application[]>([]);
  const [selectedAppType, setSelectedAppType] = useState<ApplicationType | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [isCommentDialogOpen, setIsCommentDialogOpen] = useState(false);
  const [selectedAppForComment, setSelectedAppForComment] = useState<Application | null>(null);
  const [newComment, setNewComment] = useState('');
  const [isEditTypeDialogOpen, setIsEditTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<ApplicationType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });

  // (useEffectと各ハンドラ関数は変更なし)
  useEffect(() => {
    const qTypes = query(collection(db, "applicationTypes"), orderBy("createdAt", "desc"));
    const unsubTypes = onSnapshot(qTypes, (snapshot) => setAppTypes(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ApplicationType))));
    const qApps = isAdmin ? query(collection(db, "applications"), orderBy("submittedAt", "desc")) : query(collection(db, "applications"), where("userId", "==", user.uid), orderBy("submittedAt", "desc"));
    const unsubApps = onSnapshot(qApps, (snapshot) => {
      const appsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Application));
      if (isAdmin) setAllApplications(appsData); else setMyApplications(appsData);
    });
    return () => { unsubTypes(); unsubApps(); };
  }, [isAdmin, user.uid]);

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName || !newDeadline) { setSnackbar({ open: true, message: "申請名と提出期限を入力してください。", severity: 'error' }); return; }
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "applicationTypes"), { name: newTypeName, deadline: new Date(newDeadline), createdAt: serverTimestamp() });
      setNewTypeName(''); setNewDeadline('');
      setSnackbar({ open: true, message: '新しい申請タイプを作成しました。', severity: 'success' });
    } catch (error) { setSnackbar({ open: true, message: '作成に失敗しました。', severity: 'error' });
    } finally { setIsSubmitting(false); }
  };

  const handleUpdateType = async () => {
    if (!editingType) return;
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, "applicationTypes", editingType.id), { name: editingType.name, deadline: new Date(editingType.deadline) });
      setSnackbar({ open: true, message: '申請タイプを更新しました。', severity: 'success' });
      setIsEditTypeDialogOpen(false); setEditingType(null);
    } catch (error) { setSnackbar({ open: true, message: '更新に失敗しました。', severity: 'error' });
    } finally { setIsSubmitting(false); }
  };

  const handleSubmitApplication = async () => {
    if (!startDate || !endDate || !selectedAppType) { setSnackbar({ open: true, message: "開始日と終了日を入力してください。", severity: 'error' }); return; }
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "applications"), { typeName: selectedAppType.name, typeId: selectedAppType.id, userName: user.name, userId: user.uid, startDate, endDate, reason, status: '申請中', submittedAt: serverTimestamp(), comments: [] });
      setSnackbar({ open: true, message: '申請を提出しました。', severity: 'success' });
      handleCloseSubmitDialog();
    } catch (error) { setSnackbar({ open: true, message: '提出に失敗しました。', severity: 'error' });
    } finally { setIsSubmitting(false); }
  };

  const handleDeleteType = async (typeId: string) => {
    if (window.confirm("この申請タイプを削除しますか？")) {
      await deleteDoc(doc(db, "applicationTypes", typeId));
      setSnackbar({ open: true, message: '申請タイプを削除しました。', severity: 'success' });
    }
  };
  
  const handleUpdateStatus = async (appId: string, newStatus: '承認' | '却下') => {
    await updateDoc(doc(db, "applications", appId), { status: newStatus });
    setSnackbar({ open: true, message: `ステータスを「${newStatus}」に更新しました。`, severity: 'success' });
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedAppForComment) return;
    const comment: Comment = { text: newComment, authorName: user.name, authorId: user.uid, createdAt: serverTimestamp() };
    await updateDoc(doc(db, "applications", selectedAppForComment.id), { comments: arrayUnion(comment) });
    setNewComment('');
  };

  // --- ▼▼▼ ここを修正 ▼▼▼ ---
  // event引数を追加し、使わないのでアンダースコア(_)を付けます
  const handleCloseSnackbar = (_event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') return;
    setSnackbar({ ...snackbar, open: false });
  };
  // --- ▲▲▲ ここまで変更 ▲▲▲ ---

  const handleOpenEditTypeDialog = (type: ApplicationType) => { setEditingType(type); setIsEditTypeDialogOpen(true); };
  const handleOpenSubmitDialog = (appType: ApplicationType) => { setSelectedAppType(appType); setIsSubmitDialogOpen(true); };
  const handleCloseSubmitDialog = () => { setIsSubmitDialogOpen(false); setSelectedAppType(null); setStartDate(''); setEndDate(''); setReason(''); };
  const handleOpenCommentDialog = (application: Application) => { setSelectedAppForComment(application); setIsCommentDialogOpen(true); };
  const handleCloseCommentDialog = () => { setIsCommentDialogOpen(false); setSelectedAppForComment(null); setNewComment(''); };
  const getStatusChipColor = (status: Application['status']) => status === '承認' ? 'success' : status === '却下' ? 'error' : 'default';


  const adminView = (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>申請管理</Typography>
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6">新規申請タイプの作成</Typography>
        <Box component="form" onSubmit={handleCreateType} sx={{ mt: 2 }}>
          <TextField label="申請名 (例: 2025年度 夏季休暇申請)" value={newTypeName} onChange={e => setNewTypeName(e.target.value)} fullWidth margin="normal" />
          <TextField label="提出期限" type="date" value={newDeadline} onChange={e => setNewDeadline(e.target.value)} fullWidth margin="normal" InputLabelProps={{ shrink: true }} />
          <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={isSubmitting}>{isSubmitting ? <CircularProgress size={24} /> : '作成'}</Button>
        </Box>
      </Paper>
      <Typography variant="h6" sx={{ mb: 2 }}>申請タイプの管理</Typography>
      <Paper sx={{ p: 2, mb: 4 }}>
        {appTypes.length > 0 ? (
          <List>{appTypes.map(type => (<ListItem key={type.id} secondaryAction={<><IconButton onClick={() => handleOpenEditTypeDialog(type)}><EditIcon /></IconButton><IconButton onClick={() => handleDeleteType(type.id)}><DeleteIcon /></IconButton></>}><ListItemText primary={type.name} secondary={`提出期限: ${new Date(type.deadline?.toDate()).toLocaleDateString('ja-JP')}`} /></ListItem>))}</List>
        ) : (
          <Typography sx={{ p: 2, color: 'text.secondary' }}>まだ申請タイプが作成されていません。</Typography>
        )}
      </Paper>
      <Typography variant="h6" sx={{ mb: 2 }}>全社員の申請一覧</Typography>
      <Paper sx={{ p: 2 }}>
        {allApplications.length > 0 ? (
          <List>{allApplications.map((app, i) => (<React.Fragment key={app.id}><ListItem><ListItemText primary={`${app.userName} - ${app.typeName}`} secondary={`希望期間: ${app.startDate} ~ ${app.endDate} | 理由: ${app.reason || '特になし'}`} /><Stack direction="row" spacing={1} alignItems="center"><IconButton onClick={() => handleOpenCommentDialog(app)}><ChatBubbleOutlineIcon /></IconButton><Chip label={app.status} color={getStatusChipColor(app.status)} />{app.status === '申請中' && (<><Button size="small" variant="outlined" color="success" onClick={() => handleUpdateStatus(app.id, '承認')}>承認</Button><Button size="small" variant="outlined" color="error" onClick={() => handleUpdateStatus(app.id, '却下')}>却下</Button></>)}</Stack></ListItem>{i < allApplications.length - 1 && <Divider />}</React.Fragment>))}</List>
        ) : (
          <Typography sx={{ p: 2, color: 'text.secondary' }}>まだどの社員からも申請はありません。</Typography>
        )}
      </Paper>
    </Box>
  );

  const userView = (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>各種申請</Typography>
      <Typography variant="h6" sx={{ mb: 2 }}>申請可能な項目</Typography>
      <Paper sx={{ p: 2, mb: 4 }}>
        {appTypes.length > 0 ? (
          <List>{appTypes.map((type) => (<ListItem key={type.id} secondaryAction={<Button variant="contained" onClick={() => handleOpenSubmitDialog(type)}>申請する</Button>}><ListItemText primary={type.name} secondary={`提出期限: ${new Date(type.deadline?.toDate()).toLocaleDateString('ja-JP')}`} /></ListItem>))}</List>
        ) : (
          <Typography sx={{ p: 2, color: 'text.secondary' }}>現在、申請可能な項目はありません。</Typography>
        )}
      </Paper>
      <Typography variant="h6" sx={{ mb: 2 }}>自分の申請履歴</Typography>
      <Paper sx={{ p: 2 }}>
        {myApplications.length > 0 ? (
          <List>{myApplications.map((app, i) => (<React.Fragment key={app.id}><ListItem secondaryAction={<IconButton onClick={() => handleOpenCommentDialog(app)}><ChatBubbleOutlineIcon /></IconButton>}><ListItemText primary={app.typeName} secondary={`希望期間: ${app.startDate} ~ ${app.endDate}`} /><Chip label={app.status} color={getStatusChipColor(app.status)} /></ListItem>{i < myApplications.length - 1 && <Divider />}</React.Fragment>))}</List>
        ) : (
          <Typography sx={{ p: 2, color: 'text.secondary' }}>まだ申請履歴はありません。</Typography>
        )}
      </Paper>
    </Box>
  );

  return (
    <>
      {isAdmin ? adminView : userView}
      <Dialog open={isEditTypeDialogOpen} onClose={() => setIsEditTypeDialogOpen(false)} fullWidth><DialogTitle>申請タイプの編集</DialogTitle><DialogContent><TextField label="申請名" value={editingType?.name || ''} onChange={e => setEditingType(p => p ? {...p, name: e.target.value} : null)} fullWidth margin="normal" /><TextField label="提出期限" type="date" value={editingType?.deadline ? new Date(editingType.deadline.toDate()).toISOString().split('T')[0] : ''} onChange={e => setEditingType(p => p ? {...p, deadline: e.target.value} : null)} fullWidth margin="normal" InputLabelProps={{ shrink: true }} /></DialogContent><DialogActions><Button onClick={() => setIsEditTypeDialogOpen(false)}>キャンセル</Button><Button onClick={handleUpdateType} variant="contained" disabled={isSubmitting}>{isSubmitting ? <CircularProgress size={24} /> : '更新'}</Button></DialogActions></Dialog>
      <Dialog open={isSubmitDialogOpen} onClose={handleCloseSubmitDialog}><DialogTitle>{selectedAppType?.name} の申請</DialogTitle><DialogContent><TextField label="開始日" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} fullWidth margin="normal" InputLabelProps={{ shrink: true }} /><TextField label="終了日" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} fullWidth margin="normal" InputLabelProps={{ shrink: true }} /><TextField label="理由 (任意)" value={reason} onChange={e => setReason(e.target.value)} fullWidth margin="normal" multiline rows={3} /></DialogContent><DialogActions><Button onClick={handleCloseSubmitDialog}>キャンセル</Button><Button onClick={handleSubmitApplication} variant="contained" disabled={isSubmitting}>{isSubmitting ? <CircularProgress size={24} /> : '提出する'}</Button></DialogActions></Dialog>
      <Dialog open={isCommentDialogOpen} onClose={handleCloseCommentDialog} fullWidth maxWidth="sm"><DialogTitle>コメント - {selectedAppForComment?.typeName}</DialogTitle><DialogContent><List>{(selectedAppForComment?.comments || []).map((c, i) => (<ListItem key={i}><ListItemText primary={c.text} secondary={`${c.authorName} - ${c.createdAt ? new Date(c.createdAt.toDate()).toLocaleString('ja-JP') : '...'}`} /></ListItem>))}</List><Box component="form" onSubmit={(e) => { e.preventDefault(); handleAddComment(); }} sx={{ display: 'flex', mt: 2 }}><TextField label="コメントを追加" value={newComment} onChange={e => setNewComment(e.target.value)} fullWidth size="small" /><Button type="submit" variant="contained" sx={{ ml: 1 }}>送信</Button></Box></DialogContent><DialogActions><Button onClick={handleCloseCommentDialog}>閉じる</Button></DialogActions></Dialog>
      {/* --- ▼▼▼ ここを修正 ▼▼▼ --- */}
      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        {/* AlertのonCloseはeventを受け取らないので、引数なしの形でOK */}
        <Alert onClose={() => handleCloseSnackbar(undefined, 'clickaway')} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
      {/* --- ▲▲▲ ここまで変更 ▲▲▲ --- */}
    </>
  );
};

export default Workflow;
