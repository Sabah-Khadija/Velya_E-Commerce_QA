import { Avatar, Box, Typography, IconButton, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';

const UserAvatar = ({ user, size = 120, onEditProfile }) => {

  const initials = user?.lname && user?.fname ?
    `${user.lname.charAt(0)}${user.fname.charAt(0)}` : '?';
  const displayName = user?.lname && user?.fname ?
    `${user.lname} ${user.fname}` : 'Utilisateur inconnu';
  const joinDate = user?.createdAt ?
    new Date(user.createdAt).toLocaleDateString('fr-FR') : 'Date inconnue';

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      mb: 4,
      position: 'relative'
    }}>
      {/* Avatar */}
      <Avatar
        sx={{
          width: size,
          height: size,
          fontSize: size * 0.4,
          bgcolor: '#1976d2',
          color: '#ffffff',
          mb: 2,
          border: '2px solid #1565c0'
        }}
      >
        {initials}
      </Avatar>

      {/* Bouton modifier */}
      <Tooltip title="Modifier le profil" arrow>
        <IconButton
          onClick={onEditProfile}
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            bgcolor: '#ffffff',
            border: '1px solid #e0e0e0',
            '&:hover': {
              bgcolor: 'rgba(25, 118, 210, 0.08)'
            }
          }}
        >
          <EditIcon sx={{ fontSize: 20, color: '#1976d2' }} />
        </IconButton>
      </Tooltip>

      {/* Nom */}
      <Typography
        variant="h5"
        sx={{
          color: '#757575ff',
          textAlign: 'center',
          fontWeight: 600,
          mb: 1
        }}
      >
        {displayName}
      </Typography>



      {/* Date d'inscription */}
      <Typography
        variant="body2"
        sx={{
          color: '#727171ff',
          mb: 2
        }}
      >
        Membre depuis {joinDate}
      </Typography>


    </Box>
  );
};

export default UserAvatar;