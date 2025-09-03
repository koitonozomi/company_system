import React, { useState, useEffect } from 'react';
import { Box, Typography, List, ListItem, ListItemText, ListItemAvatar, Avatar, Paper, CircularProgress, Divider, TextField, Button, Alert, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText, Switch, FormControlLabel, Stack } from '@mui/material';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { collection, query, orderBy, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { db } from '../firebase';
import type { Employee } from '../types';

const UserManagement = () => {
  // (useStateの定義は変更なし)
  const [users, setUsers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Employee | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<Employee | null>(null);

  // (useEffectと各ハンドラ関数は変更なし)
  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("name"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id } as Employee));
      setUsers(usersData); setLoading(false);
    }, (error) => { console.error("社員情報の取得に失敗しました:", error); setLoading(false); });
    return () => unsubscribe();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!newName || !newEmail || !newPassword || !newDepartment || !newEmployeeId) { setError("すべての項目を入力してください。"); return; }
    const auth = getAuth();
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, newEmail, newPassword);
      const newUser = userCredential.user;
      const userData: Employee = { uid: newUser.uid, name: newName, department: newDepartment, employeeId: newEmployeeId, isAdmin: false, };
      await setDoc(doc(db, "users", newUser.uid), userData);
      setSuccess(`${newName}さんを新しい社員として登録しました。`);
      setNewName(''); setNewEmail(''); setNewPassword(''); setNewDepartment(''); setNewEmployeeId('');
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') setError("このメールアドレスは既に使用されています。");
      else if (err.code === 'auth/weak-password') setError("パスワードは6文字以上で入力してください。");
      else { setError("ユーザー登録に失敗しました。"); console.error(err); }
    }
  };

  const handleOpenEditDialog = (user: Employee) => { setEditingUser(user); setIsEditDialogOpen(true); };
  const handleCloseEditDialog = () => { setIsEditDialogOpen(false); setEditingUser(null); };
  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (editingUser) { setEditingUser({ ...editingUser, [e.target.name]: e.target.value }); } };
  const handleUpdateUser = async () => {
    if (!editingUser) return;
    try {
      await updateDoc(doc(db, "users", editingUser.uid), { name: editingUser.name, department: editingUser.department, employeeId: editingUser.employeeId, });
      setSuccess(`${editingUser.name}さんの情報を更新しました。`); handleCloseEditDialog();
    } catch (err) { setError("情報の更新に失敗しました。"); console.error(err); }
  };

  const handleOpenDeleteDialog = (user: Employee) => { setDeletingUser(user); setIsDeleteDialogOpen(true); };
  const handleCloseDeleteDialog = () => { setIsDeleteDialogOpen(false); setDeletingUser(null); };
  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    try {
      await deleteDoc(doc(db, "users", deletingUser.uid));
      setSuccess(`${deletingUser.name}さんの情報を削除しました。`); handleCloseDeleteDialog();
    } catch (err) { setError("情報の削除に失敗しました。"); console.error(err); handleCloseDeleteDialog(); }
  };

  const handleToggleAdmin = async (user: Employee) => {
    try {
      await updateDoc(doc(db, "users", user.uid), { isAdmin: !user.isAdmin });
      setSuccess(`${user.name}さんの管理者権限を更新しました。`);
    } catch (err) { setError("管理者権限の更新に失敗しました。"); console.error(err); }
  };

  return (
    <Box sx={{ mt: 5, width: '100%', maxWidth: 600 }}>
      {/* (新規登録フォームは変更なし) */}
      <Typography variant="h5" sx={{ mb: 2 }}>新規社員登録</Typography>
      <Paper elevation={2} sx={{ p: 3, mb: 5 }}><Box component="form" onSubmit={handleRegister} noValidate><TextField label="名前" value={newName} onChange={(e) => setNewName(e.target.value)} fullWidth margin="normal" required /><TextField label="メールアドレス" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} fullWidth margin="normal" required /><TextField label="パスワード" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} fullWidth margin="normal" required helperText="6文字以上" /><TextField label="部署" value={newDepartment} onChange={(e) => setNewDepartment(e.target.value)} fullWidth margin="normal" required /><TextField label="社員番号" value={newEmployeeId} onChange={(e) => setNewEmployeeId(e.target.value)} fullWidth margin="normal" required />{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}{success && <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>}<Button type="submit" variant="contained" sx={{ mt: 3 }}>登録する</Button></Box></Paper>

      <Typography variant="h5" sx={{ mb: 2 }}>社員一覧</Typography>
      {loading ? (<CircularProgress />) : (
        <Paper elevation={2}>
          {/* --- ▼▼▼ 空の状態を追加 ▼▼▼ --- */}
          {users.length > 0 ? (
            <List>
              {users.map((user, index) => (
                <React.Fragment key={user.uid}>
                  <ListItem alignItems="flex-start" secondaryAction={<Stack direction="row" spacing={1} alignItems="center"><FormControlLabel control={<Switch checked={user.isAdmin} onChange={() => handleToggleAdmin(user)} />} label="管理者" /><IconButton edge="end" aria-label="edit" onClick={() => handleOpenEditDialog(user)}><EditIcon /></IconButton><IconButton edge="end" aria-label="delete" onClick={() => handleOpenDeleteDialog(user)}><DeleteIcon /></IconButton></Stack>}>
                    <ListItemAvatar><Avatar><AccountCircleIcon /></Avatar></ListItemAvatar>
                    <ListItemText primary={user.name} secondary={<><Typography component="span" variant="body2" color="text.primary">部署: {user.department}</Typography>{user.isAdmin && (<><br /><Typography component="span" variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>(管理者)</Typography></>)}<br />社員番号: {user.employeeId}</>} />
                  </ListItem>
                  {index < users.length - 1 && <Divider variant="inset" component="li" />}
                </React.Fragment>
              ))}
            </List>
          ) : (
            <Typography sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>他に登録されている社員はいません。</Typography>
          )}
          {/* --- ▲▲▲ ここまで変更 ▲▲▲ --- */}
        </Paper>
      )}
      {/* (Dialogsは変更なし) */}
      <Dialog open={isEditDialogOpen} onClose={handleCloseEditDialog}><DialogTitle>社員情報の編集</DialogTitle><DialogContent>{editingUser && (<Box component="form" noValidate sx={{ mt: 1 }}><TextField name="name" label="名前" value={editingUser.name} onChange={handleEditChange} fullWidth margin="normal" /><TextField name="department" label="部署" value={editingUser.department} onChange={handleEditChange} fullWidth margin="normal" /><TextField name="employeeId" label="社員番号" value={editingUser.employeeId} onChange={handleEditChange} fullWidth margin="normal" /></Box>)}</DialogContent><DialogActions><Button onClick={handleCloseEditDialog}>キャンセル</Button><Button onClick={handleUpdateUser} variant="contained">更新する</Button></DialogActions></Dialog>
      <Dialog open={isDeleteDialogOpen} onClose={handleCloseDeleteDialog}><DialogTitle>社員情報の削除</DialogTitle><DialogContent><DialogContentText>{deletingUser && `${deletingUser.name}さんの情報を削除します。`}<br />本当によろしいですか？この操作は元に戻せません。</DialogContentText></DialogContent><DialogActions><Button onClick={handleCloseDeleteDialog}>いいえ</Button><Button onClick={handleDeleteUser} variant="contained" color="error">はい、削除します</Button></DialogActions></Dialog>
    </Box>
  );
};

export default UserManagement;
