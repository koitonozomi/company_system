import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, List, ListItem, ListItemIcon,
  ListItemText, Button, CircularProgress
} from '@mui/material';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import ArticleIcon from '@mui/icons-material/Article';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HelpIcon from '@mui/icons-material/Help';
import { collection, query, where, orderBy, onSnapshot, limit } from "firebase/firestore";
import { db } from '../firebase';
import type { Employee, News, Task } from '../types';

interface DashboardProps {
  user: Employee;
  onMenuClick: (view: string) => void;
  onAdminStatusChecked: (isAdmin: boolean) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onMenuClick, onAdminStatusChecked }) => {
  const [announcements, setAnnouncements] = useState<News[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // このコンポーネントが表示されるたびに、現在のユーザーの管理者状態をApp.tsxに伝える
  useEffect(() => {
    onAdminStatusChecked(user.isAdmin || false);
  }, [user, onAdminStatusChecked]);

  useEffect(() => {
    setLoading(true);

    // 最新のお知らせを2件取得
    const newsQuery = query(collection(db, "news"), orderBy("createdAt", "desc"), limit(2));
    const unsubscribeNews = onSnapshot(newsQuery, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as News)));
    });

    // ログインユーザーの未完了タスクを3件取得
    const tasksQuery = query(
      collection(db, "tasks"),
      where("assignedTo", "==", user.uid),
      where("completed", "==", false),
      limit(3)
    );
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Task)));
      setLoading(false); // タスク取得後にローディング完了
    });

    return () => {
      unsubscribeNews();
      unsubscribeTasks();
    };
  }, [user.uid]);

  return (
    <Box>
      {/* ▼▼▼ ここを変更 ▼▼▼ */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4">
          こんにちは、{user.name}さん！
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          {user.department} / 社員番号: {user.employeeId}
        </Typography>
      </Box>
      {/* ▲▲▲ ここまで変更 ▲▲▲ */}


      <Grid container spacing={3}>
        {/* 重要なお知らせカード */}
        {/* ▼▼▼ md={12} に変更して横幅いっぱいにする ▼▼▼ */}
        <Grid item xs={12} md={12}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <AnnouncementIcon sx={{ mr: 1, color: 'primary.main' }} />
              <Typography variant="h6">重要なお知らせ</Typography>
            </Box>
            {loading ? <CircularProgress size={24} /> : (
              <List dense>
                {announcements.length > 0 ? announcements.map(news => (
                  <ListItem key={news.id} sx={{ p: 0 }}>
                    <ListItemText primary={news.title} secondary={`${new Date(news.createdAt.seconds * 1000).toLocaleDateString()}`} />
                  </ListItem>
                )) : <ListItem><ListItemText primary="新しいお知らせはありません。" /></ListItem>}
              </List>
            )}
            <Button size="small" onClick={() => onMenuClick('news')} sx={{ mt: 'auto', alignSelf: 'flex-end' }}>ニュース一覧へ</Button>
          </Paper>
        </Grid>
        {/* ▲▲▲ ここまで変更 ▲▲▲ */}

        {/* あなたのタスクカード */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <TaskAltIcon sx={{ mr: 1, color: 'secondary.main' }} />
              <Typography variant="h6">あなたのタスク</Typography>
            </Box>
            {loading ? <CircularProgress size={24} /> : (
              <List dense>
                {tasks.length > 0 ? tasks.map(task => (
                  <ListItem key={task.id} sx={{ p: 0 }}>
                    <ListItemText primary={task.text} />
                  </ListItem>
                )) : <ListItem><ListItemText primary="未完了のタスクはありません。" /></ListItem>}
              </List>
            )}
            <Button size="small" onClick={() => onMenuClick('tasks')} sx={{ mt: 'auto' }}>タスク管理へ</Button>
          </Paper>
        </Grid>

        {/* クイックリンクカード */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 2 }}>クイックリンク</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={4}>
                <Button fullWidth variant="outlined" startIcon={<ArticleIcon />} onClick={() => onMenuClick('directory')}>社員名簿</Button>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Button fullWidth variant="outlined" startIcon={<AssignmentIcon />} onClick={() => onMenuClick('workflow')}>各種申請</Button>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Button fullWidth variant="outlined" startIcon={<HelpIcon />} onClick={() => onMenuClick('faq')}>社内FAQ</Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;

