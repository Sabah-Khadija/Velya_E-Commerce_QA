import auth from '../../middlewares/authMiddleware.js';
import jwt from 'jsonwebtoken';

// Mock jwt module
jest.mock('jsonwebtoken');

describe('authMiddleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      header: jest.fn(),
      userId: null,
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('when token is valid', () => {
    it('should decode token and set userId on request', async () => {
      const token = 'valid_token';
      const decoded = { userId: '123' };

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockReturnValue(decoded);

      await auth(req, res, next);

      expect(jwt.verify).toHaveBeenCalledWith(token, process.env.JWT_SECRET);
      expect(req.userId).toBe('123');
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should call next middleware after successful verification', async () => {
      const token = 'valid_token';
      const decoded = { userId: 'user456' };

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockReturnValue(decoded);

      await auth(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('when token is missing', () => {
    it('should return 401 when no token provided', async () => {
      req.header.mockReturnValue('Bearer ');

      await auth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: 'No token provided' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when Authorization header is undefined', async () => {
      req.header.mockReturnValue(undefined);

      await auth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('when token is invalid', () => {
    it('should return 401 when token verification fails', async () => {
      const token = 'invalid_token';

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await auth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: 'Please authenticate' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when decoded token is null', async () => {
      const token = 'token_with_null_decode';

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockReturnValue(null);

      await auth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: 'Invalid token' });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle malformed Authorization header', async () => {
      req.header.mockReturnValue('InvalidFormat');

      await auth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalled();
    });

    it('should extract correct token format with Bearer prefix', async () => {
      const token = 'my_actual_token';
      const decoded = { userId: 'user789' };

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockReturnValue(decoded);

      await auth(req, res, next);

      expect(jwt.verify).toHaveBeenCalledWith(token, process.env.JWT_SECRET);
      expect(req.userId).toBe('user789');
    });

    it('should use JWT_SECRET from environment', async () => {
      const token = 'test_token';
      const decoded = { userId: 'testUser' };

      req.header.mockReturnValue(`Bearer ${token}`);
      jwt.verify.mockReturnValue(decoded);

      await auth(req, res, next);

      expect(jwt.verify).toHaveBeenCalledWith(token, process.env.JWT_SECRET);
    });
  });
});
