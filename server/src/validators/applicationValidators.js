const { body, param, query } = require('express-validator');
const { STATUSES } = require('../models/Application');

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

// Shared field rules. `optional` = true for updates (PUT allows partial bodies).
const fieldRules = (optional) => {
  const maybe = (chain) => (optional ? chain.optional() : chain);
  return [
    maybe(body('company'))
      .isString().withMessage('Company must be text')
      .trim()
      .isLength({ min: 2, max: 100 }).withMessage('Company must be 2-100 characters'),
    maybe(body('role'))
      .isString().withMessage('Role must be text')
      .trim()
      .isLength({ min: 1, max: 100 }).withMessage('Role is required (max 100 characters)'),
    body('status')
      .optional()
      .isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    maybe(body('appliedDate'))
      .isISO8601().withMessage('Applied date must be a valid date')
      .bail()
      .custom((v) => new Date(v) <= endOfToday()).withMessage('Applied date cannot be in the future'),
    body('nextDate')
      .optional({ values: 'null' })
      .isISO8601().withMessage('Next date must be a valid date'),
    body('package')
      .optional({ values: 'null' })
      .isFloat({ min: 0 }).withMessage('Package must be a number >= 0'),
    body('notes')
      .optional()
      .isString().withMessage('Notes must be text')
      .isLength({ max: 500 }).withMessage('Notes must be at most 500 characters'),
  ];
};

const idRule = param('id').isMongoId().withMessage('Invalid application id');

module.exports = {
  createRules: fieldRules(false),
  updateRules: [idRule, ...fieldRules(true)],
  idRules: [idRule],
  listRules: [
    query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    query('search').optional().isString().isLength({ max: 100 }).withMessage('Search is too long'),
  ],
};
