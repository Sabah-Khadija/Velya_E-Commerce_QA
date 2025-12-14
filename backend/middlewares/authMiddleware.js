import jwt from 'jsonwebtoken';

export const auth = async (req, res, next) => {
  console.log('Auth middleware triggered'); // Add logging
  try {
    const token = req.header('Authorization').replace('Bearer ', '');
    if (!token) {
      console.log('No token provided'); // Add logging
      return res.status(401).json({ message: 'No token provided' });
    }
    console.log('Token received:', token); // Add logging
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Token decoded:', decoded); // Add logging

    if (!decoded) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    req.userId = decoded.userId;
    next();
  } catch (error) {
    console.error('Authentication error:', error); // Detailed error logging
    res.status(401).json({ message: 'Please authenticate' });
  }
};

export default auth;


