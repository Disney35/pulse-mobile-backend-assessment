
import { Router, Request, RequestHandler } from 'express';
import { z } from 'zod';

import {
  requestOtp,
  verifyOtp
} from '../services/authService';

import {
  getWallet,
  topUp
} from '../services/walletService';

import {
  endCall,
  getCall,
  heartbeat,
  startCall
} from '../services/callService';

import {
  AuthRequest,
  requireAuth
} from '../middleware/auth';

import { HttpError } from '../utils/httpError';

export const router = Router();

/**
 * Get authenticated user ID safely.
 */
function authenticatedUserId(req: Request): string {
  const userId = (req as AuthRequest).userId;

  if (!userId) {
    throw new HttpError(401, 'Authentication required');
  }

  return userId;
}

/**
 * Validate route parameters.
 */
function requiredParam(
  value: string | undefined,
  name: string
): string {
  if (!value) {
    throw new HttpError(400, `${name} is required`);
  }

  return value;
}

/**
 * Async route wrapper.
 */
const asyncRoute = (
  fn: (req: Request) => unknown
): RequestHandler => {
  return (req, res, next) => {
    try {
      res.json(fn(req));
    } catch (error) {
      next(error);
    }
  };
};

/* =========================================
   PUBLIC AUTHENTICATION ROUTES
========================================= */

/**
 * Request OTP
 * POST /api/auth/otp/request
 */
router.post('/auth/otp/request', (req, res, next) => {
  try {
    const p = z.object({
      phone: z.string().regex(/^\+91\d{10}$/)
    }).parse(req.body);

    res.json(requestOtp(p.phone));
  } catch (error) {
    next(error);
  }
});

/**
 * Verify OTP
 * POST /api/auth/otp/verify
 */
router.post('/auth/otp/verify', (req, res, next) => {
  try {
    const p = z.object({
      phone: z.string(),
      code: z.string().length(6)
    }).parse(req.body);

    res.json(verifyOtp(p.phone, p.code));
  } catch (error) {
    next(error);
  }
});

/* =========================================
   PUBLIC LISTENER ROUTE
========================================= */

router.get('/listeners', (_req, res) => {
  res.json({
    listeners: [
      {
        id: 'listener-asha',
        name: 'Asha',
        status: 'available'
      }
    ]
  });
});

/* =========================================
   AUTHENTICATION REQUIRED
========================================= */

router.use(requireAuth);

/**
 * Get wallet
 * GET /api/wallet
 */
router.get(
  '/wallet',
  asyncRoute(req => {
    return getWallet(authenticatedUserId(req));
  })
);

/**
 * Wallet top-up
 * POST /api/wallet/topups
 */
router.post('/wallet/topups', (req, res, next) => {
  try {
    const p = z.object({
      amount: z.number()
    }).parse(req.body);

    const userId = authenticatedUserId(req);

    res.json(topUp(userId, p.amount));
  } catch (error) {
    next(error);
  }
});

/**
 * Start call
 * POST /api/calls
 */
router.post('/calls', (req, res, next) => {
  try {
    const p = z.object({
      listener_id: z.string()
    }).parse(req.body);

    const userId = authenticatedUserId(req);

    res.status(201).json(
      startCall(userId, p.listener_id)
    );
  } catch (error) {
    next(error);
  }
});

/**
 * Call heartbeat
 * POST /api/calls/:id/heartbeat
 */
router.post(
  '/calls/:id/heartbeat',
  asyncRoute(req => {
    const userId = authenticatedUserId(req);
    const callId = requiredParam(req.params.id, 'Call ID');

    return heartbeat(userId, callId);
  })
);

/**
 * End call
 * POST /api/calls/:id/end
 */
router.post(
  '/calls/:id/end',
  asyncRoute(req => {
    const userId = authenticatedUserId(req);
    const callId = requiredParam(req.params.id, 'Call ID');

    return endCall(userId, callId);
  })
);

/**
 * Get call details
 * GET /api/calls/:id
 */
router.get(
  '/calls/:id',
  asyncRoute(req => {
    const userId = authenticatedUserId(req);
    const callId = requiredParam(req.params.id, 'Call ID');

    return getCall(userId, callId);
  })
);

/* =========================================
   CENTRAL ERROR HANDLER
========================================= */

router.use((
  err: unknown,
  _req: Request,
  res: any,
  _next: any
) => {
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: 'Invalid request',
      details: err.flatten()
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message
    });
  }

  console.error(err);

  return res.status(500).json({
    error: 'Internal server error'
  });
});
