import { useState } from 'react';
import AuthForm from '../../components/authentification/AuthForm';
import authService from '../../services/authService';

const Register = () => {
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (values) => {
    try {
      setServerError('');
      await authService.register(values);
      // go to page externt gmail
      window.location.href = 'https://mail.google.com/mail/u/0/?tab=rm&ogbl#inbox';

    } catch (error) {
      setServerError(error.response?.data?.message || 'Registration failed');
    }
  };

  return <AuthForm type="register" onSubmit={handleSubmit} serverError={serverError} />;
};

export default Register;