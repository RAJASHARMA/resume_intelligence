import { Router } from 'express';

import { listResumes, uploadResume } from '../controllers/resume.Controllers';
import { authenticate } from '../middleware/authenticate';
import { receiveResumeUpload } from '../middleware/uploadResume';

const resumeRouter = Router();

resumeRouter.use(authenticate);
resumeRouter.get('/', listResumes);
resumeRouter.post('/', receiveResumeUpload, uploadResume);

export default resumeRouter;
