const firebaseConfig = {
  apiKey: "AIzaSyDKpJM-we05wDZKD8SspFeg0RkfvPpreKU",
  authDomain: "my-app-6da18.firebaseapp.com",
  projectId: "my-app-6da18",
  storageBucket: "my-app-6da18.firebasestorage.app",
  messagingSenderId: "319166562206",
  appId: "1:319166562206:web:1abcf2202c2c0fe947208f"
};





import React, { useState, useEffect } from 'react';
import {
  Box, Button, Container, TextField, Typography, CssBaseline, Avatar,
  CircularProgress, Card, CardContent, Divider, List, ListItem,
  ListItemText, IconButton, Checkbox, CardHeader, Link
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import LinkIcon from '@mui/icons-material/Link';

// Firebaseのインポート
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { 
  getFirestore, collection, query, where, getDocs, addDoc, 
  onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp, orderBy, Timestamp
} from "firebase/firestore";
// Firebase Storageは使わないのでインポートを削除

// ===============================================================
// Firebaseの初期化設定
// ===============================================================
const firebaseConfig = {
  apiKey: "AIzaSyDKpJM-we05wDZKD8SspFeg0RkfvPpreKU",
  authDomain: "my-app-6da18.firebaseapp.com",
  projectId: "my-app-6da18",
  storageBucket: "my-app-6da18.firebasestorage.app",
  messagingSenderId: "319166562206",
  appId: "1:319166562206:web:1abcf2202c2c0fe947208f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// Storageは使わないので初期化を削除

// ===============================================================
// 型定義
// ===============================================================
interface Employee { name: string; department: string; employeeId: string; uid: string; isAdmin?: boolean; }
interface Task { id: string; text: string; completed: boolean; }
interface News { 
  id: string; 
  title: string; 
  content: string; 
  author: string; 
  createdAt: Timestamp; 
  linkURL?: string; // リンクURLのみ残す
}

// ===============================================================
// 社員証コンポーネント
// ===============================================================
const EmployeeCard = ({ user, onAdminStatusChecked }: { user: User; onAdminStatusChecked: (isAdmin: boolean) => void }) => {
  const [employeeData, setEmployeeData] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      const q = query(collection(db, "users"), where("uid", "==", user.uid));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const data = querySnapshot.docs[0].data() as Employee;
        setEmployeeData(data);
        onAdminStatusChecked(data.isAdmin || false);
      } else {
        onAdminStatusChecked(false);
      }
      setLoading(false);
    };
    fetchUserData();
  }, [user.uid, onAdminStatusChecked]);

  if (loading) return <CircularProgress sx={{ mt: 5 }} />;
  if (!employeeData) return <Typography sx={{ mt: 5 }}>ユーザー情報が見つかりません。</Typography>;

  return (
    <Card sx={{ width: '100%', maxWidth: 345, margin: 'auto', mt: 5, borderRadius: 4, boxShadow: 3 }}>
      <CardContent sx={{ textAlign: 'center' }}>
        <Avatar sx={{ width: 100, height: 100, margin: 'auto', mb: 2, bgcolor: 'primary.main' }}><AccountCircleIcon sx={{ width: 80, height: 80 }} /></Avatar>
        <Typography variant="h5" component="div">{employeeData.name}</Typography>
        <Typography sx={{ mb: 1.5 }} color="text.secondary">{employeeData.department}</Typography>
        {employeeData.isAdmin && <Typography color="secondary">管理者</Typography>}
        <Divider sx={{ my: 2 }} />
        <Box sx={{ textAlign: 'left', mx: 2 }}>
          <Box sx={{ display: 'flex', mb: 1 }}><Typography variant="body2" fontWeight="bold" sx={{ width: '90px' }}>社員番号:</Typography><Typography variant="body2">{employeeData.employeeId}</Typography></Box>
          <Box sx={{ display: 'flex' }}><Typography variant="body2" fontWeight="bold" sx={{ width: '90px' }}>Email:</Typography><Typography variant="body2" sx={{ wordBreak: 'break-all' }}>{user.email}</Typography></Box>
        </Box>
      </CardContent>
    </Card>
  );
};

// ===============================================================
// タスク管理コンポーネント
// ===============================================================
const TaskManager = ({ user }: { user: User }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    const q = query(collection(db, "tasks"), where("uid", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(tasksData);
    });
    return () => unsubscribe();
  }, [user.uid]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskText.trim() === '') return;
    await addDoc(collection(db, "tasks"), { uid: user.uid, text: newTaskText, completed: false, createdAt: serverTimestamp() });
    setNewTaskText('');
  };

  const handleToggleTask = async (task: Task) => { await updateDoc(doc(db, "tasks", task.id), { completed: !task.completed }); };
  const handleDeleteTask = async (taskId: string) => { await deleteDoc(doc(db, "tasks", taskId)); };

  return (
    <Box sx={{ mt: 5, width: '100%', maxWidth: 600 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>マイタスク</Typography>
      <Box component="form" onSubmit={handleAddTask} sx={{ display: 'flex', mb: 2 }}>
        <TextField fullWidth variant="outlined" label="新しいタスクを入力" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} />
        <Button type="submit" variant="contained" sx={{ ml: 2, whiteSpace: 'nowrap' }}>追加</Button>
      </Box>
      <List>
        {tasks.map((task) => (
          <ListItem key={task.id} secondaryAction={<IconButton edge="end" onClick={() => handleDeleteTask(task.id)}><DeleteIcon /></IconButton>} disablePadding>
            <Checkbox edge="start" checked={task.completed} onChange={() => handleToggleTask(task)} />
            <ListItemText primary={task.text} sx={{ textDecoration: task.completed ? 'line-through' : 'none' }} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

// ===============================================================
// 社内報コンポーネント
// ===============================================================
const NewsFeed = ({ user, isAdmin }: { user: User; isAdmin: boolean }) => {
  const [news, setNews] = useState<News[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newLinkURL, setNewLinkURL] = useState('');

  useEffect(() => {
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as News));
      setNews(newsData);
    });
    return () => unsubscribe();
  }, []);

  const handleAddNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim() === '' || newContent.trim() === '') return;
    
    await addDoc(collection(db, "news"), { 
      title: newTitle, 
      content: newContent, 
      author: user.email, 
      createdAt: serverTimestamp(),
      linkURL: newLinkURL
    });

    setNewTitle('');
    setNewContent('');
    setNewLinkURL('');
  };

  return (
    <Box sx={{ mt: 5, width: '100%', maxWidth: 600 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>社内報</Typography>
      {isAdmin && (
        <Box component="form" onSubmit={handleAddNews} sx={{ mb: 4 }}>
          <TextField fullWidth variant="outlined" label="タイトル" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} sx={{ mb: 2 }} />
          <TextField fullWidth multiline rows={4} variant="outlined" label="内容" value={newContent} onChange={(e) => setNewContent(e.target.value)} sx={{ mb: 2 }} />
          <TextField fullWidth variant="outlined" label="関連リンク (URL)" value={newLinkURL} onChange={(e) => setNewLinkURL(e.target.value)} sx={{ mb: 2 }} />
          <Button type="submit" variant="contained">投稿する</Button>
        </Box>
      )}
      {news.map((item) => (
        <Card key={item.id} sx={{ mb: 2 }}>
          <CardHeader title={item.title} subheader={`投稿者: ${item.author} - ${item.createdAt?.toDate().toLocaleString('ja-JP')}`} />
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>{item.content}</Typography>
            {item.linkURL && (
              <Button component="a" href={item.linkURL} target="_blank" rel="noopener noreferrer" startIcon={<LinkIcon />} sx={{ mt: 2 }}>
                関連リンク
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </Box>
  );
};

// ===============================================================
// 福利厚生コンポーネント
// ===============================================================
const Benefits = () => {
  return (
    <Box sx={{ mt: 5, width: '100%', maxWidth: 600 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>福利厚生</Typography>
      <Card sx={{ mb: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
        <CardHeader avatar={<Avatar sx={{ bgcolor: 'secondary.main' }}><ConfirmationNumberIcon /></Avatar>} title="銀座麻辣湯 40%OFFクーポン" subheader="何度でも使用可" />
        <CardContent><Typography variant="body2">お店でこの画面を見せると、お会計から40%割引になります。</Typography></CardContent>
      </Card>
    </Box>
  );
};

// ===============================================================
// メインのAppコンポーネント
// ===============================================================
function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setIsAdmin(false);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await signInWithEmailAndPassword(auth, email, password); } 
    catch (error) { console.error("ログインエラー:", error); alert("ログインに失敗しました。"); }
  };

  const handleLogout = async () => {
    try { await signOut(auth); } 
    catch (error) { console.error("ログアウトエラー:", error); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>;

  if (user) {
    return (
      <Container component="main" maxWidth="md">
        <Box sx={{ my: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <EmployeeCard user={user} onAdminStatusChecked={setIsAdmin} />
          <Divider sx={{ width: '80%', my: 5 }} />
          <TaskManager user={user} />
          <Divider sx={{ width: '80%', my: 5 }} />
          <NewsFeed user={user} isAdmin={isAdmin} />
          <Divider sx={{ width: '80%', my: 5 }} />
          <Benefits />
          <Button variant="outlined" color="secondary" onClick={handleLogout} sx={{ mt: 5 }}>ログアウト</Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container component="main" maxWidth="xs">
      <CssBaseline />
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Avatar sx={{ m: 1, bgcolor: 'secondary.main' }}><LockOutlinedIcon /></Avatar>
        <Typography component="h1" variant="h5">社員証アプリ ログイン</Typography>
        <Box component="form" onSubmit={handleLogin} noValidate sx={{ mt: 1 }}>
          <TextField margin="normal" required fullWidth id="email" label="メールアドレス" name="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField margin="normal" required fullWidth name="password" label="パスワード" type="password" id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, mb: 2 }}>ログイン</Button>
        </Box>
      </Box>
    </Container>
  );
}

export default App;