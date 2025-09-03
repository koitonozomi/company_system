import React, { useState, useEffect } from 'react';
import { 
  Box, CssBaseline, ThemeProvider, AppBar, Toolbar, Typography, 
  IconButton, Button, useTheme, useMediaQuery, CircularProgress 
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { db, auth } from './firebase'; 
import theme from './theme';
import type { Employee } from './types';

// 各コンポーネントをインポート
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard'; // EmployeeCardの代わりにDashboardをインポート
import UserManagement from './components/UserManagement';
import TaskManager from './components/TaskManager';
import NewsFeed from './components/NewsFeed';
import Benefits from './components/Benefits';
import Faq from './components/Faq';
import Workflow from './components/Workflow';
import AdvancedDirectory from './components/AdvancedDirectory';
import DocumentLibrary from './components/DocumentLibrary'; 

// import EmployeeCard from './components/EmployeeCard'; // ← この行は不要になるので削除

const App: React.FC = () => {
  const [user, setUser] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('md'));

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        const userDocRef = doc(db, "users", firebaseUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data() as Employee;
          setUser({ ...userData, uid: firebaseUser.uid });
          // setIsAdminはDashboard側でonAdminStatusChecked経由で設定される
        } else {
          console.error("Firestoreにユーザーデータが見つかりません。");
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setIsAdmin(false);
      setActiveView('dashboard');
    } catch (error) {
      console.error("ログアウトに失敗しました:", error);
    }
  };
  
  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };
  
  const handleMenuClick = (view: string) => {
    setActiveView(view);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const renderActiveView = () => {
    if (!user) return null;
    switch (activeView) {
      // ▼▼▼ ここを変更 ▼▼▼
      case 'dashboard': return <Dashboard user={user} onMenuClick={handleMenuClick} onAdminStatusChecked={setIsAdmin} />;
      // ▲▲▲ ここまで変更 ▲▲▲
      case 'users': return <UserManagement />;
      case 'tasks': return <TaskManager user={user} />;
      case 'workflow': return <Workflow user={user} isAdmin={isAdmin} />;
      case 'news': return <NewsFeed user={user} isAdmin={isAdmin} />;
      case 'benefits': return <Benefits />;
      case 'faq': return <Faq isAdmin={isAdmin} />;
      case 'directory': return <AdvancedDirectory />;
      case 'documents': return <DocumentLibrary user={user} />;
      default: return <Dashboard user={user} onMenuClick={handleMenuClick} onAdminStatusChecked={setIsAdmin} />;
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>;
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {!user ? (
        <Login />
      ) : (
        <Box sx={{ display: 'flex' }}>
          <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
            <Toolbar>
              {isMobile && (
                <IconButton color="inherit" aria-label="open drawer" edge="start" onClick={handleDrawerToggle} sx={{ mr: 2 }}>
                  <MenuIcon />
                </IconButton>
              )}
              <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                社内ポータル
              </Typography>
              <Button color="inherit" onClick={handleLogout}>ログアウト</Button>
            </Toolbar>
          </AppBar>
          <Sidebar 
            onMenuClick={handleMenuClick} 
            isAdmin={isAdmin}
            isMobile={isMobile}
            mobileOpen={mobileOpen}
            onDrawerToggle={handleDrawerToggle}
          />
          <Box component="main" sx={{ flexGrow: 1, p: 3, width: { md: `calc(100% - 240px)` } }}>
            <Toolbar />
            {renderActiveView()}
          </Box>
        </Box>
      )}
    </ThemeProvider>
  );
};

export default App;

