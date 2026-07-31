const PRIORITIES = {
  CRITICAL: 'Critical',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low'
};

const STATUSES = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  PAUSED: 'Paused',
  COMPLETED: 'Completed'
};

const ENERGIES = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low'
};

const PARKING_STATUSES = {
  CAPTURED: 'captured',
  PROCESSED: 'processed',
  ARCHIVED: 'archived'
};

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

module.exports = {
  PRIORITIES,
  STATUSES,
  ENERGIES,
  PARKING_STATUSES,
  HTTP_STATUS
};
