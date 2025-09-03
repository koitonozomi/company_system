import { Box, Typography, Paper, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

const benefits = [
  "銀座麻辣湯40％offクーポンが何度でも利用可能"
];

const Benefits = () => {
  return (
    <Box sx={{ width: '100%', maxWidth: 800 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>福利厚生</Typography>
      <Paper elevation={2} sx={{ p: 3 }}>
        <List>
          {benefits.map((benefit, index) => (
            <ListItem key={index}>
              <ListItemIcon>
                <CheckCircleOutlineIcon color="primary" />
              </ListItemIcon>
              <ListItemText primary={benefit} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default Benefits;
