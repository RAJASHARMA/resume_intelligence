import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

import {
  authErrorResponseDtoSchema,
  loginDtoSchema,
  loginResponseDtoSchema,
  registerDtoSchema,
  registerResponseDtoSchema,
} from './dtos/auth.dto';
import {
  resumeListResponseSchema,
  resumeUploadResponseSchema,
} from './dtos/resume.dto';

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();
registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Health check',
  description: 'Confirms that the API is running.',
  responses: {
    200: {
      description: 'API is healthy',
      content: {
        'application/json': {
          schema: z.object({ status: z.literal('ok') }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/resumes',
  tags: ['Resumes'],
  summary: 'List the signed-in user’s resumes',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'User resumes',
      content: { 'application/json': { schema: resumeListResponseSchema } },
    },
    401: {
      description: 'Authentication required',
      content: { 'application/json': { schema: authErrorResponseDtoSchema } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/resumes',
  tags: ['Resumes'],
  summary: 'Upload a resume',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'multipart/form-data': {
          schema: z.object({
            resume: z.string().openapi({ format: 'binary' }),
          }),
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Resume uploaded',
      content: { 'application/json': { schema: resumeUploadResponseSchema } },
    },
    400: {
      description: 'Invalid file upload',
      content: { 'application/json': { schema: authErrorResponseDtoSchema } },
    },
    401: {
      description: 'Authentication required',
      content: { 'application/json': { schema: authErrorResponseDtoSchema } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/register',
  tags: ['Authentication'],
  summary: 'Register a user',
  request: {
    body: {
      content: { 'application/json': { schema: registerDtoSchema } },
    },
  },
  responses: {
    400: {
      description: 'Invalid request body',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
    201: {
      description: 'User registered successfully',
      content: {
        'application/json': { schema: registerResponseDtoSchema },
      },
    },
    409: {
      description: 'Email is already registered',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
    500: {
      description: 'Internal server error',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  tags: ['Authentication'],
  summary: 'Log in a user',
  request: {
    body: {
      content: { 'application/json': { schema: loginDtoSchema } },
    },
  },
  responses: {
    400: {
      description: 'Invalid request body',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
    200: {
      description: 'Login successful',
      content: {
        'application/json': { schema: loginResponseDtoSchema },
      },
    },
    401: {
      description: 'Invalid email or password',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
    500: {
      description: 'Internal server error',
      content: {
        'application/json': { schema: authErrorResponseDtoSchema },
      },
    },
  },
});

export const openApiDocument = new OpenApiGeneratorV3(
  registry.definitions,
).generateDocument({
  openapi: '3.0.0',
  info: {
    title: 'Resume Intelligence API',
    version: '1.0.0',
    description:
      'API documentation generated from registered Zod schemas and route definitions.',
  },
});
