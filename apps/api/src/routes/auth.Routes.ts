import { Router } from 'express';

import { loginDtoSchema, registerDtoSchema } from '../dtos/auth.dto';

import { login, register } from '../controllers/auth.Controllers';
import { validateBody } from '../middleware/validateBody';

const authRouter = Router();

authRouter.post('/register', validateBody(registerDtoSchema), register);
authRouter.post('/login', validateBody(loginDtoSchema), login);

export default authRouter;
