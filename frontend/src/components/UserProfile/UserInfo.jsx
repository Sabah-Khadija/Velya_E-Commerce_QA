import { Box, Typography, Divider, Chip, Tooltip, Skeleton } from '@mui/material';
import EmailIcon from '@mui/icons-material/Email';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';
import PropTypes from 'prop-types';

const UserInfo = ({ user, isLoading = false }) => {

  // Styles pour thème clair simple
  const styles = {
    container: { mb: 4 },
    title: {
      color: '#1a1a1a',
      fontWeight: 600
    },
    divider: {
      mb: 2,
      borderColor: 'rgba(0, 0, 0, 0.12)'
    },
    emailContainer: {
      display: 'flex',
      alignItems: 'center',
      mb: 1
    },
    emailIcon: {
      mr: 1,
      color: '#1976d2'
    },
    chip: {
      mt: 1,
      backgroundColor: user?.isVerified ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 193, 7, 0.1)',
      color: user?.isVerified ? '#2e7d32' : '#ed6c02'
    },
    warningBox: {
      mt: 2,
      p: 1.5,
      borderRadius: 1,
      backgroundColor: 'rgba(255, 193, 7, 0.12)',
      border: '1px solid #ffb300'
    },
    warningText: {
      color: '#ed6c02',
      fontSize: '0.8rem'
    }
  };

  // État de chargement
  if (isLoading) {
    return (
      <Box sx={styles.container}>
        <Skeleton variant="text" width={200} height={32} sx={{ mb: 1 }} />
        <Skeleton variant="rectangular" height={1} sx={{ mb: 2 }} />
        <Skeleton variant="text" width={150} height={24} sx={{ mb: 1 }} />
        <Skeleton variant="rounded" width={120} height={32} />
      </Box>
    );
  }

  if (!user) {
    return (
      <Box sx={styles.container}>
        <Typography color="error" variant="body1">
          Aucune information utilisateur disponible
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="section" aria-labelledby="user-info-title" sx={styles.container}>
      <Typography id="user-info-title" variant="h6" gutterBottom sx={styles.title}>
        Informations personnelles
      </Typography>

      <Divider sx={styles.divider} />

      <Box sx={styles.emailContainer}>
        <EmailIcon sx={styles.emailIcon} />
        <Typography variant="body1" sx={{ color: '#1a1a1a' }}>
          {user.email || 'Non spécifié'}
        </Typography>
      </Box>
      
      <Tooltip
        title={user.isVerified ? "Email vérifié" : "Email non vérifié"}
        arrow
      >
        <Chip
          icon={user.isVerified ? <VerifiedIcon /> : <PendingIcon />}
          label={user.isVerified ? 'Email vérifié' : 'Email non vérifié'}
          color={user.isVerified ? 'success' : 'warning'}
          variant="outlined"
          sx={styles.chip}
        />
      </Tooltip>

      {!user.isVerified && (
        <Box sx={styles.warningBox}>
          <Typography sx={styles.warningText}>
            📧 Vérifiez votre email pour activer toutes les fonctionnalités
          </Typography>
        </Box>
      )}
    </Box>
  );
};

UserInfo.propTypes = {
  user: PropTypes.shape({
    email: PropTypes.string,
    isVerified: PropTypes.bool,
    createdAt: PropTypes.string,
    lastLogin: PropTypes.string
  }),
  isLoading: PropTypes.bool
};

UserInfo.defaultProps = {
  user: null,
  isLoading: false
};

export default UserInfo;