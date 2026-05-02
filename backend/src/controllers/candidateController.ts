import { Request, Response, NextFunction } from 'express';
import { createCandidate } from '../services/candidateService';

export async function addCandidate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const file = req.file;

  try {
    const candidate = await createCandidate(
      {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        phone: req.body.phone,
        address: req.body.address,
        education: req.body.education,
        workExperience: req.body.workExperience,
        cvFileName: file?.filename,
        cvFileType: file?.mimetype,
      },
      file?.path
    );

    res.status(201).json(candidate);
  } catch (error) {
    next(error);
  }
}
