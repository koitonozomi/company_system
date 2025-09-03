import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Box, Typography, Paper, TextField, InputAdornment, Tabs, Tab, Table, 
  TableBody, TableCell, TableContainer, TableHead, TableRow, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, FormGroup, FormControlLabel, 
  Checkbox, Snackbar, Alert, CircularProgress, FormControl, InputLabel, Select, MenuItem, TableSortLabel
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { collection, query, where, orderBy as firestoreOrderBy, onSnapshot, addDoc, serverTimestamp, doc, deleteDoc, getDocs, writeBatch, updateDoc } from "firebase/firestore";
import { db } from '../firebase';
import type { DirectoryStaff, Affiliation } from '../types';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Papa from 'papaparse';

// @ts-ignore
import { NotoSansJP } from '../fonts/NotoSansJP-normal';

// --- 定数定義 ---
const AFFILIATIONS: Affiliation[] = ['イージス法律事務所', 'イージスワークス株式会社', '株式会社リグロス'];

const columns = [
  { id: 'name', label: '氏名', sortable: true }, 
  { id: 'affiliation', label: '所属', sortable: true }, 
  { id: 'managementId', label: '管理番号', sortable: true },
  { id: 'pcNumber', label: 'PC番号', sortable: true }, 
  { id: 'userNumber', label: 'ユーザー番号', sortable: true }, 
  { id: 'seatNumber', label: '座席番号', sortable: true },
  { id: 'mouse', label: 'マウス', sortable: false }, 
  { id: 'keyboard', label: 'キーボード', sortable: false }, 
  { id: 'headset', label: 'ヘッドセット', sortable: false },
  { id: 'actions', label: '操作', sortable: false }
] as const;
type ColumnId = typeof columns[number]['id'];
type DataColumnId = Exclude<ColumnId, 'actions'>;

const initialNewStaffData = {
  name: '', affiliation: 'イージス法律事務所' as Affiliation, pcNumber: '', userNumber: '', 
  mouse: '', keyboard: '', headset: '', seatNumber: ''
};

// --- 型定義 ---
type Order = 'asc' | 'desc';

// --- コンポーネント本体 ---
const AdvancedDirectory: React.FC = () => {
  // --- State管理 ---
  const [staff, setStaff] = useState<DirectoryStaff[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState<Affiliation | 'すべて'>('すべて');
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingStaff, setDeletingStaff] = useState<DirectoryStaff | null>(null);
  const [newStaffData, setNewStaffData] = useState(initialNewStaffData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' } | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<Record<DataColumnId, boolean>>({
    name: true, affiliation: true, managementId: true, pcNumber: true, userNumber: true, seatNumber: true, mouse: true, keyboard: true, headset: true,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<DirectoryStaff | null>(null);
  
  const [order, setOrder] = useState<Order>('asc');
  const [orderBy, setOrderBy] = useState<DataColumnId>('managementId');

  // --- ヘルパー関数 (イベントハンドラより前に定義) ---
  const getPrefixAndNumbers = (affiliation: Affiliation, staffList: DirectoryStaff[]) => {
    let prefix = '';
    switch (affiliation) {
      case 'イージス法律事務所': prefix = 'A'; break;
      case 'イージスワークス株式会社': prefix = 'AW'; break;
      case '株式会社リグロス': prefix = 'R'; break;
    }
    const existingNumbers = staffList
      .filter(p => p.affiliation === affiliation)
      .map(p => parseInt(p.managementId.replace(prefix, ''), 10))
      .filter(num => !isNaN(num))
      .sort((a, b) => a - b);
    
    return { prefix, existingNumbers };
  };

  const getNextManagementId = async (affiliation: Affiliation): Promise<string> => {
    const affiliationQuery = query(collection(db, "staff_directory"), where("affiliation", "==", affiliation));
    const querySnapshot = await getDocs(affiliationQuery);
    const staffList = querySnapshot.docs.map(d => d.data() as DirectoryStaff);
    const { prefix, existingNumbers } = getPrefixAndNumbers(affiliation, staffList);
    let newNumber = 1;
    for (const num of existingNumbers) {
      if (num === newNumber) newNumber++;
      else break;
    }
    return `${prefix}${newNumber.toString().padStart(3, '0')}`;
  };

  const getNextManagementIdForBatch = (affiliation: Affiliation, staffList: DirectoryStaff[]): string => {
    const { prefix, existingNumbers } = getPrefixAndNumbers(affiliation, staffList);
    let newNumber = 1;
    for (const num of existingNumbers) {
      if (num === newNumber) newNumber++;
      else break;
    }
    return `${prefix}${newNumber.toString().padStart(3, '0')}`;
  };

  // --- データ取得 ---
  useEffect(() => {
    const q = query(collection(db, "staff_directory"), firestoreOrderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const staffData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as DirectoryStaff));
      setStaff(staffData);
    }, (error) => {
      console.error("データの取得に失敗しました:", error);
      setSnackbar({ open: true, message: 'データの取得に失敗しました。', severity: 'error' });
    });
    return () => unsubscribe();
  }, []);

  // --- イベントハンドラ ---
  const handleTextFieldChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setNewStaffData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (event: SelectChangeEvent<Affiliation>) => {
    const { name, value } = event.target;
    setNewStaffData(prev => ({ ...prev, [name]: value as Affiliation }));
  };
  
  const handleEditFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingStaff) return;
    const { name, value } = event.target;
    setEditingStaff(prev => prev ? { ...prev, [name]: value } : null);
  };
  
  const handleRequestSort = (property: DataColumnId) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleSaveNewStaff = async () => {
    if (!newStaffData.name || !newStaffData.affiliation) {
      setSnackbar({ open: true, message: '氏名と所属は必須です。', severity: 'error' });
      return;
    }
    setIsSubmitting(true);
    try {
      const newManagementId = await getNextManagementId(newStaffData.affiliation);
      await addDoc(collection(db, 'staff_directory'), { ...newStaffData, managementId: newManagementId, createdAt: serverTimestamp() });
      setSnackbar({ open: true, message: '新しい社員を登録しました。', severity: 'success' });
      setAddDialogOpen(false);
      setNewStaffData(initialNewStaffData);
    } catch (error) {
      console.error("社員の追加に失敗しました:", error);
      setSnackbar({ open: true, message: '登録中にエラーが発生しました。', severity: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleOpenEditDialog = (staffMember: DirectoryStaff) => {
    setEditingStaff(staffMember);
    setEditDialogOpen(true);
  };

  const handleUpdateStaff = async () => {
    if (!editingStaff) return;
    setIsSubmitting(true);
    try {
      const staffDocRef = doc(db, "staff_directory", editingStaff.id);
      const { id, createdAt, ...updateData } = editingStaff;
      await updateDoc(staffDocRef, updateData);
      setSnackbar({ open: true, message: `${editingStaff.name}さんの情報を更新しました。`, severity: 'success' });
      setEditDialogOpen(false);
    } catch (error) {
      console.error("更新に失敗しました:", error);
      setSnackbar({ open: true, message: '更新中にエラーが発生しました。', severity: 'error' });
    } finally {
      setIsSubmitting(false);
      setEditingStaff(null);
    }
  };

  const handleOpenDeleteDialog = (staffMember: DirectoryStaff) => {
    setDeletingStaff(staffMember);
    setDeleteDialogOpen(true);
  };

  const handleDeleteStaff = async () => {
    if (!deletingStaff) return;
    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, "staff_directory", deletingStaff.id));
      setSnackbar({ open: true, message: `${deletingStaff.name}さんの情報を削除しました。`, severity: 'success' });
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error("削除に失敗しました:", error);
      setSnackbar({ open: true, message: '削除中にエラーが発生しました。', severity: 'error' });
    } finally {
      setIsSubmitting(false);
      setDeletingStaff(null);
    }
  };

  const handleColumnChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedColumns({ ...selectedColumns, [event.target.name as DataColumnId]: event.target.checked });
  };

  const handleExportPdf = () => {
    const doc = new jsPDF();
    try {
      doc.addFileToVFS('NotoSansJP-normal.ttf', NotoSansJP);
      doc.addFont('NotoSansJP-normal.ttf', 'NotoSansJP', 'normal');
      doc.setFont('NotoSansJP');
    } catch (e) {
      console.error("フォントの読み込みに失敗しました。", e);
      setSnackbar({ open: true, message: 'フォント読込エラー。日本語が文字化けする可能性があります。', severity: 'error' });
    }
    
    // ▼▼▼ エラー箇所を修正 ▼▼▼
    const dataColumnsForPdf = columns.filter(
        (col) => col.id !== 'actions' && selectedColumns[col.id as DataColumnId]
    );

    const headers = dataColumnsForPdf.map(col => col.label);
    const body = sortedStaff.map(person => 
        dataColumnsForPdf.map(col => String(person[col.id as DataColumnId] ?? ''))
    );
    // ▲▲▲ ここまで修正 ▲▲▲

    (doc as any).autoTable({
      head: [headers],
      body: body,
      styles: { font: 'NotoSansJP', fontStyle: 'normal' },
      headStyles: { fontStyle: 'bold' },
    });
    doc.save('社員名簿.pdf');
    setPdfDialogOpen(false);
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: Affiliation | 'すべて') => {
    setSelectedTab(newValue);
  };
  
  const handleCsvImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsSubmitting(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const staffToCreate = results.data as any[];
          if (staffToCreate.length === 0) {
            setSnackbar({ open: true, message: 'CSVファイルに有効なデータがありません。', severity: 'error' });
            return;
          }

          const batch = writeBatch(db);
          const allStaffSnapshot = await getDocs(collection(db, "staff_directory"));
          const allStaffData = allStaffSnapshot.docs.map(d => d.data() as DirectoryStaff);

          for (const newStaff of staffToCreate) {
            if (!newStaff.氏名 || !newStaff.所属) continue;

            const affiliation = newStaff.所属 as Affiliation;
            const newManagementId = getNextManagementIdForBatch(affiliation, allStaffData);

            const docRef = doc(collection(db, 'staff_directory'));
            batch.set(docRef, {
              name: newStaff.氏名,
              affiliation: affiliation,
              pcNumber: newStaff.PC番号 || '',
              userNumber: newStaff.ユーザー番号 || '',
              seatNumber: newStaff.座席番号 || '',
              mouse: newStaff.マウス || '',
              keyboard: newStaff.キーボード || '',
              headset: newStaff.ヘッドセット || '',
              managementId: newManagementId,
              createdAt: serverTimestamp(),
            });
            allStaffData.push({ managementId: newManagementId, affiliation } as DirectoryStaff);
          }

          await batch.commit();
          setSnackbar({ open: true, message: `${staffToCreate.length}件の社員データをインポートしました。`, severity: 'success' });
        } catch (error) {
          console.error("CSVインポートに失敗しました:", error);
          setSnackbar({ open: true, message: 'CSVのインポート中にエラーが発生しました。', severity: 'error' });
        } finally {
          setIsSubmitting(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      },
      error: (error) => {
        console.error("CSVの解析に失敗しました:", error);
        setSnackbar({ open: true, message: 'CSVファイルの解析に失敗しました。', severity: 'error' });
        setIsSubmitting(false);
      }
    });
  };
  
  const sortedStaff = useMemo(() => {
    const filtered = staff.filter(person => {
      const matchesAffiliation = selectedTab === 'すべて' || person.affiliation === selectedTab;
      const lowerCaseSearchTerm = searchTerm.toLowerCase();
      if (!searchTerm) return matchesAffiliation;
      const matchesSearch =
        person.name.toLowerCase().includes(lowerCaseSearchTerm) ||
        person.managementId.toLowerCase().includes(lowerCaseSearchTerm) ||
        person.pcNumber.toLowerCase().includes(lowerCaseSearchTerm);
      return matchesAffiliation && matchesSearch;
    });

    const parseManagementId = (id: string) => {
      const match = id.match(/^([A-Z]+)(\d+)/);
      if (!match) return { prefix: id, num: 0 };
      return { prefix: match[1], num: parseInt(match[2], 10) };
    };

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (orderBy === 'managementId') {
        const idA = parseManagementId(a.managementId);
        const idB = parseManagementId(b.managementId);
        if (idA.prefix < idB.prefix) comparison = -1;
        else if (idA.prefix > idB.prefix) comparison = 1;
        else comparison = idA.num - idB.num;
      } else {
        const key = orderBy as DataColumnId;
        if (a[key] < b[key]) comparison = -1;
        else if (a[key] > b[key]) comparison = 1;
      }
      return order === 'asc' ? comparison : -comparison;
    });
  }, [staff, selectedTab, searchTerm, order, orderBy]);
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h5">資産管理・社員名簿</Typography>
        <Box>
          <input type="file" accept=".csv" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
          <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={handleCsvImportClick} sx={{ mr: 1 }} disabled={isSubmitting}>
            {isSubmitting ? '処理中...' : 'CSVをインポート'}
          </Button>
          <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={() => setPdfDialogOpen(true)} sx={{ mr: 1 }}>PDFに出力</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddDialogOpen(true)}>社員を追加</Button>
        </Box>
      </Box>

      {/* --- Dialogs --- */}
      <Dialog open={addDialogOpen} onClose={() => !isSubmitting && setAddDialogOpen(false)}>
        <DialogTitle>新しい社員の登録</DialogTitle>
        <DialogContent>
          <TextField autoFocus margin="dense" name="name" label="氏名" type="text" fullWidth variant="outlined" value={newStaffData.name} onChange={handleTextFieldChange} />
          <FormControl fullWidth margin="dense">
            <InputLabel>所属</InputLabel>
            <Select name="affiliation" value={newStaffData.affiliation} label="所属" onChange={handleSelectChange}>
              {AFFILIATIONS.map(aff => <MenuItem key={aff} value={aff}>{aff}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField margin="dense" name="pcNumber" label="PC番号" type="text" fullWidth variant="outlined" value={newStaffData.pcNumber} onChange={handleTextFieldChange} />
          <TextField margin="dense" name="userNumber" label="ユーザー番号" type="text" fullWidth variant="outlined" value={newStaffData.userNumber} onChange={handleTextFieldChange} />
          <TextField margin="dense" name="seatNumber" label="座席番号" type="text" fullWidth variant="outlined" value={newStaffData.seatNumber} onChange={handleTextFieldChange} />
          <TextField margin="dense" name="mouse" label="マウス" type="text" fullWidth variant="outlined" value={newStaffData.mouse} onChange={handleTextFieldChange} />
          <TextField margin="dense" name="keyboard" label="キーボード" type="text" fullWidth variant="outlined" value={newStaffData.keyboard} onChange={handleTextFieldChange} />
          <TextField margin="dense" name="headset" label="ヘッドセット" type="text" fullWidth variant="outlined" value={newStaffData.headset} onChange={handleTextFieldChange} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)} disabled={isSubmitting}>キャンセル</Button>
          <Button onClick={handleSaveNewStaff} variant="contained" disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={24} /> : '登録する'}
          </Button>
        </DialogActions>
      </Dialog>
      
      <Dialog open={editDialogOpen} onClose={() => !isSubmitting && setEditDialogOpen(false)}>
        <DialogTitle>社員情報の編集</DialogTitle>
        <DialogContent>
          {editingStaff && (
            <>
              <TextField autoFocus margin="dense" name="name" label="氏名" type="text" fullWidth variant="outlined" value={editingStaff.name} disabled sx={{ mt: 1 }}/>
              <TextField margin="dense" name="affiliation" label="所属" type="text" fullWidth variant="outlined" value={editingStaff.affiliation} disabled />
              <TextField margin="dense" name="pcNumber" label="PC番号" type="text" fullWidth variant="outlined" value={editingStaff.pcNumber} onChange={handleEditFormChange} />
              <TextField margin="dense" name="userNumber" label="ユーザー番号" type="text" fullWidth variant="outlined" value={editingStaff.userNumber} onChange={handleEditFormChange} />
              <TextField margin="dense" name="seatNumber" label="座席番号" type="text" fullWidth variant="outlined" value={editingStaff.seatNumber} onChange={handleEditFormChange} />
              <TextField margin="dense" name="mouse" label="マウス" type="text" fullWidth variant="outlined" value={editingStaff.mouse} onChange={handleEditFormChange} />
              <TextField margin="dense" name="keyboard" label="キーボード" type="text" fullWidth variant="outlined" value={editingStaff.keyboard} onChange={handleEditFormChange} />
              <TextField margin="dense" name="headset" label="ヘッドセット" type="text" fullWidth variant="outlined" value={editingStaff.headset} onChange={handleEditFormChange} />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} disabled={isSubmitting}>キャンセル</Button>
          <Button onClick={handleUpdateStaff} variant="contained" disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={24} /> : '更新する'}
          </Button>
        </DialogActions>
      </Dialog>
      
      <Dialog open={deleteDialogOpen} onClose={() => !isSubmitting && setDeleteDialogOpen(false)}>
        <DialogTitle>削除の確認</DialogTitle>
        <DialogContent>
          <Typography>本当に <strong>{deletingStaff?.name}</strong> さんの情報を削除しますか？この操作は元に戻せません。</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isSubmitting}>キャンセル</Button>
          <Button onClick={handleDeleteStaff} variant="contained" color="error" disabled={isSubmitting}>
            {isSubmitting ? <CircularProgress size={24} color="inherit" /> : '削除する'}
          </Button>
        </DialogActions>
      </Dialog>
      
      <Dialog open={pdfDialogOpen} onClose={() => setPdfDialogOpen(false)}>
        <DialogTitle>PDFに出力する項目を選択</DialogTitle>
        <DialogContent>
          <FormGroup sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1 }}>
            {columns.filter(c => c.id !== 'actions').map(col => (
              <FormControlLabel key={col.id} control={<Checkbox checked={selectedColumns[col.id as DataColumnId]} onChange={handleColumnChange} name={col.id} />} label={col.label}/>
            ))}
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPdfDialogOpen(false)}>キャンセル</Button>
          <Button onClick={handleExportPdf} variant="contained">出力する</Button>
        </DialogActions>
      </Dialog>
      
      {/* --- メインコンテンツ --- */}
      <Paper elevation={2} sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
        <TextField
          fullWidth variant="outlined" placeholder="氏名、管理番号、PC番号で検索..." value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)} sx={{ mb: 2 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
        />
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={selectedTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
            <Tab label="すべて" value="すべて" />
            {AFFILIATIONS.map(aff => <Tab key={aff} label={aff} value={aff} />)}
          </Tabs>
        </Box>
        <TableContainer>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell key={col.id} sortDirection={orderBy === col.id ? order : false} sx={{ fontWeight: 'bold' }}>
                    {col.sortable ? (
                      <TableSortLabel
                        active={orderBy === col.id}
                        direction={orderBy === col.id ? order : 'asc'}
                        onClick={() => handleRequestSort(col.id as DataColumnId)}
                      >
                        {col.label}
                      </TableSortLabel>
                    ) : (
                      col.label
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {sortedStaff.length > 0 ? (
                sortedStaff.map((person) => (
                  <TableRow hover key={person.id}>
                    {columns.map(col => {
                      if (col.id === 'actions') {
                        return (
                          <TableCell key={col.id}>
                            <Box sx={{ display: 'flex' }}>
                              <IconButton size="small" color="primary" onClick={() => handleOpenEditDialog(person)} sx={{ mr: 1 }}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                              <IconButton size="small" color="error" onClick={() => handleOpenDeleteDialog(person)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </TableCell>
                        );
                      }
                      // ▼▼▼ エラー箇所を修正 ▼▼▼
                      const value = person[col.id as DataColumnId];
                      // ▲▲▲ ここまで修正 ▲▲▲
                      return (
                        <TableCell key={col.id}>
                          {String(value ?? '')}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} align="center">
                    <Typography sx={{ p: 4, color: 'text.secondary' }}>該当する職員が見つかりません。</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      
      {snackbar && (
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert onClose={() => setSnackbar(null)} severity={snackbar.severity} sx={{ width: '100%' }}>{snackbar.message}</Alert>
        </Snackbar>
      )}
    </Box>
  );
};

export default AdvancedDirectory;

