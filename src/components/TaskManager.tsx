import React, { useState, useEffect, useMemo } from 'react';
import { 
  Box, Typography, Paper, TextField, Button, List, ListItem, ListItemText, 
  IconButton, Checkbox, Divider, Accordion, AccordionSummary, AccordionDetails,
  CircularProgress, Snackbar, Alert
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, orderBy, updateDoc } from "firebase/firestore";
import { db } from '../firebase';
import type { Employee, Task } from '../types';

interface TaskManagerProps { user: Employee; }

const TaskManager: React.FC<TaskManagerProps> = ({ user }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (user && user.uid) {
      setLoading(true);
      const q = query(collection(db, "tasks"), where("userId", "==", user.uid), orderBy("createdAt", "desc"));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setTasks(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Task)));
        setLoading(false);
      }, (error) => {
        console.error("タスクの取得に失敗しました: ", error);
        setSnackbar({ open: true, message: "タスクの読み込みに失敗しました。", severity: 'error' });
        setLoading(false);
      });
      return () => unsubscribe();
    }
  }, [user]);

  const { incompleteTasks, completeTasks } = useMemo(() => {
    const incomplete: Task[] = [];
    const complete: Task[] = [];
    tasks.forEach(task => {
      if (task.completed) {
        complete.push(task);
      } else {
        incomplete.push(task);
      }
    });
    return { incompleteTasks: incomplete, completeTasks: complete };
  }, [tasks]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTask.trim() === '') return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "tasks"), { 
        text: newTask, 
        userId: user.uid, 
        completed: false,
        createdAt: serverTimestamp() 
      });
      setNewTask('');
    } catch (error) {
      console.error("タスクの追加に失敗しました: ", error);
      setSnackbar({ open: true, message: "タスクの追加に失敗しました。", severity: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteDoc(doc(db, "tasks", taskId));
  };

  const handleToggleComplete = async (task: Task) => {
    const taskRef = doc(db, "tasks", task.id);
    await updateDoc(taskRef, {
      completed: !task.completed
    });
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 800 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>マイタスク</Typography>
      <Paper elevation={2} sx={{ p: { xs: 2, md: 3 } }}>
        <Box component="form" onSubmit={handleAddTask} sx={{ display: 'flex', mb: 2 }}>
          <TextField 
            label="新しいタスク" 
            value={newTask} 
            onChange={(e) => setNewTask(e.target.value)} 
            fullWidth 
            variant="outlined" 
            size="small"
            disabled={isSubmitting}
          />
          <Button type="submit" variant="contained" sx={{ ml: 2, minWidth: '80px' }} disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={24} color="inherit" /> : '追加'}
          </Button>
        </Box>
        
        {loading ? <Box sx={{display: 'flex', justifyContent: 'center', p: 4}}><CircularProgress /></Box> :
        <>
          <List>
            {incompleteTasks.length > 0 ? incompleteTasks.map((task) => (
              <ListItem 
                key={task.id} 
                secondaryAction={<IconButton edge="end" aria-label="delete" onClick={() => handleDeleteTask(task.id)}><DeleteIcon /></IconButton>}
                disablePadding
              >
                <Checkbox edge="start" checked={task.completed} onChange={() => handleToggleComplete(task)} />
                <ListItemText primary={task.text} />
              </ListItem>
            )) : <Typography sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>未完了のタスクはありません。</Typography>}
          </List>

          {completeTasks.length > 0 && (
            <Accordion sx={{ mt: 2, '&.Mui-expanded': { mt: 2 }, boxShadow: 'none', borderTop: '1px solid', borderColor: 'divider' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography color="text.secondary">完了したタスク ({completeTasks.length})</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <List>
                  {completeTasks.map((task) => (
                    <ListItem 
                      key={task.id} 
                      secondaryAction={<IconButton edge="end" aria-label="delete" onClick={() => handleDeleteTask(task.id)}><DeleteIcon /></IconButton>}
                      disablePadding
                    >
                      <Checkbox edge="start" checked={task.completed} onChange={() => handleToggleComplete(task)} />
                      <ListItemText primary={task.text} sx={{ textDecoration: 'line-through', color: 'text.disabled' }} />
                    </ListItem>
                  ))}
                </List>
              </AccordionDetails>
            </Accordion>
          )}
        </>
        }
      </Paper>
      {snackbar && (
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert onClose={() => setSnackbar(null)} severity={snackbar.severity} sx={{ width: '100%' }}>{snackbar.message}</Alert>
        </Snackbar>
      )}
    </Box>
  );
};

export default TaskManager;

