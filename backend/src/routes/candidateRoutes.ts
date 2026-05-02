import { Router } from 'express';
import { uploadCv } from '../middlewares/uploadMiddleware';
import { addCandidate } from '../controllers/candidateController';

const router = Router();

router.post('/', uploadCv, addCandidate);

export default router;
