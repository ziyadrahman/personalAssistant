const swaggerUi = require('swagger-ui-express');

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Personal Execution System API',
    version: '1.0.0',
    description: 'Production-ready REST API documentation for Personal Execution System with JWT Authentication.'
  },
  servers: [
    {
      url: 'https://personalassistant-5alb.onrender.com/api/v1',
      description: 'Production Server (Render)'
    },
    {
      url: '/api/v1',
      description: 'Local / Relative Server'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT Bearer token format: Bearer <token>'
      }
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object' }
        }
      },
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'integer', example: 400 },
              message: { type: 'string', example: 'Validation failure' },
              details: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '66ab1234567890abcdef1234' },
          name: { type: 'string', example: 'Alex Sterling' },
          email: { type: 'string', example: 'alex@example.com' },
          role: { type: 'string', example: 'user' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Area: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '66ab1234567890abcdef1235' },
          name: { type: 'string', example: 'Business' },
          color: { type: 'string', example: '#5B57D1' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Project: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '66ab1234567890abcdef1236' },
          areaId: { type: 'string', example: '66ab1234567890abcdef1235' },
          name: { type: 'string', example: 'Boutique Website' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      MainTask: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '66ab1234567890abcdef1237' },
          projectId: { type: 'string', example: '66ab1234567890abcdef1236' },
          name: { type: 'string', example: 'Homepage' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      SubTask: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '66ab1234567890abcdef1238' },
          mainTaskId: { type: 'string', example: '66ab1234567890abcdef1237' },
          title: { type: 'string', example: 'Design Hero Section' },
          description: { type: 'string', example: 'Lay out hero section in Figma' },
          estimateMin: { type: 'number', example: 75 },
          priority: { type: 'string', enum: ['Critical', 'High', 'Medium', 'Low'], example: 'Critical' },
          status: { type: 'string', enum: ['Not Started', 'In Progress', 'Paused', 'Completed'], example: 'In Progress' },
          tags: { type: 'array', items: { type: 'string' }, example: ['design', 'figma'] },
          deadline: { type: 'string', format: 'date-time', nullable: true },
          energy: { type: 'string', enum: ['High', 'Medium', 'Low'], example: 'High' },
          context: { type: 'string', example: 'Deep Work' },
          nextAction: { type: 'string', example: 'Open Figma board' },
          checklist: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                _id: { type: 'string' },
                text: { type: 'string' },
                done: { type: 'boolean' }
              }
            }
          },
          plannedToday: { type: 'boolean', example: true },
          plannedTomorrow: { type: 'boolean', example: false },
          order: { type: 'number', example: 1 },
          workedMs: { type: 'number', example: 1200000 }
        }
      },
      DailyPlan: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          date: { type: 'string', example: '2026-08-01' },
          plannedSubtaskIds: { type: 'array', items: { type: 'string' } },
          actualStartMin: { type: 'number', example: 540, nullable: true },
          availableHours: { type: 'number', example: 8 },
          dayStartMin: { type: 'number', example: 540 },
          isSaved: { type: 'boolean', example: true }
        }
      },
      WorkSession: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          subtaskId: { type: 'string' },
          date: { type: 'string', example: '2026-08-01' },
          areaName: { type: 'string', example: 'Business' },
          projectName: { type: 'string', example: 'Boutique Website' },
          mainTaskName: { type: 'string', example: 'Homepage' },
          subtaskName: { type: 'string', example: 'Design Hero Section' },
          estimateMin: { type: 'number', example: 75 },
          actualMin: { type: 'number', example: 80 },
          startedAt: { type: 'string', format: 'date-time' },
          finishedAt: { type: 'string', format: 'date-time' },
          notes: { type: 'string', example: 'Completed mobile views' }
        }
      },
      ParkingLot: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          title: { type: 'string', example: 'Research Stripe Subscriptions' },
          note: { type: 'string', example: 'Check webhook signatures' },
          status: { type: 'string', enum: ['captured', 'processed', 'archived'], example: 'captured' },
          convertedToSubtaskId: { type: 'string', nullable: true }
        }
      },
      Settings: {
        type: 'object',
        properties: {
          userName: { type: 'string', example: 'Alex Sterling' },
          dayStartMin: { type: 'number', example: 540 },
          availableHours: { type: 'number', example: 8 },
          tomorrowDayStartMin: { type: 'number', example: 540 },
          tomorrowAvailableHours: { type: 'number', example: 8 },
          autoStartNext: { type: 'boolean', example: true },
          breakEveryMin: { type: 'number', example: 50 },
          breakLengthMin: { type: 'number', example: 10 },
          soundOnFinish: { type: 'boolean', example: true }
        }
      }
    }
  },
  security: [
    {
      bearerAuth: []
    }
  ],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Alex Sterling' },
                  email: { type: 'string', example: 'alex@example.com' },
                  password: { type: 'string', example: 'password123' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'User registered successfully' },
          400: { description: 'Validation Error / Missing parameters' },
          409: { description: 'Email already exists' }
        }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login user & return JWT token',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'alex@example.com' },
                  password: { type: 'string', example: 'password123' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Logged in successfully' },
          401: { description: 'Invalid email or password' }
        }
      }
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current logged-in user profile',
        responses: {
          200: { description: 'Profile details' },
          401: { description: 'Unauthorized' }
        }
      }
    },
    '/areas': {
      get: {
        tags: ['Areas'],
        summary: 'Get all areas for user',
        responses: { 200: { description: 'List of areas' } }
      },
      post: {
        tags: ['Areas'],
        summary: 'Create a new area',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Business' },
                  color: { type: 'string', example: '#5B57D1' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Area created' } }
      }
    },
    '/areas/{id}': {
      get: {
        tags: ['Areas'],
        summary: 'Get area by ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Area details' }, 404: { description: 'Area not found' } }
      },
      patch: {
        tags: ['Areas'],
        summary: 'Update area',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  color: { type: 'string' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Area updated' } }
      },
      delete: {
        tags: ['Areas'],
        summary: 'Delete area',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Area deleted' }, 400: { description: 'Area contains projects' } }
      }
    },
    '/projects': {
      get: {
        tags: ['Projects'],
        summary: 'Get projects',
        parameters: [{ name: 'areaId', in: 'query', required: false, schema: { type: 'string' } }],
        responses: { 200: { description: 'List of projects' } }
      },
      post: {
        tags: ['Projects'],
        summary: 'Create project',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['areaId', 'name'],
                properties: {
                  areaId: { type: 'string', example: '66ab1234567890abcdef1235' },
                  name: { type: 'string', example: 'Boutique Website' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Project created' } }
      }
    },
    '/main-tasks': {
      get: {
        tags: ['Main Tasks'],
        summary: 'Get main tasks',
        parameters: [{ name: 'projectId', in: 'query', required: false, schema: { type: 'string' } }],
        responses: { 200: { description: 'List of main tasks' } }
      },
      post: {
        tags: ['Main Tasks'],
        summary: 'Create main task',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'name'],
                properties: {
                  projectId: { type: 'string' },
                  name: { type: 'string', example: 'Homepage' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Main task created' } }
      }
    },
    '/subtasks': {
      get: {
        tags: ['Subtasks'],
        summary: 'Get subtasks with filters',
        parameters: [
          { name: 'mainTaskId', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'priority', in: 'query', schema: { type: 'string' } },
          { name: 'plannedToday', in: 'query', schema: { type: 'boolean' } }
        ],
        responses: { 200: { description: 'List of subtasks' } }
      },
      post: {
        tags: ['Subtasks'],
        summary: 'Create subtask',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['mainTaskId', 'title'],
                properties: {
                  mainTaskId: { type: 'string' },
                  title: { type: 'string' },
                  estimateMin: { type: 'number', example: 60 },
                  priority: { type: 'string', example: 'Critical' },
                  plannedToday: { type: 'boolean', example: true }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Subtask created' } }
      }
    },
    '/subtasks/{id}': {
      get: {
        tags: ['Subtasks'],
        summary: 'Get subtask by ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Subtask details' } }
      },
      patch: {
        tags: ['Subtasks'],
        summary: 'Update subtask details/status',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Subtask updated' } }
      },
      delete: {
        tags: ['Subtasks'],
        summary: 'Delete subtask',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Subtask deleted' } }
      }
    },
    '/daily-plans': {
      get: {
        tags: ['Daily Plans'],
        summary: 'Get daily plans',
        parameters: [{ name: 'date', in: 'query', schema: { type: 'string', example: '2026-08-01' } }],
        responses: { 200: { description: 'Daily plans' } }
      },
      post: {
        tags: ['Daily Plans'],
        summary: 'Save daily plan',
        responses: { 201: { description: 'Daily plan saved' } }
      }
    },
    '/work-sessions': {
      get: {
        tags: ['Work Sessions'],
        summary: 'Get work session logs',
        parameters: [{ name: 'date', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Work sessions' } }
      },
      post: {
        tags: ['Work Sessions'],
        summary: 'Log work session',
        responses: { 201: { description: 'Work session logged' } }
      }
    },
    '/parking-lot': {
      get: {
        tags: ['Parking Lot'],
        summary: 'Get quick capture items',
        responses: { 200: { description: 'Parking lot items' } }
      },
      post: {
        tags: ['Parking Lot'],
        summary: 'Capture new item',
        responses: { 201: { description: 'Item captured' } }
      }
    },
    '/settings': {
      get: {
        tags: ['Settings'],
        summary: 'Get user settings',
        responses: { 200: { description: 'User settings' } }
      },
      patch: {
        tags: ['Settings'],
        summary: 'Update settings',
        responses: { 200: { description: 'Settings updated' } }
      }
    }
  }
};

const setupSwagger = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Personal Execution System API Documentation'
  }));
};

module.exports = setupSwagger;
