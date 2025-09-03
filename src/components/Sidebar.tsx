import React from 'react';
import { Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Toolbar, Divider, useTheme, useMediaQuery } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import TaskIcon from '@mui/icons-material/Task';
import FeedIcon from '@mui/icons-material/Feed';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import HelpIcon from '@mui/icons-material/Help';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import DescriptionIcon from '@mui/icons-material/Description'; // アイコンをインポート

interface SidebarProps {
  onMenuClick: (view: string) => void;
  isAdmin: boolean;
  isMobile: boolean;
  mobileOpen: boolean;
  onDrawerToggle: () => void;
}

const drawerWidth = 240;

const DrawerContent: React.FC<{ onMenuClick: (view: string) => void; isAdmin: boolean }> = ({ onMenuClick, isAdmin }) => {
  const menuItems = [
    { text: 'ダッシュボード', icon: <DashboardIcon />, view: 'dashboard' },
    { text: '社員名簿', icon: <PeopleIcon />, view: 'directory' },
    { text: 'タスク管理', icon: <TaskIcon />, view: 'tasks' },
    { text: '各種申請', icon: <AssignmentIcon />, view: 'workflow' },
    { text: 'ニュース', icon: <FeedIcon />, view: 'news' },
    { text: '福利厚生', icon: <CardGiftcardIcon />, view: 'benefits' },
    { text: '社内FAQ', icon: <HelpIcon />, view: 'faq' },
    // ▼▼▼ ここから追加 ▼▼▼
    { text: '規程・書類', icon: <DescriptionIcon />, view: 'documents' },
    // ▲▲▲ ここまで追加 ▲▲▲
  ];

  const adminMenuItems = [
    { text: 'ユーザー管理', icon: <BusinessCenterIcon />, view: 'users' },
  ];
  
  // ... (残りの部分は変更なし) ...
  return (
    <div>
      <Toolbar />
      <Box sx={{ overflow: 'auto', p: 1 }}>
        <List>
          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton onClick={() => onMenuClick(item.view)} sx={{ borderRadius: 2 }}>
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        {isAdmin && (
          <>
            <Divider sx={{ my: 1 }} />
            <List>
              {adminMenuItems.map((item) => (
                <ListItem key={item.text} disablePadding>
                  <ListItemButton onClick={() => onMenuClick(item.view)} sx={{ borderRadius: 2 }}>
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.text} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </>
        )}
      </Box>
    </div>
  );
};


const Sidebar: React.FC<SidebarProps> = ({ onMenuClick, isAdmin, isMobile, mobileOpen, onDrawerToggle }) => {
  const theme = useTheme();

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
        }}
      >
        <DrawerContent onMenuClick={onMenuClick} isAdmin={isAdmin} />
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
      }}
    >
      <DrawerContent onMenuClick={onMenuClick} isAdmin={isAdmin} />
    </Drawer>
  );
};

export default Sidebar;

