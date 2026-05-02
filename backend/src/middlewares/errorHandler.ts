import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const body: Record<string, unknown> = {
      success: false,
      error: {
        message: err.message,
        code: err.code,
      },
    };
    if (err.details) {
      (body.error as Record<string, unknown>).details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  if (err.message === 'Only PDF and DOCX files are allowed') {
    res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: [{ field: 'cv', message: 'Only PDF and DOCX files are allowed' }],
      },
    });
    return;
  }

  if ((err as any).code === 'LIMIT_FILE_SIZE') {
    res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: [{ field: 'cv', message: 'File size must not exceed 5 MB' }],
      },
    });
    return;
  }

  console.error('Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    },
  });
}
